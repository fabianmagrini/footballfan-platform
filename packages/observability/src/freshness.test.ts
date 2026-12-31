import { expect, it } from 'vitest';

// Owner-approved qualification rule only. Times are milliseconds since response completion.
const deadline = 120_000;
function onTime(ms: number | null) {
  return ms !== null && Number.isFinite(ms) && ms >= 0 && ms <= deadline;
}
function assessIdleWindow(
  metricMs: number | null,
  traceMs: number | null,
  nextRequestMs: number | null
) {
  const valid = (ms: number | null): ms is number => ms !== null && Number.isFinite(ms) && ms >= 0;
  if (nextRequestMs !== null && (!valid(nextRequestMs) || nextRequestMs <= deadline))
    return 'repeat';
  return [metricMs, traceMs].every(onTime) ? 'pass' : 'fail';
}

it('requires both signals by the approved deadline without follow-up traffic', () => {
  expect(assessIdleWindow(0, 120_000, null)).toBe('pass');
  expect(assessIdleWindow(120_000, 60_000, 120_001)).toBe('pass');
  for (const invalid of [null, 120_001, -1, NaN, Infinity]) {
    expect(assessIdleWindow(invalid, 0, null)).toBe('fail');
    expect(assessIdleWindow(0, invalid, null)).toBe('fail');
  }
});

it('discards contaminated windows even when both signals appear', () => {
  for (const next of [1, 120_000, NaN, -1]) {
    expect(assessIdleWindow(100, 200, next)).toBe('repeat');
  }
});

// Owner-approved 3e.5b criteria for a fully sampled, isolated single-fetch fixture.
// metricMs and traceMs measure when the last required evidence became visible.
type Trial = {
  traceId: string;
  linkedPath: string[];
  webDelta: number;
  apiDelta: number;
  metricMs: number | null;
  traceMs: number | null;
  nextRequestMs: number | null;
  drops: number;
};
function complete(trial: Trial) {
  const path = ['GET /', 'reader.fetch', 'GET /api/v1/feed', 'postgres.reader'];
  return (
    trial.traceId.trim().length > 0 &&
    trial.webDelta === 1 &&
    trial.apiDelta === 1 &&
    trial.drops === 0 &&
    trial.linkedPath.length === path.length &&
    path.every((name, index) => trial.linkedPath[index] === name) &&
    assessIdleWindow(trial.metricMs, trial.traceMs, trial.nextRequestMs) === 'pass'
  );
}
const fixture = (traceId: string): Trial => ({
  traceId,
  linkedPath: ['GET /', 'reader.fetch', 'GET /api/v1/feed', 'postgres.reader'],
  webDelta: 1,
  apiDelta: 1,
  metricMs: 120000,
  traceMs: 120000,
  nextRequestMs: null,
  drops: 0
});

it('requires three distinct complete healthy trials without averaging away losses', () => {
  const qualifies = (trials: Trial[]) =>
    trials.length === 3 &&
    new Set(trials.map((t) => t.traceId)).size === 3 &&
    trials.every(complete);
  const trials = ['a', 'b', 'c'].map(fixture);
  expect(qualifies(trials)).toBe(true);
  expect(qualifies(trials.slice(1))).toBe(false);
  for (const change of [
    { traceId: 'a' },
    { webDelta: 0 },
    { apiDelta: 2 },
    { drops: 1 },
    { linkedPath: fixture('c').linkedPath.slice(1) },
    { traceMs: 120001 },
    { metricMs: null },
    { nextRequestMs: 500 }
  ]) {
    expect(qualifies([fixture('a'), fixture('b'), { ...fixture('c'), ...change }])).toBe(false);
  }
});

it('requires visible overflow, correct reader outcomes and fresh recovery evidence', () => {
  const recovered = (
    readers: number,
    reportedDrops: number,
    recoveryMs: number | null,
    trial: Trial
  ) => readers === 2048 && reportedDrops === 512 && onTime(recoveryMs) && complete(trial);
  const fresh = fixture('new');
  expect(recovered(2048, 512, 120000, fresh)).toBe(true);
  expect(recovered(2047, 512, 100, fresh)).toBe(false);
  expect(recovered(2048, 0, 100, fresh)).toBe(false);
  expect(recovered(2048, 512, null, fresh)).toBe(false);
  expect(recovered(2048, 512, 120001, fresh)).toBe(false);
  expect(recovered(2048, 512, 100, { ...fresh, apiDelta: 0 })).toBe(false);
});
