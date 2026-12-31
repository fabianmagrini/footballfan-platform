import assert from 'node:assert/strict';

// USD list rates for software symmetric keys. Supply aggregate billable
// version-hours across both state keys, including retained old versions.
export function stateKmsUSD(versionHours, operations) {
  assert(Number.isFinite(versionHours) && versionHours >= 0);
  assert(Number.isSafeInteger(operations) && operations >= 0);
  return versionHours * 0.000082192 + (operations / 10000) * 0.03;
}
