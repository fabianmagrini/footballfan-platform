import assert from 'node:assert/strict';
import { operatingProfile } from '../../packages/contracts/dist/profiles.js';
import { estimate } from './cost.mjs';
import rates from './rates.json' with { type: 'json' };
import usage from './usage.json' with { type: 'json' };

const personal = operatingProfile('personal');
export const cloudflareTarget = 10;
export const combinedTarget = personal.target + cloudflareTarget;

// Reconcile rounded provider amounts in AUD cents. The reserve is not a charge.
function total(google, cloudflare) {
  const cents = Math.round(google * 100) + Math.round(cloudflare * 100);
  assert(Number.isSafeInteger(cents * 12));
  const monthly = cents / 100;
  return {
    google,
    cloudflare,
    monthly,
    annual: (cents * 12) / 100,
    remaining: (combinedTarget * 100 - cents) / 100,
    googleAlerts: personal.alerts.filter((a) => google >= a),
    combinedCheckpoints: [25, 40, 50, combinedTarget].filter((a) => monthly >= a),
    overGoogle: google > personal.target,
    overCloudflare: cloudflare > cloudflareTarget,
    overCombined: monthly > combinedTarget
  };
}

export function personalScenarios(r = rates, u = usage, workersUSD = 5) {
  assert(Number.isFinite(workersUSD) && workersUSD >= 0);
  const cloudflare = Math.round((workersUSD / r.usdPerAud) * 100) / 100;
  const cases = [];
  for (const tier of ['db-f1-micro', 'db-g1-small']) {
    for (const mode of ['web-only', 'scheduled']) {
      const p = { ...personal, tier };
      const cost = estimate(p, r, u, mode);
      const long = estimate(p, r, { ...u, hours: 744 }, mode);
      cases.push({
        tier,
        mode,
        runs: cost.runs,
        gatewayGross: cost.breakdown.gateway,
        withAllowances: total(cost.monthly, cloudflare),
        withoutAllowances: total(cost.withoutAllowances, cloudflare),
        month31Days: {
          withAllowances: total(long.monthly, cloudflare),
          withoutAllowances: total(long.withoutAllowances, cloudflare)
        }
      });
    }
  }
  // Mutually exclusive Micro launch comparisons. Tunnel replaces the Worker and gateway.
  const launchNetwork = ['web-only', 'nat', 'nat-stress', 'tunnel'].map((mode) => {
    const project = (hours) => {
      const cost = estimate(personal, r, { ...u, hours }, mode);
      const fee = mode === 'tunnel' ? 0 : cloudflare;
      return {
        hours,
        breakdown: cost.breakdown,
        withAllowances: total(cost.monthly, fee),
        withoutAllowances: total(cost.withoutAllowances, fee)
      };
    };
    return { mode, month: project(u.hours), month31Days: project(744) };
  });
  return {
    launchNetwork,
    currency: 'AUD',
    hours: u.hours,
    rateSnapshot: r.asOf,
    usdPerAud: r.usdPerAud,
    workersUSD,
    targets: { google: personal.target, cloudflare: cloudflareTarget, combined: combinedTarget },
    basis:
      'Partial estimate. Gateway mirrors app usage except on limited Tunnel. Workers fee applies only to gateway routes. No promotional credits.',
    unpriced: [
      'tax',
      'state and KMS',
      'registry and secrets',
      'traffic and network logs beyond allowances',
      'Cloudflare Access and overages',
      'additional telemetry and email'
    ],
    cases
  };
}
