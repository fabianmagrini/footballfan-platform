import test from 'node:test';
import assert from 'node:assert/strict';
import { deadline, rehearse } from './personal-incident.mjs';
import { operationsSchema } from '../../packages/contracts/dist/index.js';
const schedule = { open: 7, close: 21 }; // synthetic
const start = Date.parse('2027-01-01T00:00:00Z');
const stamp = (m) => new Date(start + m * 60000).toISOString();
const sample = {
  schema: 'personal-incident.v2',
  id: 'one',
  category: 'security',
  severity: 'critical',
  detected: stamp(0),
  notifications: ['mobile', 'email'].map((channel) => ({ channel, delivered: true, at: stamp(0) })),
  action: { at: stamp(1), actor: 'automation', success: true, evidence: 'restricted' }
};
const run = (over = {}, t = 150) => rehearse({ ...sample, ...over }, schedule, start + t * 60000);
test('Sydney boundaries and both seasonal offsets', () => {
  for (const [date, minutes] of [
    ['2027-01-01T07:00+11:00', 120],
    ['2027-01-01T19:00+11:00', 120],
    ['2027-01-01T19:01+11:00', 779],
    ['2027-04-03T21:00+11:00', 720],
    ['2027-10-02T21:00+10:00', 600],
    ['2027-04-04T02:30+11:00', 390],
    ['2027-04-04T02:30+10:00', 330],
    ['2027-10-03T01:59+10:00', 301],
    ['2027-10-03T03:00+11:00', 300]
  ]) {
    const t = Date.parse(date);
    assert.equal(deadline(t, schedule) - t, minutes * 60000);
  }
});
test('strict edge, missing delivery and late ownership', () => {
  assert.equal(run({}, 120).status, 'pending');
  assert.equal(run({ acknowledged: stamp(120) }).status, 'on-time');
  assert.equal(run({ acknowledged: new Date(start + 7200001).toISOString() }).lateMs, 1);
  assert.equal(run().status, 'overdue');
  assert.equal(run({ acknowledged: stamp(135) }).lateMs, 900000);
  assert.deepEqual(run({ notifications: sample.notifications.slice(1) }).channels, ['mobile']);
  assert.equal(run({ notifications: [] }, 5).escalation, true);
});
const recovered = {
  acknowledged: stamp(30),
  recovered: stamp(5),
  verification: { at: stamp(6), ownerAt: stamp(35), evidence: 'probe' }
};
const closure = {
  at: stamp(45),
  method: 'owner',
  reason: 'verified',
  resolutionReceipt: 'receipt'
};
test('automated protection before ownership and manual after ownership', () => {
  assert.equal(run(recovered).state, 'review-pending');
  assert.equal(
    run({ ...recovered, review: { at: stamp(40), evidence: 'review' }, closure }).state,
    'closed'
  );
  assert.equal(
    run({ acknowledged: stamp(1), action: { ...sample.action, actor: 'owner', at: stamp(2) } })
      .state,
    'contained'
  );
  assert.equal(operationsSchema.safeParse(sample).success, false);
});
test('reject invalid order, failed action, automatic critical closure and missing review', () => {
  for (const patch of [
    { ...recovered, closure },
    { ...recovered, closure: { ...closure, method: 'automatic' } },
    { ...recovered, action: { ...sample.action, success: false } },
    { action: { ...sample.action, actor: 'owner' } },
    { action: { ...sample.action, at: stamp(-1) } },
    { ...recovered, verification: { at: stamp(6), evidence: 'restricted' } },
    { acknowledged: stamp(151) },
    { schema: 'operations.v1' }
  ])
    assert.throws(() => run(patch));
  assert.equal(run({ action: { ...sample.action, success: false } }).state, 'detected');
});
test('independently verified routine recovery only', () => {
  const patch = {
    category: 'availability',
    severity: 'routine',
    recovered: stamp(5),
    verification: { at: stamp(6), evidence: 'probe' },
    closure: { ...closure, method: 'automatic' }
  };
  assert.equal(run(patch).state, 'closed');
  for (const category of ['unknown', 'safety', 'privacy', 'security', 'data', 'spend'])
    assert.throws(() => run({ ...patch, category }));
});

