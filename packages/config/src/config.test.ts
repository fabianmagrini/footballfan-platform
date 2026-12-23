import { it, expect } from 'vitest';
import { loadRuntimeConfig } from './index.js';
it('defaults automation off', () =>
  expect(loadRuntimeConfig({}).AUTOMATED_PUBLICATION_ENABLED).toBe(false));
it('rejects invalid ports', () => expect(() => loadRuntimeConfig({ API_PORT: '65536' })).toThrow());
