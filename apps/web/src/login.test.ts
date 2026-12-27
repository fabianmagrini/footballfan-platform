import { it, expect, vi, afterEach } from 'vitest';
import { manager } from './login';
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
it('uses a same-origin popup callback, PKCE and no persistent user token', async () => {
  vi.stubEnv('VITE_COMMUNITY_ISSUER', 'http://invalid.test');
  vi.stubEnv('VITE_COMMUNITY_CLIENT_ID', 'test-client');
  expect(() => manager()).toThrow();
  vi.stubEnv('VITE_COMMUNITY_ISSUER', 'https://issuer.test');
  const settings = manager().settings;
  expect(settings.popup_redirect_uri).toBe(location.origin + '/sign-in');
  expect(settings.disablePKCE).toBe(false);
  expect(settings.response_type).toBe('code');
  await settings.userStore.set('test-user', 'example');
  expect(await settings.userStore.get('test-user')).toBe('example');
  expect(await manager().settings.userStore.get('test-user')).toBeUndefined();
});

import { configuration, signIn, signOut, headersFor } from './identity';
import { UserManager } from 'oidc-client-ts';
const config = {
  mode: 'auth0' as const,
  issuer: 'https://example.au.auth0.com/',
  clientId: 'fixture-client'
};
it('selects the requested API and exchanges the bearer once for an in-memory proof', async () => {
  const proof = 'a'.repeat(43);
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ proof }))
    .mockResolvedValueOnce(Response.json({ signedOut: true }));
  vi.stubGlobal('fetch', fetch);
  vi.spyOn(UserManager.prototype, 'signinPopup').mockResolvedValue({
    access_token: 'private'
  } as Awaited<ReturnType<UserManager['signinPopup']>>);
  const remove = vi.spyOn(UserManager.prototype, 'removeUser');
  expect(manager(config, 'editorial').settings.extraQueryParams.audience).toBe(
    'footballfan-editorial'
  );
  const session = await signIn(config, 'community');
  expect(remove).toHaveBeenCalledOnce();
  expect(headersFor(session)).toEqual({ 'X-FF-Session': proof });
  expect(fetch).toHaveBeenNthCalledWith(
    1,
    '/api/v1/auth/community',
    expect.objectContaining({ headers: { Authorization: 'Bearer private' } })
  );
  await signOut(session, 'community');
  expect(fetch).toHaveBeenNthCalledWith(
    2,
    '/api/v1/auth/community',
    expect.objectContaining({ method: 'DELETE', headers: { 'X-FF-Session': proof } })
  );
});
it('fails closed on unexpected provider metadata or denied exchange', async () => {
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValueOnce(Response.json({ ...config, issuer: 'https://untrusted.example/' }))
      .mockResolvedValueOnce(new Response(null, { status: 403 }))
  );
  await expect(configuration()).rejects.toThrow();
  vi.spyOn(UserManager.prototype, 'signinPopup').mockResolvedValue({
    access_token: 'private'
  } as Awaited<ReturnType<UserManager['signinPopup']>>);
  const remove = vi.spyOn(UserManager.prototype, 'removeUser');
  await expect(signIn(config, 'community')).rejects.toThrow('403');
  expect(remove).toHaveBeenCalledOnce();
});
