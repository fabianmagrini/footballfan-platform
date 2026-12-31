import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { operatingProfile } from '../../packages/contracts/dist/profiles.js';

test('exceptional cleanup leaves half a second in the handler', () => {
  const normal = 3000 + 5000 + 3000 + 2000 + 2 * 500;
  assert.equal(15000 - normal - 500, 500);
});

test('Personal revision overlap adds isolated monitor pools without consuming maintenance reserve', () => {
  const p = operatingProfile('personal');
  const terraform = readFileSync(new URL('../hosting/gcp/private.tf', import.meta.url), 'utf8');
  assert.ok(
    terraform.includes(
      '2 * local.capacity.slots * local.capacity.max * (3 * local.capacity.pool + 2) + 3 * local.capacity.pool + 10'
    )
  );
  const existing = 2 * p.slots * p.max * (3 * p.pool + 2) + 3 * p.pool + 10;
  assert.equal(existing, 48);
  const planned = (revisions, instances) => existing + revisions * instances * 2;
  assert.equal(planned(1, 1), 50);
  assert.equal(planned(2, 1), 52);
  assert.equal(planned(2, 2), 56);
});

// Planning arithmetic only. Exclude provider activity already covered by maintenance.
function margin({ limit, reserved, other, lingering = 0, extraInstances = 0 }) {
  for (const value of [limit, reserved, other, lingering, extraInstances]) {
    if (!Number.isSafeInteger(value) || value < 0) throw new RangeError('Invalid connection input');
  }
  return limit - reserved - other - (52 + lingering + 2 * extraInstances);
}
test('a configured connection limit is not the number of ordinary usable slots', () => {
  const example = { limit: 25, reserved: 3, other: 0 };
  assert.equal(margin(example), -30);
  assert.equal(margin({ ...example, limit: 50 }), -5);
  assert.equal(margin({ ...example, limit: 52 }), -3);
  assert.equal(margin({ ...example, limit: 55 }), 0);
  assert.equal(margin({ ...example, limit: 55, other: 1 }), -1);
  assert.throws(() => margin({ ...example, reserved: -1 }), RangeError);
});
test('one lingering connection per revision and an extra monitor instance use four more slots', () => {
  const stress = { limit: 60, reserved: 3, other: 1, lingering: 2, extraInstances: 1 };
  assert.equal(margin(stress), 0);
  assert.equal(margin({ ...stress, other: 2 }), -1);
});

// Sensitivities only. Preserve both auth pools and the maintenance allowance.
function launchDemand({ instances, appRevisions, monitorRevisions, jobs = false }) {
  const p = operatingProfile('personal');
  const api = 3 * p.pool + 1 + 1;
  return (
    p.slots * instances * appRevisions * api + 2 * monitorRevisions + (jobs ? 3 * p.pool : 0) + 10
  );
}

test('excluding only omitted jobs saves six slots across overlapping revisions', () => {
  const rollout = { instances: 2, appRevisions: 2, monitorRevisions: 2 };
  assert.equal(launchDemand({ ...rollout, jobs: true }), 52);
  assert.equal(launchDemand(rollout), 46);
  assert.equal(launchDemand({ ...rollout, instances: 1 }), 30);
});

test('staggered deployments must cover the larger of the two rollout peaks', () => {
  for (const [instances, steady, appPeak, monitorPeak] of [
    [2, 28, 44, 30],
    [1, 20, 28, 22]
  ]) {
    const demand = (appRevisions, monitorRevisions) =>
      launchDemand({ instances, appRevisions, monitorRevisions });
    assert.equal(demand(1, 1), steady);
    assert.equal(demand(2, 1), appPeak);
    assert.equal(demand(1, 2), monitorPeak);
    assert.ok(Math.max(appPeak, monitorPeak) > 25 - 3);
  }
});

