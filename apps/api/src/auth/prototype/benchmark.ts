import { exportJWK, generateKeyPair, SignJWT, jwtVerify } from 'jose';
import { claimName } from '@footballfan/contracts';
import { betterFixture, betterExchange, origin } from './better.js';
import { workos } from './workos.js';
import { clerk } from './clerk.js';
import { googlePrototype } from './google.js';
import { verifyAuth0 } from '../auth0.js';
import type { Lookup } from './candidate.js';
import type { Identity } from '../identity.js';

async function measure(name: string, verify: () => Promise<Identity>) {
  const run = async () => {
    const result = await verify();
    if (result.role !== 'contributor' || !result.subject) throw Error('Invalid benchmark identity');
  };
  for (let i = 0; i < 25; i++) await run();
  const samples: number[] = [];
  const cpu = process.cpuUsage();
  const heap = process.memoryUsage().heapUsed;
  for (let i = 0; i < 500; i++) {
    const start = performance.now();
    await run();
    samples.push(performance.now() - start);
  }
  const used = process.cpuUsage(cpu);
  samples.sort((a, b) => a - b);
  console.log(
    JSON.stringify({
      name,
      count: samples.length,
      p50us: Math.round(samples[249]! * 1000),
      p95us: Math.round(samples[474]! * 1000),
      cpuMs: (used.user + used.system) / 1000,
      heapDeltaKiB: Math.round((process.memoryUsage().heapUsed - heap) / 1024)
    })
  );
}
const auth = betterFixture();
const { test } = await auth.$context;
const user = await test.saveUser(
  test.createUser({ email: 'bench@example.org', emailVerified: true })
);
const { headers } = await test.login({ userId: user.id });
headers.set('origin', origin);
const lookup: Lookup = (issuer, subject, sid, area) =>
  Promise.resolve({
    issuer,
    subject,
    sid,
    area,
    role: 'contributor',
    revoked: false,
    verified: true
  });
await measure('better-session', () => betterExchange(auth, headers, 'community', lookup));

const pair = await generateKeyPair('RS256');
const now = Math.floor(Date.now() / 1000);
const sign = async (data: Record<string, unknown>) =>
  'Bearer ' +
  (await new SignJWT({
    sub: 'member',
    iss: origin,
    sid: 'session',
    aud: 'footballfan-community',
    iat: now,
    exp: now + 600,
    ...data
  })
    .setProtectedHeader({ alg: 'RS256', kid: 'fixture' })
    .sign(pair.privateKey));
const work = workos(origin, 'fixture', pair.publicKey, lookup);
const kit = await sign({ client_id: 'fixture', auth_time: now });
await measure('workos', () => work.verify('community', kit));
const instance = clerk(origin, origin, pair.publicKey, lookup);
const token = await sign({ azp: origin, sts: 'active', fva: [0, -1] });
await measure('clerk', () => instance.verify('community', token));
const project = 'reader-fixture';
const admin = {
  async verifyIdToken(value: string) {
    const { payload } = await jwtVerify(value, pair.publicKey, { algorithms: ['RS256'] });
    return { ...payload, uid: payload.sub };
  }
};
const google = googlePrototype(
  { community: project, editorial: 'editor-fixture' },
  { community: admin, editorial: admin }
)('community');
const id = await sign({
  iss: google.issuer,
  aud: project,
  email_verified: true,
  auth_time: now,
  footballfan_role: 'contributor',
  firebase: { sign_in_provider: 'google.com' }
});
await measure('google', () => google.verify('community', id));
const config = { issuer: 'https://fixture.au.auth0.com/', clientId: 'fixture-client' };
const access = await sign({
  iss: config.issuer,
  azp: config.clientId,
  [claimName]: { role: 'contributor', verified: true, mfa: false }
});
const jwk = { ...(await exportJWK(pair.publicKey)), kid: 'fixture' };
const original = globalThis.fetch;
try {
  globalThis.fetch = () => Promise.resolve(Response.json({ keys: [jwk] }));
  await measure('auth0', () => verifyAuth0(config, 'community', access));
} finally {
  globalThis.fetch = original;
}