import { responsePlan } from './personal-incident.mjs';
import { report } from './personal-report.mjs';
import { spawnSync } from 'node:child_process';
const snapshot = {
  schema: 'personal-report.v1',
  coverage: schedule,
  cutoff: stamp(180),
  historyFrom: stamp(0),
  incidents: [sample]
};
test('redacted response recommendations never issue duplicate channel actions', () => {
  for (const [category, expected] of Object.entries({
    safety: 'moderator-page',
    security: 'review-session-restriction',
    privacy: 'review-visibility',
    spend: 'review-cost-surge',
    data: 'review-write-freeze',
    unknown: 'urgent-triage'
  })) {
    const actions = responsePlan(
      { ...sample, category, action: undefined, notifications: [] },
      schedule,
      start + 7300000
    );
    assert.deepEqual(actions, ['delivery-gap', 'owner-reminder', 'uncovered-response', expected]);
  }
});
test('six of eight on time, two automatic closures, one late and one overdue', () => {
  const incidents = Array.from({ length: 10 }, (_, j) => ({
    ...sample,
    id: 'case' + j,
    acknowledged: j < 6 ? stamp(120) : j === 6 ? stamp(135) : undefined,
    ...(j < 8
      ? {}
      : {
          category: 'performance',
          severity: 'routine',
          ...recovered,
          acknowledged: undefined,
          verification: { at: stamp(6), evidence: 'probe' },
          closure: { ...closure, method: 'automatic' }
        })
  }));
  const data = report({ ...snapshot, incidents });
  const { all, critical, routine, complete } = data.rollingDays[0];
  assert.equal(complete, false);
  assert.equal(critical.total, 8);
  assert.equal(routine.total, 2);
  assert.equal(all.missed, 2);
  assert.equal(all.overdue, 1);
  assert.equal(all.onTimeRate, 0.75);
  assert.equal(all.automaticRate, 0.2);
  assert.equal(all.response.samples, 7);
  assert.equal(routine.onTimeRate, null);
  incidents[7].acknowledged = stamp(160);
  const updated = report({ ...snapshot, incidents }).rollingDays[0].all;
  assert.equal(updated.missed, 2);
  assert.equal(updated.overdue, 0);
  assert(!JSON.stringify(data).includes('restricted'));
  assert.throws(() => report({ ...snapshot, incidents: [sample, sample] }));
});
test('UTC month boundaries, empty periods, missing channel and redacted CLI errors', () => {
  const data = report({
    ...snapshot,
    historyFrom: stamp(-100 * 1440),
    incidents: [
      {
        ...sample,
        detected: stamp(-1),
        action: undefined,
        notifications: [{ at: stamp(-1), channel: 'mobile', delivered: false }]
      }
    ]
  });
  assert.equal(data.lastMonth.all.failedNotifications, 1);
  assert.equal(data.lastMonth.all.incidentsMissingDelivery, 1);
  assert.equal(data.priorMonth.all.onTimeRate, null);
  assert(data.rollingDays[2].complete);
  for (const ok of [true, false]) {
    const run = spawnSync(process.execPath, ['infra/hosting/personal-report-cli.mjs'], {
      input: JSON.stringify(ok ? snapshot : { ...snapshot, secret: 'restricted' }),
      encoding: 'utf8'
    });
    assert.equal(run.status, ok ? 0 : 1);
    assert(![run.stdout, run.stderr].join('').includes('restricted'));
  }
});

import { reminder, recurrence } from './personal-incident.mjs';
test('overlapping incidents during absence stay separate and reminders use stable keys', () => {
  const now = start + 150 * 60000;
  const sent = new Set();
  for (const category of ['privacy', 'spend']) {
    const item = { ...sample, id: category, category, notifications: [], action: undefined };
    const key = reminder(item, schedule, now, sent);
    assert.ok(key);
    sent.add(key);
    assert.equal(reminder(item, schedule, now + 1, sent), null);
    assert.equal(reminder({ ...item, acknowledged: stamp(135) }, schedule, now, sent), null);
  }
  assert.equal(sent.size, 2);
});
test('reopening preserves original ownership, linking requires verified recovery', () => {
  const now = start + 150 * 60000;
  const prior = { ...sample, ...recovered, review: { at: stamp(40), evidence: 'review' }, closure };
  const follow = {
    ...sample,
    action: undefined,
    notifications: [],
    detected: stamp(60),
    related: prior.id,
    id: 'two'
  };
  assert.equal(recurrence(prior, prior, 'duplicate', schedule, now).action, 'retain');
  assert.equal(
    recurrence(prior, { ...sample, acknowledged: prior.acknowledged }, 'unresolved', schedule, now)
      .action,
    'reopen'
  );
  assert.throws(() => recurrence(prior, sample, 'unresolved', schedule, now));
  assert.throws(() => recurrence(sample, follow, 'new-after-recovery', schedule, now));
  assert.equal(recurrence(prior, follow, 'new-after-recovery', schedule, now).action, 'link');
  assert.equal(recurrence(prior, follow, 'unknown', schedule, now).action, 'investigate');
});

test('local dashboard is aggregate only, script free and marks partial periods', () => {
  const run = spawnSync(process.execPath, ['infra/hosting/personal-report-cli.mjs', '--html'], {
    input: JSON.stringify({
      ...snapshot,
      incidents: [{ ...sample, id: 'sensitive-id', notesRef: 'private-notes' }]
    }),
    encoding: 'utf8'
  });
  assert.equal(run.status, 0);
  for (const label of [
    "default-src 'none'",
    'All incidents',
    'Critical',
    'Routine',
    'Partial',
    '90 days',
    'Mean containment',
    'Outstanding critical reviews'
  ])
    assert(run.stdout.includes(label));
  assert.doesNotMatch(run.stdout, /sensitive-id|private-notes|restricted|<script|https?:|<form/i);
});