test('one Personal instance per revision preserves independent identities across pool candidates', () => {
  const p = operatingProfile('personal');
  assert.equal(p.slots, 1);
  assert.equal(p.concurrency, 20);
  // Planning only. Jobs remain omitted and maintenance stays at ten.
  const demand = (pools, appRevisions, monitorRevisions) => {
    const [reader, community, editorial] = pools;
    const api = reader + community + editorial + 1 + 1;
    return 10 + api * appRevisions + 2 * monitorRevisions;
  };
  for (const [pools, expected] of [
    [
      [2, 2, 2],
      [20, 28, 22, 30]
    ],
    [
      [2, 1, 1],
      [18, 24, 20, 26]
    ],
    [
      [1, 1, 1],
      [17, 22, 19, 24]
    ]
  ]) {
    const totals = [
      [1, 1],
      [2, 1],
      [1, 2],
      [2, 2]
    ].map(([app, monitor]) => demand(pools, app, monitor));
    assert.deepEqual(totals, expected);
  }
  const ordinary = 25 - 3;
  const staggeredPeak = demand([1, 1, 1], 2, 1);
  assert.equal(ordinary - staggeredPeak, 0);
  assert.ok(staggeredPeak + 1 > ordinary);
  assert.equal(ordinary - demand([1, 1, 1], 1, 2), 3);
});

// Planning cases only. Keep the maintenance allocation separate from server reserves.
function personalHeadroom({
  limit = 25,
  reserved = 3,
  apps = 1,
  monitors = 1,
  lingering = 0,
  other = 0
}) {
  return limit - reserved - 10 - 5 * apps - 2 * monitors - lingering - other;
}

test('selected layout retains ten maintenance slots through staggered recovery', () => {
  assert.equal(personalHeadroom({}), 5);
  assert.equal(personalHeadroom({ apps: 2 }), 0);
  assert.equal(personalHeadroom({ apps: 2, lingering: 1 }), -1);
  const recovery = { lingering: 2, other: 1 };
  assert.equal(personalHeadroom({ ...recovery, apps: 2 }), -3);
  assert.equal(personalHeadroom({ ...recovery, monitors: 2 }), 0);
  assert.equal(personalHeadroom({ ...recovery }), 2);
});

test('a higher illustrative ceiling still requires rollout and surge checks', () => {
  const recovery = { limit: 30, apps: 2, lingering: 2, other: 1 };
  assert.equal(personalHeadroom(recovery), 2);
  assert.equal(personalHeadroom({ ...recovery, monitors: 2 }), 0);
  assert.equal(personalHeadroom({ ...recovery, apps: 3 }), -3);
  assert.equal(personalHeadroom({ ...recovery, reserved: 5 }), 0);
});

// Synthetic decision cases only. Memory usage and limit must use the same units.
function microScreen(
  { usage, limit, reserved, apps = 2, monitors = 1, oom = false, rejected = false },
  layout = 'reduced'
) {
  if (oom || rejected) return 'stop';
  if (
    ![usage, limit, reserved, apps, monitors].every((n) => Number.isSafeInteger(n) && n >= 0) ||
    !limit ||
    !apps ||
    !monitors
  )
    return 'incomplete';
  assert.ok(['reduced', 'lean'].includes(layout));
  const spare =
    layout === 'lean'
      ? 36 -
        reserved -
        3 -
        launchDemand({ instances: 1, appRevisions: apps, monitorRevisions: monitors })
      : personalHeadroom({ limit: 30, reserved, apps, monitors, lingering: 2, other: 1 });
  if (spare < 0 || usage / limit >= 0.9) return 'stop';
  if (spare < 2 || usage / limit >= 0.8) return 'review';
  return 'continue testing';
}

