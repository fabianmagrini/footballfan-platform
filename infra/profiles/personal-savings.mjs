import { pathToFileURL } from 'node:url';
import { forecast, screen } from './readiness.mjs';
import { collectorDeltaUSD } from './collector-cost.mjs';
import { stateKmsUSD } from './state-kms.mjs';
import { secretCostUSD } from './secret-cost.mjs';
import { registryCostUSD } from './registry-cost.mjs';
import { metricsUSD } from './metrics-cost.mjs';
import rates from './rates.json' with { type: 'json' };
import usage from './usage.json' with { type: 'json' };

// Keep READY-02 intact. Only change the named line items, before GST.
// Usage sensitivities replace reserves and must never be called committed savings.
export function savings({
  hours = 730,
  fx = rates.usdPerAud,
  route = 'web-only',
  dailyHours = 24,
  light = false,
  direct = false
} = {}) {
  if (
    !Number.isInteger(dailyHours) ||
    dailyHours < 1 ||
    dailyHours > 24 ||
    typeof light !== 'boolean' ||
    typeof direct !== 'boolean'
  )
    throw RangeError('Invalid comparison');
  const base = forecast({ hours, fx, route });
  const lines = { ...base.components };
  const running = Math.ceil((hours * dailyHours) / 24);
  lines.base -= ((hours - running) * rates.dbHour['db-f1-micro']) / fx;
  if (light) {
    // 20k responses at 100 KiB, 1 GiB cross-zone, 1 GiB of flow logs.
    const transfer = ((usage.personal.requests * 100) / 1048576) * 0.19 + 0.01;
    lines.base += (transfer + 0.5) / fx - usage.personal.networkAUD - usage.personal.flowLogsAUD;
    const registry = registryCostUSD({ gibMonths: 5, freeGiBMonths: 0 }).total;
    const secrets = secretCostUSD({
      versionMonths: 14,
      accesses: 10000,
      notifications: 0,
      free: false
    }).total;
    const kms = stateKmsUSD(10 * hours, 10000);
    const metrics = metricsUSD({ samples: 5000000 });
    // Retain trace and dashboard allowances. State storage and operations cost USD 0.032.
    lines.reserves = (0.032 + registry + secrets + kms + metrics) / fx + 0.2 + 0.25;
  }
  if (direct) {
    // Replace the collector increment and reprice the additional reader hour.
    lines.collector = collectorDeltaUSD('direct', 1) / fx;
    lines.reader =
      (collectorDeltaUSD('direct', 1) +
        3600 * (rates.activeCpu + 0.5 * rates.serviceMemory) +
        (2000 * rates.requestMillion) / 1e6) /
      fx;
  }
  const google = Math.round(Object.values(lines).reduce((a, b) => a + b, 0) * 110);
  const { decision, remaining } = screen(google, 0);
  return {
    googleAUD: google / 100,
    googleMarginAUD: remaining.google / 100,
    combinedMarginAUD: remaining.combined / 100,
    running,
    decision
  };
}

export const options = {
  baseline: {},
  direct: { direct: true },
  light: { light: true },
  lightDirect: { light: true, direct: true },
  halfDay: { dailyHours: 12 },
  eightHours: { dailyHours: 8 },
  sixHours: { dailyHours: 6 }
};
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.table(
    Object.entries(options).map(([name, inputs]) => ({
      name,
      ...savings(inputs),
      stressAUD: savings({ ...inputs, hours: 744, fx: 0.6 }).googleAUD,
      natAUD: savings({ ...inputs, route: 'nat' }).googleAUD
    }))
  );
}
