import assert from 'node:assert/strict';

export const journeys = ['desktop-feed', 'desktop-story', 'mobile-feed', 'mobile-story'];
export const baselineBytes = { js: 169947, css: 2517 };

export function evaluate(samples, load, bytes) {
  const failures = [];
  const p75 = {};
  function valid(value, label, min = 0) {
    assert(Number.isFinite(value) && value >= min, 'Invalid ' + label);
    return value;
  }
  for (const journey of journeys) {
    const rows = samples[journey];
    assert(Array.isArray(rows) && rows.length === 5, 'Incomplete ' + journey);
    p75[journey] = {};
    for (const [metric, limit] of Object.entries({ LCP: 2500, INP: 200, CLS: 0.1 })) {
      const values = rows
        .map((row) => valid(row[metric], journey + ' ' + metric, metric === 'LCP' ? 1 : 0))
        .sort((a, b) => a - b);
      const value = values[Math.ceil(values.length * 0.75) - 1];
      p75[journey][metric] = value;
      if (value > limit) failures.push(journey + ' ' + metric + ' exceeds ' + limit);
    }
  }
  for (const [field, value] of Object.entries({
    sources: 200,
    delivered: 10000,
    reads: 2000,
    concurrency: 8
  }))
    assert.equal(load[field], value, field);
  for (const group of ['top', 'latest', 'discussed', 'popular', 'catalogue']) {
    if (valid(load.p95Ms[group], group) >= 400) failures.push(group + ' p95 must be below 400 ms');
  }
  if (valid(load.totalSeconds, 'duration') >= 900) failures.push('delivery deadline');
  const growthPercent = {};
  for (const [ext, baseline] of Object.entries(baselineBytes)) {
    const current = valid(bytes[ext], ext, 1);
    growthPercent[ext] = 100 * (current / baseline - 1);
    if (current > baseline * 1.1) failures.push(ext + ' gzip growth above 10%');
  }
  return { p75, load, bytes, growthPercent, failures };
}
