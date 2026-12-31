// Full-month billable references and aggregate returned points only.
// Require an explicit scenario because Google has announced an earliest date.
export function alertCostUSD({ pricing, references, points }) {
  if (
    !['current', 'announced'].includes(pricing) ||
    ![references, points].every((n) => Number.isSafeInteger(n) && n >= 0)
  )
    throw new RangeError('Invalid alert pricing scenario');
  if (pricing === 'current') return 0;
  return references * 0.35 + (points / 1e6) * 0.5;
}