test('30-slot candidate requires independent memory evidence and spare connections', () => {
  const sample = { usage: 799, limit: 1000, reserved: 3 };
  assert.equal(microScreen(sample), 'continue testing');
  for (const usage of [800, 899]) assert.equal(microScreen({ ...sample, usage }), 'review');
  assert.equal(microScreen({ ...sample, usage: 900 }), 'stop');
  for (const reserved of [4, 5]) assert.equal(microScreen({ ...sample, reserved }), 'review');
  for (const patch of [{ reserved: 6 }, { apps: 3 }, { oom: true }, { rejected: true }]) {
    assert.equal(microScreen({ ...sample, ...patch }), 'stop');
  }
});
test('unknown capacity cannot qualify Micro', () => {
  for (const patch of [{ usage: undefined }, { limit: 0 }, { reserved: null }, { usage: -1 }]) {
    assert.equal(microScreen({ usage: 700, limit: 1000, reserved: 3, ...patch }), 'incomplete');
  }
});

test('surge planning preserves two spare slots on top of recovery and maintenance', () => {
  for (const [apps, monitors, minimum] of [
    [2, 1, 30],
    [3, 1, 35],
    [2, 2, 32],
    [3, 2, 37],
    [4, 1, 40]
  ]) {
    const recovery = { apps, monitors, reserved: 3, lingering: 2, other: 1 };
    assert.equal(personalHeadroom({ ...recovery, limit: minimum }), 2);
    assert.equal(personalHeadroom({ ...recovery, limit: minimum - 1 }), 1);
  }
});

test('30-slot screen distinguishes an extra monitor from an extra application instance', () => {
  const sample = { usage: 700, limit: 1000, reserved: 3 };
  assert.equal(microScreen({ ...sample, apps: 1, monitors: 2 }), 'continue testing');
  assert.equal(microScreen({ ...sample, apps: 2, monitors: 2 }), 'review');
  assert.equal(microScreen({ ...sample, apps: 3, monitors: 1 }), 'stop');
  assert.equal(microScreen({ ...sample, monitors: 0 }), 'incomplete');
});

// Five application and two monitor logins. Model ceilings, not actual PostgreSQL logins.
test('fixed role limits cannot cover both staggered peaks within twelve slots', () => {
  const appRollout = [2, 2, 2, 2, 2, 1, 1];
  const monitorRollout = [1, 1, 1, 1, 1, 2, 2];
  const total = (counts) => counts.reduce((sum, n) => sum + n, 0);
  const minimumFixed = appRollout.map((n, i) => Math.max(n, monitorRollout[i]));
  assert.equal(total(appRollout), 12);
  assert.equal(total(monitorRollout), 9);
  assert.equal(total(minimumFixed), 14);
  assert.equal(total(minimumFixed) - (30 - 3 - 10 - 3 - 2), 2);
});

test('one shared budget must defer excess demand before opening database connections', () => {
  const budget = 30 - 3 - 10 - 3 - 2;
  for (const [apps, monitors, deferred] of [
    [1, 1, 0],
    [2, 1, 0],
    [1, 2, 0],
    [2, 2, 2],
    [3, 1, 5],
    [3, 2, 7]
  ]) {
    const demand = 5 * apps + 2 * monitors;
    assert.equal(Math.max(0, demand - budget), deferred);
    assert.ok(30 - 3 - 10 - 3 - (demand - deferred) >= 2);
  }
  assert.equal(2 * budget, 24); // Two independent full-size poolers would violate the fleet cap.
});

// Model open backends per login, including idle connections retained across rollouts.
function poolTransition(open, requested, cap = 12) {
  const total = (counts) => counts.reduce((sum, n) => sum + n, 0);
  const newBackends = requested.map((n, i) => Math.max(0, n - open[i]));
  return Math.max(0, total(open) + total(newBackends) - cap);
}

test('a shared PgBouncer ceiling can queue role changes even below twelve active requests', () => {
  const app = [2, 2, 2, 2, 2, 1, 1];
  const monitor = [1, 1, 1, 1, 1, 2, 2];
  const drained = [1, 1, 1, 1, 1, 1, 1];
  assert.equal(poolTransition(app, app), 0);
  assert.equal(poolTransition(app, monitor), 2);
  assert.equal(poolTransition(monitor, app), 2);
  assert.equal(poolTransition(drained, monitor), 0);
  assert.equal(poolTransition(drained, app), 0);
});

