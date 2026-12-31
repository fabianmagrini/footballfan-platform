// Aggregate version-months across locations, including disabled versions.
// Pass available credit once for the entire billing account.
export function secretCostUSD({ versionMonths, accesses, notifications, free }) {
  if (
    !Number.isFinite(versionMonths) ||
    versionMonths < 0 ||
    ![accesses, notifications].every((n) => Number.isSafeInteger(n) && n >= 0) ||
    typeof free !== 'boolean'
  )
    throw new RangeError('Invalid Secret Manager usage');
  const versions = Math.max(0, versionMonths - (free ? 6 : 0)) * 0.06;
  const reads = (Math.max(0, accesses - (free ? 10000 : 0)) * 0.03) / 10000;
  const rotations = Math.max(0, notifications - (free ? 3 : 0)) * 0.05;
  return { versions, reads, rotations, total: versions + reads + rotations };
}
