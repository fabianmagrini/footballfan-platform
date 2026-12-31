// First paid tier only. Model one ingestion path per stream.
export function metricsUSD(input) {
  const { samples, mib, freeMiB } = input;
  if (
    samples !== undefined &&
    mib === undefined &&
    freeMiB === undefined &&
    Number.isSafeInteger(samples) &&
    samples >= 0 &&
    samples <= 50_000_000_000
  )
    return (samples / 1_000_000) * 0.06;
  if (
    samples === undefined &&
    Number.isFinite(mib) &&
    mib >= 0 &&
    mib <= 100_000 &&
    Number.isFinite(freeMiB) &&
    freeMiB >= 0 &&
    freeMiB <= 150
  )
    return Math.max(0, mib - freeMiB) * 0.258;
  throw new RangeError('Choose one supported metric billing unit and valid usage');
}