test('independent database aliases and processes multiply a twelve-slot backend ceiling', () => {
  const ceiling = (processes, aliases) => processes * aliases * 12;
  assert.equal(ceiling(1, 1), 12);
  assert.equal(ceiling(1, 2), 24);
  assert.equal(ceiling(2, 1), 24);
  assert.equal(ceiling(2, 2), 48);
});

test('direct replacement must count draining owners and separately budget extra jobs', () => {
  const spare = (apps, monitors, jobs = 0) =>
    personalHeadroom({ limit: 30, reserved: 3, apps, monitors, lingering: 2, other: 1 }) - jobs;
  assert.equal(spare(1, 1, 5), 2);
  assert.equal(spare(1, 1, 6), 1);
  assert.equal(spare(2, 1), 2);
  assert.equal(spare(2, 1, 1), 1);
  assert.equal(spare(2, 2), 0);
  assert.equal(spare(3, 1), -3);
  // A monitor replacement only fits the fixed allocation after the prior owner drains.
  assert.equal(spare(2, 0), 4);
  assert.equal(spare(2, 1), 2);
});

test('Personal pools exceed the proposed direct budget even with jobs paused during rollout', () => {
  const { pool, max } = operatingProfile('personal');
  const budget = 30 - 3 - 10 - 3 - 2;
  const app = 3 * pool + 2;
  const monitor = 2;
  assert.equal(app, 8);
  assert.equal(budget - app - monitor, 2);
  assert.equal(budget - app - monitor - 3 * pool, -4);
  assert.equal(max, 2);
  assert.equal(budget - max * app - monitor, -6);
  assert.equal(budget - (max + 1) * app - monitor, -14);
  // Two app owners and one monitor allow only one session per core pool.
  assert.equal(Math.floor(((budget - monitor) / 2 - 2) / 3), 1);
});

test('default tier ceilings against the unchanged rollout and recovery scenarios', () => {
  const recovery = { reserved: 3, lingering: 2, other: 1, extraInstances: 1 };
  const p = operatingProfile('personal');
  const app = 3 * p.pool + 2;
  for (const [limit, spare] of [
    [25, -35],
    [50, -10],
    [100, 40]
  ]) {
    assert.equal(margin({ limit, ...recovery }), spare);
    assert.equal(margin({ limit, ...recovery }) - app, spare - 8);
  }
  assert.equal(margin({ limit: 62, ...recovery }), 2);
  assert.equal(margin({ limit: 70, ...recovery }) - app, 2);
});

test('Personal maintenance only saves connections after the old API drains', () => {
  const p = operatingProfile('personal');
  const api = 3 * p.pool + 2;
  // One two-session monitor stays online. No scheduled jobs or ranking worker.
  const required = (apps, monitors = 1) =>
    launchDemand({ instances: 1, appRevisions: apps, monitorRevisions: monitors }) + 3 + 2 + 1 + 2; // server reserves, lingering sessions, other client, spare
  assert.equal(api, 8);
  assert.equal(required(1), 28);
  assert.equal(required(0), 20);
  assert.equal(required(1, 2), 30);
  assert.equal(required(2), 36);
  assert.equal(required(2, 2), 38);
  assert.equal(required(3), 44);
  assert.equal(25 - required(1), -3);
  assert.equal(30 - required(2), -6);
});

test('36-slot lean screen retains full pools and distinguishes lost margin from overload', () => {
  const sample = { usage: 799, limit: 1000, reserved: 3 };
  const screen = (patch) => microScreen({ ...sample, ...patch }, 'lean');
  assert.equal(screen({ apps: 1 }), 'continue testing');
  assert.equal(screen({ apps: 2 }), 'continue testing');
  assert.equal(screen({ monitors: 2 }), 'review');
  assert.equal(screen({ apps: 3 }), 'stop');
  assert.equal(screen({ reserved: 4 }), 'review');
  assert.equal(screen({ reserved: 6 }), 'stop');
  assert.equal(screen({ usage: 800 }), 'review');
  assert.equal(screen({ usage: 899 }), 'review');
  assert.equal(screen({ usage: 900 }), 'stop');
  assert.equal(screen({ usage: undefined }), 'incomplete');
  assert.equal(screen({ reserved: undefined }), 'incomplete');
  assert.equal(screen({ limit: 0 }), 'incomplete');
  assert.equal(screen({ oom: true }), 'stop');
  assert.equal(screen({ rejected: true }), 'stop');
});

