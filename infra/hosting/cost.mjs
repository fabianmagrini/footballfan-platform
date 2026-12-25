import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
export function estimate(input) {
  const { currency, budget, usage, rates } = input;
  assert(['AUD', 'USD'].includes(currency) && Number.isFinite(budget) && budget > 0);
  const costs = {};
  for (const key of [
    'regionalDbHours',
    'storageGiB',
    'requestMillion',
    'pairedInstanceHours',
    'workerHours',
    'batchHours',
    'networkAndEdge',
    'backupsAndLogs'
  ]) {
    const quantity = usage[key],
      rate = rates[key];
    assert(
      Number.isFinite(quantity) &&
        quantity >= 0 &&
        Number.isFinite(rate) &&
        rate >= 0 &&
        Number.isFinite(quantity * rate),
      key
    );
    costs[key] = Math.round(quantity * rate * 100);
  }
  const cents = Object.values(costs).reduce((a, b) => a + b, 0);
  assert(Number.isSafeInteger(cents) && cents > 0);
  return {
    currency,
    monthly: cents / 100,
    breakdown: Object.fromEntries(Object.entries(costs).map(([k, v]) => [k, v / 100])),
    thresholds: [50, 90, 100].filter((t) => cents >= budget * t)
  };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(estimate(JSON.parse(readFileSync(process.argv[2], 'utf8'))), null, 2));
}
