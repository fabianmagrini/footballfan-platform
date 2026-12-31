import rates from './rates.json' with { type: 'json' };
import usage from './usage.json' with { type: 'json' };
import { operatingProfile } from '../../packages/contracts/dist/profiles.js';

// Incremental USD before credits. Hours are aggregate billed instance-hours
// including idle time and minimum billing, not elapsed request duration.
export function collectorDeltaUSD(mode, hours) {
  if (!Number.isFinite(hours) || hours < 0) throw new RangeError('Invalid billable hours');
  const p = operatingProfile('personal');
  const appCpu = 2 * p.cpu;
  const appGiB = (p.webMiB + p.apiMiB) / 1024;
  const requestRate = appCpu * rates.activeCpu + appGiB * rates.serviceMemory;
  // Sydney instance-based CPU and memory rates match the Jobs SKUs in this snapshot.
  const collectorRate = rates.jobCpu + 0.5 * rates.jobMemory;
  switch (mode) {
    case 'direct':
      return hours * 3600 * requestRate;
    case 'dedicated':
      return hours * 3600 * collectorRate;
    case 'sidecar': {
      const combined = collectorRate + appCpu * rates.jobCpu + appGiB * rates.jobMemory;
      return 3600 * (hours * combined - usage.personal.activeHours * requestRate);
    }
    default:
      throw new RangeError('Unknown collection mode');
  }
}