// Idealized per-login ceilings. Actual simultaneous PostgreSQL logins can both fail.
function leanLoginDemand(apps, monitors) {
  const { pool } = operatingProfile('personal');
  return [pool * apps, pool * apps, pool * apps, apps, apps, monitors, monitors];
}

test('seven login ceilings fit the lean budget but cannot admit a third API or second monitor', () => {
  const caps = leanLoginDemand(2, 1);
  assert.deepEqual(caps, [4, 4, 4, 2, 2, 1, 1]);
  assert.equal(
    caps.reduce((sum, n) => sum + n, 0),
    36 - 3 - 10 - 3 - 2
  );
  for (const [apps, monitors, excess] of [
    [1, 1, 0],
    [2, 1, 0],
    [2, 2, 2],
    [3, 1, 8]
  ]) {
    const demand = leanLoginDemand(apps, monitors);
    assert.equal(
      demand.reduce((sum, n, i) => sum + Math.max(0, n - caps[i]), 0),
      excess
    );
  }
});

test('a lingering session can exhaust a login even with enough total recovery space', () => {
  const caps = leanLoginDemand(2, 1);
  const demand = leanLoginDemand(2, 1);
  demand[0] += 1;
  // Count the lingering reader within the three recovery sessions, not twice.
  assert.equal(36 - 3 - 10 - 2 - demand.reduce((sum, n) => sum + n, 0), 2);
  assert.ok(demand[0] > caps[0]);
});

test('independent preflight reads can both see the final login slot', () => {
  const limit = leanLoginDemand(2, 1)[0];
  const open = limit - 1;
  const attempts = [open, open].filter((seen) => seen < limit).length;
  assert.equal(open + attempts - limit, 1);
  assert.equal(
    microScreen({ usage: 500, limit: 1000, reserved: 3, rejected: true }, 'lean'),
    'stop'
  );
});

// Qualification only. The drill designation must precede the load, never infer it from a 503.
function reviewRefusal(evidence) {
  const {
    profile,
    phase,
    role,
    stage,
    code,
    status,
    attempts,
    monitorHealthy,
    maintenanceAvailable,
    recovered,
    memory
  } = evidence;
  if (
    profile !== 'personal' ||
    phase !== 'exceptional-drill' ||
    role !== 'api' ||
    stage !== 'initial-login' ||
    code !== '53300' ||
    status !== 503 ||
    attempts !== 1 ||
    monitorHealthy !== true ||
    maintenanceAvailable !== true ||
    recovered !== true ||
    !memory?.apps ||
    !memory.monitors
  )
    return 'stop';
  // Only admitted work counts here. Normal qualification still stops on any rejection.
  return microScreen(memory, 'lean') === 'continue testing' ? 'review' : 'stop';
}

const controlledRefusal = {
  profile: 'personal',
  phase: 'exceptional-drill',
  role: 'api',
  stage: 'initial-login',
  code: '53300',
  status: 503,
  attempts: 1,
  monitorHealthy: true,
  maintenanceAvailable: true,
  recovered: true,
  memory: { usage: 700, limit: 1000, reserved: 3, apps: 2, monitors: 1 }
};
test('only a controlled Personal overload refusal can proceed to review', () => {
  const sample = controlledRefusal;
  assert.equal(reviewRefusal(sample), 'review');
  for (const patch of [
    { phase: 'normal' },
    { phase: 'rollout' },
    { phase: 'recovery' },
    { profile: 'beta' },
    { profile: 'production' },
    { role: 'monitor' },
    { role: 'maintenance' },
    { stage: 'after-write' },
    { stage: undefined },
    { code: '53200' },
    { code: '08006' },
    { code: '28P01' },
    { status: 500 },
    { attempts: 2 },
    { monitorHealthy: false },
    { maintenanceAvailable: false },
    { recovered: undefined },
    { memory: undefined },
    { memory: { ...sample.memory, monitors: undefined } },
    { memory: { ...sample.memory, usage: 900 } },
    { memory: { ...sample.memory, apps: 3 } },
    { memory: { ...sample.memory, reserved: undefined } }
  ])
    assert.equal(reviewRefusal({ ...sample, ...patch }), 'stop', JSON.stringify(patch));
});

