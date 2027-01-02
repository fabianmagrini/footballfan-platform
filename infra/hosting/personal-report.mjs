import { incidentSnapshot } from '../../packages/contracts/dist/personal-review.js';
import { rehearse } from './personal-incident.mjs';
const day = 86400000;
function ratio(n, d) {
  return d ? n / d : null;
}
function mean(rows, key) {
  const values = rows.map((x) => x[key]).filter((x) => x !== null);
  return {
    samples: values.length,
    meanMs: ratio(
      values.reduce((a, b) => a + b, 0),
      values.length
    )
  };
}
function metrics(rows, now) {
  const count = (fn) => rows.filter(fn).length;
  const required = rows.filter((r) => r.required && r.due < now);
  const missed = required.filter((r) => r.missed).length;
  return {
    total: rows.length,
    critical: count((r) => r.critical),
    humanDue: required.length,
    onTimeRate: ratio(required.length - missed, required.length),
    missed,
    overdue: count((r) => r.status === 'overdue'),
    notYetDue: count((r) => r.required && r.due >= now),
    response: mean(
      rows.filter((r) => r.required),
      'responseMs'
    ),
    containment: mean(rows, 'containmentMs'),
    verification: mean(rows, 'verificationMs'),
    automaticRate: ratio(
      count((r) => r.automatic),
      rows.length
    ),
    failedNotifications: rows.reduce((n, r) => n + r.failures, 0),
    incidentsMissingDelivery: count((r) => r.channels.length > 0),
    outstandingCriticalReviews: count((r) => r.reviewDue)
  };
}
// One canonical record per incident. Reject ambiguity instead of silently choosing a revision.
export function report(input) {
  const { coverage, cutoff, historyFrom, incidents } = incidentSnapshot.parse(input);
  const now = Date.parse(cutoff),
    first = Date.parse(historyFrom);
  if (first > now || new Set(incidents.map((i) => i.id)).size !== incidents.length)
    throw Error('Invalid history');
  const rows = incidents.map((i) => {
    const at = Date.parse(i.detected);
    if (at < first) throw Error('Outside history');
    return {
      ...rehearse(i, coverage, now),
      at,
      critical: i.severity === 'critical',
      reviewDue: i.severity === 'critical' && !i.review,
      failures: i.notifications.filter((n) => !n.delivered).length
    };
  });
  function period(from, to) {
    const slice = rows.filter((x) => x.at >= from && x.at < to);
    return {
      from: new Date(from).toISOString(),
      until: new Date(to).toISOString(),
      complete: first <= from,
      all: metrics(slice, now),
      critical: metrics(
        slice.filter((x) => x.critical),
        now
      ),
      routine: metrics(
        slice.filter((x) => !x.critical),
        now
      )
    };
  }
  const end = new Date(now);
  const month = (offset) => Date.UTC(end.getUTCFullYear(), end.getUTCMonth() + offset, 1);
  return {
    cutoff,
    rollingDays: [7, 30, 90].map((n) => period(now - n * day, now)),
    lastMonth: period(month(-1), month(0)),
    priorMonth: period(month(-2), month(-1))
  };
}
