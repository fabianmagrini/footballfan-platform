// Offline rehearsal only. Never consumed as operations.v1 release evidence.
import { coverage, incident } from '../../packages/contracts/dist/personal-review.js';
const hour = 3600000;
const sydney = new Intl.DateTimeFormat('en-AU', {
  timeZone: 'Australia/Sydney',
  hourCycle: 'h23',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric'
});
function wall(t) {
  const o = Object.fromEntries(sydney.formatToParts(t).map((p) => [p.type, Number(p.value)]));
  return Date.UTC(
    o.year,
    o.month - 1,
    o.day,
    o.hour,
    o.minute,
    o.second,
    new Date(t).getUTCMilliseconds()
  );
}
export function deadline(start, schedule) {
  const { open, close } = coverage.parse(schedule);
  const local = wall(start);
  const date = new Date(local);
  const midnight = date.setUTCHours(0, 0, 0, 0);
  const elapsed = local - midnight;
  if (elapsed >= open * hour && elapsed <= (close - 2) * hour) return start + 2 * hour;
  // Resolve the next local morning with its own UTC offset, including DST changes.
  const morning = midnight + (open + 1 + (elapsed >= open * hour ? 24 : 0)) * hour;
  const due = morning + (morning - wall(morning));
  if (wall(due) !== morning) throw Error('Ambiguous morning');
  return due;
}
function check(ok) {
  if (!ok) throw Error('Inconsistent incident evidence');
}
export function rehearse(input, schedule, now) {
  const i = incident.parse(input);
  const start = Date.parse(i.detected),
    due = deadline(start, schedule);
  check(Number.isSafeInteger(now) && start <= now && i.related !== i.id);
  function read(value, min = start) {
    if (value === undefined) return null;
    const t = Date.parse(value);
    check(min !== null && t >= min && t <= now);
    return t;
  }
  for (const n of i.notifications) read(n.at);
  const ack = read(i.acknowledged);
  const action = read(i.action?.at, i.action?.actor === 'owner' ? ack : start);
  const contained = i.action?.success ? action : null;
  const recovered = read(i.recovered);
  if (action !== null && recovered !== null) check(contained !== null && recovered >= contained);
  const verified = read(i.verification?.at, recovered);
  if (verified !== null) check(i.verification.evidence !== i.action?.evidence);
  const human = read(i.verification?.ownerAt, ack);
  if (human !== null) check(human >= verified);
  const required =
    i.severity === 'critical' || !['availability', 'performance'].includes(i.category);
  if (required && recovered !== null) check(contained !== null);
  const confirmed = required ? human : verified;
  const reviewed = read(i.review?.at, confirmed);
  const closed = read(i.closure?.at, confirmed);
  if (closed !== null) {
    check(ack === null || ack <= closed);
    check(i.closure.method === 'owner' ? ack !== null && closed >= ack : !required);
    if (i.severity === 'critical') check(reviewed !== null);
    if (reviewed !== null) check(closed >= reviewed);
  }
  const automatic = i.closure?.method === 'automatic';
  const missed = required && (ack ?? now) > due;
  const channels = ['mobile', 'email'].filter(
    (c) => !i.notifications.some((n) => n.channel === c && n.delivered)
  );
  const status = !required
    ? 'optional'
    : ack === null
      ? missed
        ? 'overdue'
        : 'pending'
      : missed
        ? 'late'
        : 'on-time';
  return {
    due,
    status,
    missed,
    channels,
    automatic,
    required,
    escalation: channels.length > 0 || status === 'overdue',
    responseMs: ack === null ? null : ack - start,
    lateMs: missed ? (ack ?? now) - due : 0,
    containmentMs: contained === null ? null : contained - start,
    verificationMs: confirmed === null ? null : confirmed - start,
    state:
      closed !== null
        ? 'closed'
        : confirmed !== null
          ? i.severity === 'critical' && reviewed === null
            ? 'review-pending'
            : 'verified'
          : recovered !== null
            ? 'recovered'
            : contained !== null
              ? 'contained'
              : 'detected'
  };
}

export function responsePlan(input, schedule, now) {
  const i = incident.parse(input);
  const result = rehearse(i, schedule, now);
  const actions = [];
  if (result.channels.length) actions.push('delivery-gap');
  if (result.status === 'overdue') actions.push('owner-reminder', 'uncovered-response');
  if (result.state === 'closed') return result.channels.length ? ['review-delivery-gap'] : [];
  if (i.action && !i.action.success) actions.push('containment-failed');
  if (result.state === 'detected') {
    const controls = {
      safety: 'moderator-page',
      security: 'review-session-restriction',
      privacy: 'review-visibility',
      data: 'review-write-freeze',
      spend: 'review-cost-surge',
      unknown: 'urgent-triage'
    };
    if (controls[i.category]) actions.push(controls[i.category]);
  }
  if (result.state === 'review-pending') actions.push('critical-review');
  return actions;
}

// Pure rehearsal. The caller owns the history of already emitted reminders.
export function reminder(input, schedule, now, previous) {
  const i = incident.parse(input);
  const result = rehearse(i, schedule, now);
  if (result.status !== 'overdue') return null;
  const key = i.id + '-' + result.due;
  return previous.has(key) ? null : key;
}
export function recurrence(previous, current, relation, schedule, now) {
  const first = incident.parse(previous);
  const original = rehearse(first, schedule, now);
  const next = incident.parse(current);
  rehearse(next, schedule, now);
  check(Date.parse(next.detected) >= Date.parse(first.detected));
  if (relation === 'duplicate' || relation === 'unresolved') {
    check(next.id === first.id && next.detected === first.detected);
    check(!first.acknowledged || next.acknowledged === first.acknowledged);
    return {
      id: first.id,
      action: relation === 'duplicate' ? 'retain' : 'reopen',
      deadline: original.due
    };
  }
  check(next.id !== first.id);
  if (relation === 'new-after-recovery') {
    check(
      next.related === first.id &&
        original.verificationMs !== null &&
        Date.parse(next.detected) > Date.parse(first.detected) + original.verificationMs
    );
    return { id: next.id, action: 'link' };
  }
  check(relation === 'unknown' || relation === 'unrelated');
  return { id: next.id, action: relation === 'unknown' ? 'investigate' : 'separate' };
}
