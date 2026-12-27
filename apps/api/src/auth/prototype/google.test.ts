import { createHash } from 'node:crypto';
import postgres from 'postgres';
import { migrate } from '../../db/migrate.js';
import { Community } from '../../community/community.js';
import { Sessions, cookieName } from '../sessions.js';
import { expect, it, vi } from 'vitest';
import { generateKeyPair, SignJWT, jwtVerify } from 'jose';
import { googlePrototype } from './google.js';
const projects = { community: 'friend-fixture', editorial: 'editor-fixture' };
const pair = await generateKeyPair('RS256');
const now = Math.floor(Date.now() / 1000);
const firebase = { sign_in_provider: 'google.com' };
const claims = {
  sub: 'alice',
  aud: projects.community,
  iss: 'https://securetoken.google.com/' + projects.community,
  iat: now,
  auth_time: now - 30,
  exp: now + 3600,
  email_verified: true,
  footballfan_role: 'contributor',
  firebase
};
const sign = async (patch: Record<string, unknown> = {}) =>
  'Bearer ' +
  (await new SignJWT({ ...claims, ...patch })
    .setProtectedHeader({ alg: 'RS256' })
    .sign(pair.privateKey));
const admin = {
  verifyIdToken: vi.fn(async (token: string, revoked: boolean) => {
    if (!revoked) throw Error('missing revocation check');
    const { payload } = await jwtVerify(token, pair.publicKey, { algorithms: ['RS256'] });
    if (payload.sub === 'revoked') throw Error('revoked');
    return { ...payload, uid: payload.sub };
  })
};
const select = googlePrototype(projects, { community: admin, editorial: admin });
const community = select('community');
it('pins distinct projects and limits lifetime from sign-in', async () => {
  expect(() =>
    googlePrototype(
      { ...projects, editorial: projects.community },
      { community: admin, editorial: admin }
    )
  ).toThrow();
  expect(await community.verify('community', await sign())).toEqual({
    subject: 'alice',
    role: 'contributor',
    expiry: now + 870,
    authenticatedAt: now - 30
  });
  await expect(community.verify('editorial', await sign())).rejects.toThrow();
  await expect(
    select('editorial').verify(
      'editorial',
      await sign({
        footballfan_role: 'editor',
        firebase: { ...firebase, sign_in_second_factor: 'totp' }
      })
    )
  ).rejects.toThrow();
});
it('rejects tampering and revoked, stale, foreign or malformed identities', async () => {
  await expect(community.verify('community', (await sign()) + 'bad')).rejects.toThrow();
  for (const patch of [
    { sub: 'revoked' },
    { sub: '' },
    { aud: projects.editorial },
    { iss: 'other' },
    { iat: now + 100 },
    { auth_time: now - 901 },
    { auth_time: now + 1 },
    { exp: now - 1 },
    { email_verified: false },
    { firebase: { ...firebase, tenant: 'other' } },
    { firebase: { sign_in_provider: 'password' } },
    { footballfan_role: 'owner' }
  ]) {
    await expect(community.verify('community', await sign(patch))).rejects.toThrow();
  }
});

for (const role of ['moderator', 'editor', 'administrator']) {
  it('requires TOTP and correct surface for ' + role, async () => {
    const area = role === 'moderator' ? 'community' : 'editorial';
    const aud = projects[area];
    const patch = { footballfan_role: role, aud, iss: 'https://securetoken.google.com/' + aud };
    for (const factor of [undefined, 'phone', 'totp']) {
      const token = await sign({
        ...patch,
        firebase: { ...firebase, sign_in_second_factor: factor }
      });
      const result = select(area).verify(area, token);
      if (factor === 'totp') expect((await result).role).toBe(role);
      else await expect(result).rejects.toThrow();
    }
    const wrong = area === 'community' ? 'editorial' : 'community';
    const token = await sign({
      aud: projects[wrong],
      iss: select(wrong).issuer,
      footballfan_role: role,
      firebase: { ...firebase, sign_in_second_factor: 'totp' }
    });
    await expect(select(wrong).verify(wrong, token)).rejects.toThrow();
  });
}
const url = process.env.TEST_DATABASE_URL;
it.skipIf(!url)(
  'enforces admission, cookie binding, proof, expiry and revocation on exchange',
  async () => {
    const schema = 'auth_' + crypto.randomUUID().replaceAll('-', '');
    const db = postgres(url!, { connection: { search_path: schema }, onnotice: () => {} });
    const members = new Community(db, false),
      sessions = new Sessions(db);
    const origin = 'https://fixture.example';
    vi.stubEnv('FF_PROFILE', 'personal');
    vi.stubEnv('WEB_ORIGIN', origin);
    try {
      await db`create schema ${db(schema)}`;
      await migrate(db);
      const login = { method: 'POST', headers: { origin, authorization: await sign() } };
      const exchange = () => sessions.exchange(community, 'community', login, members);
      await expect(exchange()).rejects.toThrow();
      const actor = JSON.stringify([community.issuer, 'alice']);
      const hash = createHash('sha256').update(actor).digest('hex');
      await db`insert into profile_members(profile,subject_hash,approved_by) values ('personal',${hash},'fixture')`;
      await expect(members.requireActiveReader(actor)).rejects.toThrow();
      const { id, proof } = await exchange();
      await members.requireActiveReader(actor);
      const cookie = cookieName('community') + '=' + id;
      const req = { method: 'POST', headers: { origin, cookie, 'x-ff-session': proof! } };
      expect(await sessions.resolve(community, 'community', req)).toEqual({
        subject: 'alice',
        role: 'contributor'
      });
      for (const patch of [
        { origin: 'https://other.example' },
        { cookie: cookie + '; ' + cookie },
        { 'x-ff-session': 'x'.repeat(43) },
        login.headers
      ]) {
        await expect(
          sessions.resolve(community, 'community', {
            ...req,
            headers: { ...req.headers, ...patch }
          })
        ).rejects.toThrow();
      }
      for (const patch of [{ issuer: 'other' }, { clientId: 'other' }])
        await expect(
          sessions.resolve({ ...community, ...patch }, 'community', req)
        ).rejects.toThrow();
      await sessions.revoke(req, 'community');
      await expect(sessions.resolve(community, 'community', req)).rejects.toThrow();
      const reader = await sessions.exchange(community, 'reader', login, members);
      const get = { method: 'GET', headers: { cookie: cookieName('reader') + '=' + reader.id } };
      expect((await sessions.resolve(community, 'reader', get)).subject).toBe('alice');
      await db`update profile_members set revoked_at=now()`;
      await expect(members.requireActiveReader(actor)).rejects.toThrow();
      await expect(exchange()).rejects.toThrow();
      await db`update browser_sessions set expires_at=now()`;
      await expect(sessions.resolve(community, 'reader', get)).rejects.toThrow();
    } finally {
      vi.unstubAllEnvs();
      await db`drop schema if exists ${db(schema)} cascade`;
      await db.end();
    }
  }
);
