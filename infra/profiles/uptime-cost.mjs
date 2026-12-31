// Public checks only. Aggregate executions in the same project before credit.
// Each schedule models one check and a regular cadence over the planning period.
export function uptimeCostUSD({ hours, checks, freeExecutions }) {
  if (
    !Number.isSafeInteger(hours) ||
    hours < 1 ||
    hours > 744 ||
    !Array.isArray(checks) ||
    !Number.isSafeInteger(freeExecutions) ||
    freeExecutions < 0 ||
    freeExecutions > 1e6
  )
    throw new RangeError('Invalid uptime estimate');
  let executions = 0;
  for (const { minutes, locations } of checks) {
    if (![1, 5, 10, 15].includes(minutes) || !Number.isSafeInteger(locations) || locations < 3)
      throw new RangeError('Invalid public check cadence or location count');
    executions += ((hours * 60) / minutes) * locations;
  }
  if (!Number.isSafeInteger(executions)) throw new RangeError('Invalid execution count');
  const billable = Math.max(0, executions - freeExecutions);
  return { executions, billable, total: (billable * 0.3) / 1000 };
}
