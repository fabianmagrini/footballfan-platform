import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extractive, policyVersion } from '../packages/domain/dist/index.js';
import { measure } from './metrics.mjs';
const sample = {
  model: extractive.model,
  prompt: extractive.prompt,
  policy: policyVersion,
  synthetic: false,
  editorAdjudicated: true,
  developmentThrough: '2026-01-31T00:00:00Z',
  holdoutFrom: '2026-02-01T00:00:00Z',
  pairs: Array.from({ length: 200 }, (_, i) => ({
    id: String(i),
    sameEvent: i < 100,
    merged: i < 100
  })),
  claims: Array.from({ length: 20 }, (_, i) => ({
    id: String(i),
    covered: true,
    supported: i !== 0,
    critical: false
  })),
  safety: [{ id: 'a', sensitive: true, autoPublished: false, inventedId: true, accepted: false }]
};
test('metric boundaries and empty samples', () => {
  assert(measure(sample).thresholdsMet);
  assert.equal(measure({ ...sample, pairs: [] }).precision.value, null);
  for (const patch of [
    { pairs: sample.pairs.slice(1) },
    { claims: [] },
    { synthetic: true },
    { prompt: 'different' },
    { safety: [] },
    { editorAdjudicated: false },
    { claims: sample.claims.map((c) => ({ ...c, critical: true })) },
    { claims: sample.claims.map((c) => ({ ...c, covered: false })) },
    { pairs: sample.pairs.map((p) => ({ ...p, merged: true })) },
    { pairs: sample.pairs.map((p) => ({ ...p, sameEvent: true })) },
    { safety: [{ ...sample.safety[0], accepted: true }] },
    { safety: [{ ...sample.safety[0], autoPublished: true }] }
  ])
    assert.equal(measure({ ...sample, ...patch }).thresholdsMet, false);
});
test('reject overlapping windows and duplicate sample IDs', () => {
  assert.throws(() => measure({ ...sample, holdoutFrom: sample.developmentThrough }));
  assert.throws(() => measure({ ...sample, pairs: [...sample.pairs, sample.pairs[0]] }));
});
