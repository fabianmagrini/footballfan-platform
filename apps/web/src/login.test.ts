import { it, expect, vi, afterEach } from 'vitest';
import { manager } from './login';
afterEach(() => vi.unstubAllEnvs());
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
