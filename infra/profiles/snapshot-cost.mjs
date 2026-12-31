import rates from './rates.json' with { type: 'json' };

// Isolated warm calls, 1 vCPU and 512 MiB, no shared credits or lifecycle overhead.
// Return unrounded AUD so a marginal overrun cannot disappear in display rounding.
export function warmSnapshotCost(durationMs, hours = 730) {
  if (!Number.isSafeInteger(durationMs) || durationMs < 1 || durationMs > 60000)
    throw new RangeError('Expected a non-overlapping duration of 1–60000 ms');
  if (!Number.isInteger(hours) || hours < 1 || hours > 744)
    throw new RangeError('Expected 1–744 whole hours');
  const calls = hours * 60;
  const billedMs = Math.ceil(durationMs / 100) * 100;
  const seconds = (calls * billedMs) / 1000;
  const compute = seconds * (rates.activeCpu + 0.5 * rates.serviceMemory);
  const requests = (calls * rates.requestMillion) / 1e6;
  const scheduler = (rates.scheduler31Days * hours) / 744;
  const totalAUD = (compute + requests + scheduler) / rates.usdPerAud;
  return { calls, billedMs, seconds, totalAUD };
}

// One cold invocation per lifecycle. Shutdown occurs after the boost window.
// Conservatively price memory across the full boosted interval.
export function snapshotLifecycleCost({
  durationMs,
  hours = 730,
  starts,
  startupMs,
  shutdownMs,
  boost
}) {
  const warm = warmSnapshotCost(durationMs, hours);
  if (
    !Number.isSafeInteger(starts) ||
    starts < 0 ||
    starts > warm.calls ||
    typeof boost !== 'boolean'
  )
    throw new RangeError('Invalid cold starts or boost setting');
  if (
    !Number.isSafeInteger(startupMs) ||
    startupMs < 1 ||
    !Number.isSafeInteger(shutdownMs) ||
    shutdownMs < 0 ||
    shutdownMs > 10000
  )
    throw new RangeError('Invalid startup or shutdown duration');
  const start = Math.ceil(startupMs / 100) / 10;
  const stop = Math.ceil(shutdownMs / 100) / 10;
  const request = warm.billedMs / 1000;
  if (start + Math.max(request, boost ? 10 : 0) + stop > 60)
    throw new RangeError('Lifecycle overlaps the next scheduled call');
  // Replace already-priced request time inside the boost window once.
  const overlap = boost ? Math.min(10, request) : 0;
  const cpuSeconds = starts * ((boost ? 2 * (start + 10) : start) - overlap + stop);
  const gibSeconds = starts * 0.5 * (start + (boost ? 10 : 0) - overlap + stop);
  const extraAUD =
    (cpuSeconds * rates.activeCpu + gibSeconds * rates.serviceMemory) / rates.usdPerAud;
  return {
    calls: warm.calls,
    cpuSeconds,
    gibSeconds,
    extraAUD,
    totalAUD: warm.totalAUD + extraAUD
  };
}

// Replace failed first attempts in the approved 730-hour scenario.
// At most one extra warm request per failure. Keep the same 2,190 lifecycles.
export function snapshotFailureCost({ failures, failedMs, retries = 0, retryMs = 500 }) {
  const base = snapshotLifecycleCost({
    durationMs: 500,
    starts: 2190,
    startupMs: 2000,
    shutdownMs: 1000,
    boost: false
  });
  if (
    !Number.isSafeInteger(failures) ||
    failures < 0 ||
    failures > base.calls ||
    !Number.isSafeInteger(retries) ||
    retries < 0 ||
    retries > failures
  )
    throw new RangeError('Invalid first failure or retry count');
  const failed = warmSnapshotCost(failedMs).billedMs;
  const retry = warmSnapshotCost(retryMs).billedMs;
  if (retries && failed + retry >= 60000) throw new RangeError('No room for retry backoff');
  const deltaSeconds = (failures * (failed - 500) + retries * retry) / 1000;
  const extraAUD =
    (deltaSeconds * (rates.activeCpu + 0.5 * rates.serviceMemory) +
      (retries * rates.requestMillion) / 1e6) /
    rates.usdPerAud;
  return {
    attempts: base.calls + retries,
    deltaSeconds,
    extraAUD,
    totalAUD: base.totalAUD + extraAUD
  };
}