// One predeclared Personal drill. Totals count original workload requests only.
function reviewDrill(report) {
  const { issued, succeeded, refusals, recoveryMs } = report;
  if (
    report.profile !== 'personal' ||
    report.phase !== 'exceptional-drill' ||
    ![issued, succeeded, recoveryMs].every((n) => Number.isSafeInteger(n) && n >= 0) ||
    issued === 0 ||
    !Array.isArray(refusals) ||
    issued - succeeded !== refusals.length ||
    refusals.length > Math.floor(issued / 20) ||
    recoveryMs > 30000 ||
    !report.memory?.apps ||
    !report.memory.monitors ||
    microScreen(report.memory, 'lean') !== 'continue testing' ||
    report.recoveryVerified !== true ||
    report.monitorHealthy !== true ||
    report.maintenanceAvailable !== true ||
    report.duplicateWrites !== 0 ||
    report.dataLoss !== 0 ||
    report.retries !== 0 ||
    report.outsideRefusals !== 0
  )
    return 'stop';
  for (const refusal of refusals) {
    if (!refusal || reviewRefusal(refusal) !== 'review') return 'stop';
  }
  return 'review';
}

const boundaryDrill = {
  profile: 'personal',
  phase: 'exceptional-drill',
  issued: 20,
  succeeded: 19,
  refusals: [controlledRefusal],
  memory: controlledRefusal.memory,
  recoveryMs: 30000,
  recoveryVerified: true,
  monitorHealthy: true,
  maintenanceAvailable: true,
  duplicateWrites: 0,
  dataLoss: 0,
  retries: 0,
  outsideRefusals: 0
};

test('Personal drill accepts exactly 5% and 30 seconds for review without rounding up', () => {
  assert.equal(reviewDrill(boundaryDrill), 'review');
  assert.equal(reviewDrill({ ...boundaryDrill, issued: 19, succeeded: 18 }), 'stop');
  assert.equal(reviewDrill({ ...boundaryDrill, recoveryMs: 30001 }), 'stop');
  assert.equal(
    reviewDrill({ ...boundaryDrill, succeeded: 20, refusals: [], recoveryMs: 0 }),
    'review'
  );
});

test('drill totals cannot hide an unsafe refusal, failed write or incomplete recovery', () => {
  for (const patch of [
    { issued: 0, succeeded: 0, refusals: [] },
    { issued: 20.5 },
    { succeeded: 20, refusals: [], memory: { ...controlledRefusal.memory, oom: true } },
    { succeeded: 18 },
    { recoveryMs: -1 },
    { recoveryMs: NaN },
    { recoveryVerified: false },
    { phase: 'normal' },
    { profile: 'production' },
    { outsideRefusals: 1 },
    { duplicateWrites: 1 },
    { dataLoss: 1 },
    { retries: 1 },
    { monitorHealthy: false },
    { maintenanceAvailable: false },
    { refusals: [{ ...controlledRefusal, stage: 'after-write' }] },
    { refusals: [{ ...controlledRefusal, attempts: 2 }] }
  ])
    assert.equal(reviewDrill({ ...boundaryDrill, ...patch }), 'stop');
  for (const field of Object.keys(boundaryDrill))
    assert.equal(reviewDrill({ ...boundaryDrill, [field]: undefined }), 'stop', field);
});
