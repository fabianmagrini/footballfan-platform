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
