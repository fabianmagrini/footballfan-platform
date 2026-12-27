import { afterEach, expect, it, vi } from 'vitest';
import { provider } from './runtime.js';
import { IdentityController } from './controller.js';
import { Sessions } from './sessions.js';

afterEach(() => {
  vi.unstubAllEnvs();
});
it('keeps hosted access disabled without Auth0 even with Google project settings', () => {
  vi.stubEnv('FF_PROFILE', 'personal');
  vi.stubEnv('FF_AUTH0_ISSUER', undefined);
  vi.stubEnv('FF_AUTH0_CLIENT_ID', undefined);
  vi.stubEnv('GOOGLE_CLOUD_PROJECT', 'fixture');
  const controller = new IdentityController(new Sessions(), null);
  expect(provider()).toBeUndefined();
  expect(controller.settings()).toEqual({ mode: 'disabled' });
  const issuer = 'https://fixture.au.auth0.com/',
    clientId = 'fixture-client';
  vi.stubEnv('FF_AUTH0_ISSUER', issuer);
  vi.stubEnv('FF_AUTH0_CLIENT_ID', clientId);
  expect(controller.settings()).toEqual({ mode: 'auth0', issuer, clientId });
});

it('does not select another provider from ambient settings', () => {
  vi.stubEnv('FF_PROFILE', 'personal');
  vi.stubEnv('FF_AUTH0_ISSUER', undefined);
  vi.stubEnv('FF_AUTH0_CLIENT_ID', undefined);
  for (const name of ['BETTER_AUTH_URL', 'WORKOS_CLIENT_ID', 'CLERK_PUBLISHABLE_KEY'])
    vi.stubEnv(name, 'fixture');
  expect(provider()).toBeUndefined();
  vi.stubEnv('FF_AUTH0_CLIENT_ID', 'fixture-client');
  expect(() => provider()).toThrow('Invalid identity configuration');
});
