import usage from './usage.json' with { type: 'json' };
import { personalScenarios } from './personal.mjs';
import { estimate } from './cost.mjs';
import { operatingProfile, profileName } from '../../packages/contracts/dist/profiles.js';
import assert from 'node:assert/strict';
export const reviewedCeilings = { local: 0, personal: 49.19, beta: 191.18, production: 942.92 };
export function plan(name) {
  const p = operatingProfile(name);
  const forecast = estimate(p);
  if (p.name === 'personal') {
    forecast.sensitivityAUD = {
      month31Days: estimate(p, undefined, { ...usage, hours: 744 }).monthly,
      jobsAtTimeout: estimate(p, undefined, { ...usage, jobSeconds: p.timeout }).monthly
    };
  }
  const scenarios = p.name === 'personal' ? personalScenarios() : null;
  const hosted = p.provider === 'gcp';
  const gates = hosted
    ? [
        'owner approval',
        'reviewed rate card and billing channel',
        'private ingress and identity',
        'verified digests and restricted database grants',
        'restore and rollback rehearsal',
        'retention and source rights review'
      ]
    : [];
  if (scenarios) {
    gates.push('verify combined Google and Cloudflare costs including unpriced items');
  }
  if (forecast.monthly > reviewedCeilings[p.name])
    gates.push('exceeds reviewed OP forecast ceiling');
  if (forecast.remaining < 0) gates.unshift('over target');
  if (forecast.withoutAllowances > p.target && forecast.remaining >= 0)
    gates.unshift('over target without free allowances');
  if (forecast.sensitivityAUD?.month31Days > p.target) gates.push('31-day month exceeds target');
  if (p.staging === 'temporary') gates.push('expiry within seven days and retirement owner');
  if (p.ha) gates.push('two warm slots and regional failover rehearsal');
  return {
    profile: p,
    forecast,
    ...(scenarios
      ? {
          forecastScope: 'Scheduled Google baseline excluding gateway and Cloudflare',
          personalScenarios: scenarios
        }
      : {}),
    provision: false,
    activation: false,
    gates,
    hosting: hosted
      ? {
          environment: 'staging',
          slots: p.slots === 2 ? ['blue', 'green'] : ['blue'],
          profile: p.name,
          paused: true,
          ranking: scenarios ? 'omitted' : p.rank ? 'scheduled' : 'continuous'
        }
      : null
  };
}
export function transition(from, to, inventory) {
  const a = operatingProfile(from),
    b = operatingProfile(to);
  assert.notEqual(a.name, b.name);
  const target = plan(to);
  const risks = [];
  if (a.storage > b.storage)
    risks.push('Use a fresh database and logical restore. Never shrink a disk in place.');
  if (a.ha && !b.ha) risks.push('Obtain explicit acceptance of reduced availability.');
  if (a.retention > b.retention)
    risks.push('Review retention holds before shortening log lifetime.');
  if (a.rank !== b.rank)
    risks.push('Stop the previous rank scheduler or worker before starting its replacement.');
  if (!inventory) risks.push('Missing source, membership and database inventory.');
  else {
    for (const key of ['sources', 'members', 'usedGiB']) {
      assert(Number.isSafeInteger(inventory[key]) && inventory[key] >= 0);
      if (inventory[key] >= (key === 'usedGiB' ? b.storage : b[key] + 1))
        risks.push('Resolve capacity for ' + key);
    }
  }
  return {
    from,
    to,
    direction:
      profileName.options.indexOf(from) < profileName.options.indexOf(to) ? 'upgrade' : 'downgrade',
    monthlyDeltaAUD: Math.round((target.forecast.monthly - estimate(a).monthly) * 100) / 100,
    target,
    risks,
    provision: false,
    steps: [
      'Record current digests, profile, traffic and database recovery point. Freeze changes and drain queues.',
      b.provider === 'local'
        ? 'Use fixtures only. Never copy hosted data to local.'
        : a.provider === 'local'
          ? 'Start with an empty isolated target and approved data only.'
          : 'Restore into isolated target state. Reconcile row counts and pending events.',
      'Verify PostgreSQL 17, additive migrations and both app versions. Reapprove membership and source limits.',
      'Rehearse smoke, load, accessibility, alert and restore checks. Keep writes frozen through read-only cutover validation.'
    ],
    rollback: [
      'On failed checks keep writes frozen, pause target jobs and route back to the retained source.',
      'If writes resumed, reconcile divergent events and obtain recovery approval before switching back.',
      'Restore previous digests and job ownership. Verify readiness, queue lag and member access before reopening.'
    ]
  };
}
