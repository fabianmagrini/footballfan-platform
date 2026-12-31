// Model only external Monitoring API calls capable of returning time series.
// Each entry is the number of series returned by one such call per refresh.
export function monitoringReadsUSD({ seriesPerCall, refreshes, freeSeries }) {
  const count = (n) => Number.isSafeInteger(n) && n >= 0;
  if (!Array.isArray(seriesPerCall) || !count(refreshes) || !count(freeSeries) || freeSeries > 1e6)
    throw new RangeError('Invalid Monitoring usage');
  let units = 0;
  for (const series of seriesPerCall) {
    if (!count(series)) throw new RangeError('Invalid series count');
    units += Math.max(1, series);
  }
  const reads = units * refreshes;
  if (!count(reads)) throw new RangeError('Invalid read volume');
  return { reads, total: (Math.max(0, reads - freeSeries) * 0.5) / 1e6 };
}
