import { expect, it } from 'vitest';
import { storySummarySentenceSchema } from './index.js';
it('requires citations', () =>
  expect(
    storySummarySentenceSchema.safeParse({ text: 'Brief', claimIds: ['c'], sourceIds: [] }).success
  ).toBe(false));
