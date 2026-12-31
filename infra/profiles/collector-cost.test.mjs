import { screen } from './readiness.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import rates from './rates.json' with { type: 'json' };
import { collectorDeltaUSD } from './collector-cost.mjs';
const cents = (mode, hours) => Math.round((100 * collectorDeltaUSD(mode, hours)) / rates.usdPerAud);
test('direct export charges only additional app time and dedicated collector adds full runtime', () => {
  assert.deepEqual(
    [0, 1, 2].map((h) => cents('direct', h)),
    [0, 39, 78]
  );
  assert.deepEqual(
    [730, 744].map((h) => cents('dedicated', h)),
    [9191, 9368]
  );
});
test('instance billing replaces app compute once and leaves gateway unchanged', () => {
  assert.deepEqual(
    [10, 15, 20].map((h) => cents('sidecar', h)),
    [183, 371, 560]
  );
  assert(cents('sidecar', 13) < 325 && cents('sidecar', 14) > 325);
});
test('reject invalid collector assumptions', () => {
  for (const h of [-1, NaN, Infinity, '5'])
    assert.throws(() => collectorDeltaUSD('direct', h), RangeError);
  assert.throws(() => collectorDeltaUSD('unknown', 1), RangeError);
});

// Owner-approved review criteria. Inputs are fully reconciled monthly AUD cents.
// A review result never grants permission to create resources.
function hostingReview({ google, cloudflare, evidence, changed = false }) {
  if (![google, cloudflare].every((n) => Number.isSafeInteger(n) && n >= 0)) return 'incomplete';
  if (screen(google, cloudflare).decision === 'over budget') return 'over budget';
  if (changed) return 'reassess';
  if (evidence !== true) return 'incomplete';
  return 'owner review';
}
test('Personal review respects each allocation even when the combined amount fits', () => {
  const full = { google: 5000, cloudflare: 1000, evidence: true };
  assert.equal(hostingReview(full), 'owner review');
  assert.equal(hostingReview({ ...full, google: 5001, cloudflare: 0 }), 'over budget');
  assert.equal(hostingReview({ ...full, google: 3675, cloudflare: 1001 }), 'over budget');
  assert.equal(hostingReview({ ...full, changed: true }), 'reassess');
  for (const invalid of [undefined, null, NaN, -1, 1.5, '0']) {
    assert.equal(hostingReview({ ...full, google: invalid }), 'incomplete');
    assert.equal(hostingReview({ ...full, cloudflare: invalid }), 'incomplete');
  }
});
test('partial collector scenarios can rule out a route but cannot clear hosting', () => {
  const partial = (mode, hours) =>
    hostingReview({ google: 3675 + cents(mode, hours), cloudflare: 0, evidence: false });
  assert.equal(partial('direct', 1), 'incomplete');
  assert.equal(partial('sidecar', 13), 'incomplete');
  assert.equal(partial('sidecar', 14), 'incomplete');
  assert.equal(partial('dedicated', 730), 'over budget');
});
