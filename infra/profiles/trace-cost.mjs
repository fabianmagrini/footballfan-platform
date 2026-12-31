// Application spans only. Use one aggregate request count across the journey.
// Sampling gives an expectation. The exporter can deliver fewer spans.
export function traceCostUSD({ requests, spansPerRequest, ratio, freeSpans }) {
  const full = requests * spansPerRequest;
  if (
    ![requests, freeSpans].every((n) => Number.isSafeInteger(n) && n >= 0) ||
    freeSpans > 2500000 ||
    !Number.isFinite(spansPerRequest) ||
    spansPerRequest < 0 ||
    full > Number.MAX_SAFE_INTEGER ||
    !Number.isFinite(ratio) ||
    ratio < 0 ||
    ratio > 1
  )
    throw new RangeError('Invalid Cloud Trace estimate');
  const expectedSpans = full * ratio;
  const billableSpans = Math.max(0, expectedSpans - freeSpans);
  return { expectedSpans, billableSpans, total: (billableSpans / 1e6) * 0.2 };
}
