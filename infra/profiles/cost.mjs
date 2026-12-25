import assert from 'node:assert/strict';
import rates from './rates.json' with { type: 'json' };
export function estimate(p, r = rates) {
  assert.equal(r.currency, 'AUD');
  const round = (value) => {
    assert(Number.isFinite(value) && value >= 0);
    return Math.round(value * 100);
  };
  if (p.name === 'local')
    return { currency: 'AUD', monthly: 0, target: 0, remaining: 0, breakdown: {}, alerts: [] };
  // Charge at least one minute per scheduled execution, before free-tier credits.
  const runs = [p.poll, p.delivery, p.rank]
    .filter(Boolean)
    .reduce((sum, min) => sum + Math.ceil((r.hours * 60) / min), 0);
  const cents = {
    database: round(r.dbHour[p.tier] * r.hours),
    storage: round(p.storage * r.storageGiB * (p.ha ? 2 : 1)),
    application: round((p.min * p.slots * r.hours + r.additionalHours[p.name]) * r.pairedHour),
    ranking: round(p.rank ? 0 : r.hours * r.workerHour),
    jobs: round(runs * r.jobMinute),
    logs: round(p.retention * r.retentionDay),
    networkAndBackups: round(r.network[p.name])
  };
  const total = Object.values(cents).reduce((a, b) => a + b, 0);
  assert(Number.isSafeInteger(total) && total > 0);
  return {
    currency: r.currency,
    basis: r.basis,
    runs,
    monthly: total / 100,
    target: p.target,
    remaining: (100 * p.target - total) / 100,
    alerts: p.alerts.filter((a) => total >= a * 100),
    breakdown: Object.fromEntries(Object.entries(cents).map(([k, v]) => [k, v / 100]))
  };
}
