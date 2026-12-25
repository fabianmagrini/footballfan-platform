import { it, expect } from 'vitest';
import { loadRuntimeConfig } from './index.js';
it('defaults automation off', () =>
  expect(loadRuntimeConfig({}).AUTOMATED_PUBLICATION_ENABLED).toBe(false));
it('rejects invalid ports', () => expect(() => loadRuntimeConfig({ API_PORT: '65536' })).toThrow());

it('validates the selected profile before service startup', () => {
  expect(loadRuntimeConfig({}).FF_PROFILE).toBe('local');
  expect(loadRuntimeConfig({ FF_PROFILE: 'personal' }).FF_PROFILE).toBe('personal');
  expect(() => loadRuntimeConfig({ FF_PROFILE: 'prod' })).toThrow();
  expect(() =>
    loadRuntimeConfig({ FF_PROFILE: 'production', AUTOMATED_PUBLICATION_ENABLED: 'true' })
  ).toThrow();
});
