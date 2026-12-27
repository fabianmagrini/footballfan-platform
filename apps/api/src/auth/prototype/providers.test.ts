import { clerk } from './clerk.js';
import { generateKeyPair, SignJWT } from 'jose';
import { it, expect } from 'vitest';
import { workos } from './workos.js';
import type { Approval } from './candidate.js';
const pair = await generateKeyPair('RS256');
const now = Math.floor(Date.now() / 1000);
const issuer = 'https://issuer.example';
const approval: Approval = {
  issuer,
  subject: 'member',
  sid: 'session',
  role: 'editor',
  area: 'editorial',
  verified: true,
  revoked: false,
  challenge: now - 10
};
const claims = {
  iss: issuer,
  sub: 'member',
  sid: 'session',
  aud: 'footballfan-editorial',
  iat: now,
  exp: now + 600
};
const sign = async (patch: Record<string, unknown>) =>
  'Bearer ' +
  (await new SignJWT({ ...claims, ...patch })
    .setProtectedHeader({ alg: 'RS256' })
    .sign(pair.privateKey));
it('WorkOS requires explicit client, fresh auth and independent session-bound factor', async () => {
  const verify = async (patch = {}, record = approval) =>
    workos(issuer, 'client', pair.publicKey, () => Promise.resolve(record)).verify(
      'editorial',
      await sign({ auth_time: now - 60, client_id: 'client', ...patch })
    );
  expect((await verify()).expiry).toBe(now + 290);
  for (const patch of [
    { client_id: 'wrong' },
    { auth_time: now - 901 },
    { auth_time: now + 1 },
    { aud: undefined },
    { sid: 'another' }
  ])
    await expect(verify(patch)).rejects.toThrow();
  await expect(verify({ amr: ['mfa'] }, { ...approval, challenge: 0 })).rejects.toThrow();
});

const site = 'https://reader.example';
const clerkToken = { azp: site, fva: [2, 0], sts: 'active' };
it('Clerk requires exact origin, active status and recent second factor', async () => {
  const verify = async (patch = {}) =>
    clerk(issuer, site, pair.publicKey, () => Promise.resolve(approval)).verify(
      'editorial',
      await sign({ ...clerkToken, ...patch })
    );
  expect((await verify()).expiry).toBe(now + 241);
  for (const patch of [
    { azp: undefined },
    { azp: site + '.invalid' },
    { sts: 'pending' },
    { act: {} },
    { fva: [0, -1] },
    { fva: [6, 5] },
    { fva: [20, 0] },
    { fva: [1] }
  ])
    await expect(verify(patch)).rejects.toThrow();
});
