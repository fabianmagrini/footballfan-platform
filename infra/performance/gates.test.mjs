import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, journeys, baselineBytes } from './gates.mjs';
function input() {
  return [
    Object.fromEntries(
      journeys.map((name) => [
        name,
        Array.from({ length: 5 }, () => ({ LCP: 2500, INP: 200, CLS: 0.1 }))
      ])
    ),
    {
      sources: 200,
      delivered: 10000,
      reads: 2000,
      concurrency: 8,
      totalSeconds: 899,
      p95Ms: { top: 399, latest: 5, discussed: 10, popular: 10, catalogue: 10 }
    },
    { ...baselineBytes }
  ];
}
test('nearest rank allows a single outlier at inclusive UX budgets', () => {
  const args = input();
  args[0]['mobile-story'][0].LCP = 4000;
  assert.deepEqual(evaluate(...args).failures, []);
});
for (const metric of ['LCP', 'INP', 'CLS'])
  test(metric + ' cannot hide in other profiles', () => {
    const args = input();
    for (const row of args[0]['desktop-feed'].slice(0, 2)) row[metric] += 1;
    assert.equal(evaluate(...args).failures.length, 1);
  });
test('strict latency, delivery and separate compressed size limits', () => {
  const args = input();
  args[1].p95Ms.catalogue = 400;
  args[1].totalSeconds = 900;
  args[2].css *= 1.11;
  args[2].js *= 1.11;
  assert.equal(evaluate(...args).failures.length, 4);
});
test('reject missing, invalid or incomplete evidence', () => {
  for (const corrupt of [
    (a) => a[0]['desktop-story'].pop(),
    (a) => (a[0]['mobile-feed'][1].CLS = null),
    (a) => a[1].reads--,
    (a) => delete a[1].p95Ms.latest,
    (a) => (a[2].js = 0),
    (a) => (a[0]['desktop-feed'][0].INP = Infinity)
  ]) {
    const args = input();
    corrupt(args);
    assert.throws(() => evaluate(...args));
  }
});
