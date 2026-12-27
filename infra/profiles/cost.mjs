import assert from 'node:assert/strict';
import rates from './rates.json' with { type: 'json' };
import usage from './usage.json' with { type: 'json' };

function amount(value) {
  assert(Number.isFinite(value) && value >= 0, 'Invalid cost input');
  return value;
}
function money(value) {
  const cents = Math.round(amount(value) * 100);
  assert(Number.isSafeInteger(cents));
  return cents / 100;
}
export function estimate(p, r = rates, u = usage) {
  if (p.name === 'local')
    return {
      currency: 'AUD',
      monthly: 0,
      withoutAllowances: 0,
      target: 0,
      remaining: 0,
      breakdown: {},
      alerts: []
    };
  assert.equal(r.currency, 'USD');
  assert.equal(p.region, r.region);
  const { hours, jobSeconds } = u;
  const fx = 1 / r.usdPerAud;
  assert(amount(hours) > 0 && amount(fx) > 0 && amount(jobSeconds) > 0);
  const load = u[p.name];
  Object.values(load).forEach(amount);
  for (const [key, value] of Object.entries(rates))
    if (typeof value === 'number') assert(amount(r[key]) > 0);
  Object.keys(rates.free).forEach((key) => amount(r.free[key]));
  const periods = [p.poll, p.delivery, p.rank].filter(Boolean);
  const runs = periods.reduce((sum, n) => sum + Math.ceil((hours * 60) / n), 0);
  const seconds = runs * Math.max(60, Math.ceil(jobSeconds * 10) / 10);
  const active = load.activeHours * 3600;
  const idle = Math.max(0, hours * p.min * p.slots * 3600 - active);
  const serviceCpu = 2 * p.cpu * (active * r.activeCpu + idle * r.idleCpu);
  const serviceMemory = (((active + idle) * (p.apiMiB + p.webMiB)) / 1024) * r.serviceMemory;
  const jobCpu = seconds * r.jobCpu,
    jobMemory = seconds * 0.5 * r.jobMemory;
  const workerSeconds = p.rank ? 0 : hours * 3600;
  const workerCpu = workerSeconds * r.workerCpu,
    workerMemory = workerSeconds * 0.5 * r.workerMemory;
  const db = p.ha ? 2 * r.haCpuHour + 7.5 * r.haGiBHour : amount(r.dbHour[p.tier]);
  const schedulerRate = (r.scheduler31Days * hours) / (31 * 24);
  const usd = {
    database: hours * db,
    storage: p.storage * r.ssdGiB * (p.ha ? 2 : 1),
    backups: load.backupGiB * r.backupGiB,
    application: serviceCpu + serviceMemory,
    requests: (load.requests * r.requestMillion) / 1e6,
    jobs: jobCpu + jobMemory,
    ranking: workerCpu + workerMemory,
    scheduler: periods.length * schedulerRate,
    logs: load.logGiB * (r.logGiB + (Math.max(0, p.retention - 30) / 30) * r.retainedGiB)
  };
  // Apply one tier-1 dollar pool across compute modes. Never multiply by service or region.
  const credits = {
    cpu: Math.min(r.free.cpuUSD, serviceCpu + jobCpu + workerCpu),
    memory: Math.min(r.free.memoryUSD, serviceMemory + jobMemory + workerMemory),
    requests: (Math.min(load.requests, r.free.requests) * r.requestMillion) / 1e6,
    scheduler: Math.min(periods.length, r.free.schedules) * schedulerRate,
    logs: Math.min(load.logGiB, r.free.logGiB) * r.logGiB
  };
  const aud = (items) =>
    Object.fromEntries(Object.entries(items).map(([k, v]) => [k, money(v * fx)]));
  const sum = (items) => Object.values(items).reduce((a, b) => a + amount(b), 0);
  const gross = sum(usd) * fx + load.networkAUD;
  const monthly = money(gross - sum(credits) * fx);
  return {
    currency: 'AUD',
    basis: r.basis,
    asOf: r.asOf,
    fxDate: r.fxDate,
    region: r.region,
    audPerUsd: fx,
    hours,
    runs,
    jobBillableSeconds: seconds,
    monthly,
    withoutAllowances: money(gross),
    target: p.target,
    remaining: (p.target * 100 - Math.round(monthly * 100)) / 100,
    alerts: p.alerts.filter((a) => monthly >= a),
    breakdown: { ...aud(usd), networkAllowance: load.networkAUD },
    allowances: aud(credits)
  };
}
