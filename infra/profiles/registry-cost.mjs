// Standard Artifact Registry, USD. Pass the remaining billing-account credit
// once across all Personal images. Same-region Cloud Run pulls are free.
export function registryCostUSD({ gibMonths, freeGiBMonths, billableScans = 0 }) {
  if (
    !Number.isFinite(gibMonths) ||
    gibMonths < 0 ||
    !Number.isFinite(freeGiBMonths) ||
    freeGiBMonths < 0 ||
    freeGiBMonths > 0.5 ||
    !Number.isSafeInteger(billableScans) ||
    billableScans < 0
  )
    throw new RangeError('Invalid registry usage');
  const storage = Math.max(0, gibMonths - freeGiBMonths) * 0.1;
  const scanning = billableScans * 0.26;
  return { storage, scanning, total: storage + scanning };
}
