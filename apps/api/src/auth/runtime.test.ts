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
