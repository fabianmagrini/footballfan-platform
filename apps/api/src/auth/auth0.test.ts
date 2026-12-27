import { it, expect, vi, afterEach } from 'vitest';
import { generateKeyPair, exportJWK, SignJWT } from 'jose';
import { claimName, mfaName, type Surface } from '@footballfan/contracts';
import { provider, verifyAuth0, validateIdentityRuntime } from './auth0.js';
const config = { issuer: 'https://fixture.au.auth0.com/', clientId: 'fixture-client' };
const pair = await generateKeyPair('RS256');
const jwk = { ...(await exportJWK(pair.publicKey)), kid: 'test' };
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
it('requires a complete Auth0 tenant configuration', () => {
  vi.stubEnv('FF_PROFILE', 'personal');
  vi.stubEnv('FF_AUTH0_CLIENT_ID', config.clientId);
  expect(() => provider()).toThrow();
  for (const url of [
    'http://foo.auth0.com/',
    'https://foo.auth0.com/path',
    'https://foo.auth0.com.attacker.com/'
  ]) {
    vi.stubEnv('FF_AUTH0_ISSUER', url);
    expect(() => provider()).toThrow();
  }
  vi.stubEnv('FF_AUTH0_ISSUER', config.issuer);
  expect(provider()).toEqual(config);
});
async function verify(area: Surface, patch: Record<string, unknown> = {}) {
  vi.stubGlobal('fetch', (url: URL) => {
    expect(String(url)).toBe(config.issuer + '.well-known/jwks.json');
    return Promise.resolve(Response.json({ keys: [jwk] }));
  });
  const now = Math.floor(Date.now() / 1000);
  const token = await new SignJWT({
    sub: 'provider|123',
    iat: now,
    exp: now + 3600,
    iss: config.issuer,
    azp: config.clientId,
    [mfaName]: now,
    aud: ['footballfan-' + area, config.issuer + 'userinfo'],
    [claimName]: { role: 'contributor', mfa: false, verified: true },
    ...patch
  })
    .setProtectedHeader({ alg: 'RS256', kid: 'test' })
    .sign(pair.privateKey);
  return verifyAuth0(config, area, 'Bearer ' + token);
}
it('binds tenant, client, audience and short session expiry', async () => {
  const p = await verify('community');
  expect(p.subject).toBe('provider|123');
  expect(p.expiry).toBeLessThanOrEqual(Math.floor(Date.now() / 1000) + 900);
  for (const patch of [
    { iss: 'other' },
    { sub: ' ' },
    { aud: 'footballfan-editorial' },
    { aud: ['footballfan-community', 'footballfan-editorial'] },
    { azp: 'other' },
    { exp: 1 },
    { iat: 1 }
  ])
    await expect(verify('community', patch)).rejects.toMatchObject({ status: 401 });
});
it('requires namespaced roles, verification and privileged MFA', async () => {
  for (const role of ['moderator', 'administrator', 'editor']) {
    const area = role === 'moderator' ? 'community' : 'editorial';
    const claim = { role, verified: true, mfa: true };
    expect((await verify(area, { [claimName]: claim })).role).toBe(role);
    for (const timestamp of [undefined, 1, 'yesterday', Math.floor(Date.now() / 1000) + 600])
      await expect(
        verify(area, { [claimName]: claim, [mfaName]: timestamp })
      ).rejects.toMatchObject({ status: 401 });
    const recent = Math.floor(Date.now() / 1000) - 300;
    expect((await verify(area, { [claimName]: claim, [mfaName]: recent })).expiry).toBe(
      recent + 900
    );
    for (const bad of [{ ...claim, mfa: false }, { ...claim, verified: false }, null])
      await expect(verify(area, { [claimName]: bad, role, amr: ['mfa'] })).rejects.toMatchObject({
        status: 403
      });
    await expect(
      verify(area === 'community' ? 'editorial' : 'community', { [claimName]: claim })
    ).rejects.toMatchObject({ status: 403 });
  }
});

it('refuses missing admission policy, insecure origins and incomplete grants', () => {
  vi.stubEnv('FF_AUTH0_CLIENT_ID', config.clientId);
  vi.stubEnv('FF_AUTH0_ISSUER', config.issuer);
  vi.stubEnv('FF_PROFILE', 'local');
  expect(validateIdentityRuntime).toThrow();
  vi.stubEnv('FF_PROFILE', 'personal');
  vi.stubEnv('WEB_ORIGIN', 'https://reader.example');
  vi.stubEnv('SESSION_DATABASE_URL', undefined);
  expect(validateIdentityRuntime).toThrow();
  for (const role of ['SESSION', 'COMMUNITY', 'EDITOR'])
    vi.stubEnv(role + '_DATABASE_URL', 'postgres://' + role + '@db.example/reader');
  expect(validateIdentityRuntime).not.toThrow();
  for (const site of [
    'http://reader.example',
    'https://reader.example/path',
    'https://user@reader.example'
  ]) {
    vi.stubEnv('WEB_ORIGIN', site);
    expect(validateIdentityRuntime).toThrow();
  }
});

for (const platform of ['ios', 'android']) {
  it('rejects unapproved ' + platform + ' clients on both web surfaces', async () => {
    for (const area of ['community', 'editorial'] as const) {
      await expect(
        verify(area, {
          azp: 'fixture-' + platform,
          [claimName]: {
            role: area === 'editorial' ? 'editor' : 'contributor',
            verified: true,
            mfa: true
          }
        })
      ).rejects.toMatchObject({ status: 401 });
    }
  });
}

it('denies an uncached issuer during a signing key outage', async () => {
  const other = { ...config, issuer: 'https://unavailable.au.auth0.com/' };
  const now = Math.floor(Date.now() / 1000);
  const jwt = await new SignJWT({
    iss: other.issuer,
    iat: now,
    exp: now + 600,
    sub: 'member',
    azp: config.clientId,
    aud: 'footballfan-community',
    [claimName]: { role: 'contributor', verified: true, mfa: false }
  })
    .setProtectedHeader({ alg: 'RS256', kid: 'test' })
    .sign(pair.privateKey);
  const fetch = vi.fn().mockRejectedValue(new Error('fixture outage'));
  vi.stubGlobal('fetch', fetch);
  await expect(verifyAuth0(other, 'community', 'Bearer ' + jwt)).rejects.toMatchObject({
    status: 401
  });
  expect(fetch).toHaveBeenCalledOnce();
});
