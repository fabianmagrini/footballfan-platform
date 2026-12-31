import { pathToFileURL } from 'node:url';
import { operatingProfile } from '../../packages/contracts/dist/profiles.js';
import { cloudflareTarget, combinedTarget } from './personal.mjs';
import { grossAUD } from './cost.mjs';
import { collectorDeltaUSD } from './collector-cost.mjs';
import { snapshotLifecycleCost } from './snapshot-cost.mjs';
import rates from './rates.json' with { type: 'json' };
import usage from './usage.json' with { type: 'json' };

const profile = operatingProfile('personal');
const reserves = {
  state: 0.5,
  kms: 1.5,
  registry: 2,
  secrets: 2.5,
  metrics: 1,
  traces: 0.2,
  dashboards: 0.25
};
const cents = (value) => Math.round(value * 100);
export function screen(google, cloudflare) {
  if (
    ![google, cloudflare].every((v) => Number.isSafeInteger(v) && v >= 0) ||
    !Number.isSafeInteger(google + cloudflare)
  )
    throw RangeError('Expected provider totals in AUD cents');
  const remaining = {
    google: profile.target * 100 - google,
    cloudflare: cloudflareTarget * 100 - cloudflare,
    combined: combinedTarget * 100 - google - cloudflare
  };
  return {
    remaining,
    decision: Object.values(remaining).some((v) => v < 0) ? 'over budget' : 'review only'
  };
}

export function forecast({
  fx = rates.usdPerAud,
  hours = 730,
  tier = profile.tier,
  route = 'web-only',
  extras = true,
  cloudflareCents = 0
} = {}) {
  if (
    !Number.isFinite(fx) ||
    fx <= 0 ||
    ![730, 744].includes(hours) ||
    typeof tier !== 'string' ||
    !Object.hasOwn(rates.dbHour, tier) ||
    !['web-only', 'nat'].includes(route) ||
    typeof extras !== 'boolean'
  )
    throw RangeError('Invalid Personal scenario');
  const base = grossAUD(
    { ...profile, tier },
    { ...rates, usdPerAud: fx },
    { ...usage, hours },
    route
  );
  const components = {
    base,
    reserves: Object.values(reserves).reduce((a, b) => a + b, 0),
    collector: collectorDeltaUSD('sidecar', 10) / fx
  };
  if (extras) {
    // Separate scheduled snapshot, one extra hour across gateway and sidecar stack.
    const monitor = snapshotLifecycleCost({
      hours,
      durationMs: 500,
      starts: hours * 3,
      startupMs: 2000,
      shutdownMs: 1000,
      boost: false
    });
    components.snapshot = (monitor.totalAUD * rates.usdPerAud) / fx;
    components.reader =
      (collectorDeltaUSD('sidecar', 11) -
        collectorDeltaUSD('sidecar', 10) +
        3600 * (rates.activeCpu + 0.5 * rates.serviceMemory) +
        (2000 * rates.requestMillion) / 1e6) /
      fx;
    components.audit = rates.logGiB / fx;
    components.restore = tier === 'db-f1-micro' ? 1 : 2;
  }
  const beforeTax = Object.values(components).reduce((a, b) => a + b, 0);
  const google = cents(beforeTax * 1.1);
  return {
    hours,
    fx,
    tier,
    route,
    components,
    preTaxAUD: cents(beforeTax) / 100,
    gstAUD: (google - cents(beforeTax)) / 100,
    googleAUD: google / 100,
    cloudflareAUD: cloudflareCents / 100,
    combinedAUD: (google + cloudflareCents) / 100,
    ...screen(google, cloudflareCents)
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const [name, options] of Object.entries({
    prior: { extras: false },
    planning: {},
    longMonth: { hours: 744 },
    weakerAUD: { fx: 0.6 },
    nat: { route: 'nat' },
    small: { tier: 'db-g1-small' }
  })) {
    const { components, remaining, ...row } = forecast(options);
    console.log(
      JSON.stringify({ name, ...row, remainingCents: remaining, componentsAUD: components })
    );
  }
}
