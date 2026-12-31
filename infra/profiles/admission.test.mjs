import assert from 'node:assert/strict';
import test from 'node:test';
import { operatingProfile } from '../../packages/contracts/dist/profiles.js';

// Model one serialized document transition. No clients, clocks or cloud calls.
// Generation numbers are unique and increasing. Never recycle a retired grant.
const weights = new Map([
  ['app', 5],
  ['monitor', 2],
  ['job', 2]
]);
function claim(state, generation, kind) {
  if (!Number.isSafeInteger(generation) || !weights.has(kind)) return false;
  if (state.active.has(generation)) return state.active.get(generation) === kind;
  if (generation <= state.latest) return false;
  const owners = [...state.active.values()];
  if (kind === 'monitor' && owners.includes(kind)) return false;
  if (kind === 'app' && owners.filter((x) => x === kind).length >= 2) return false;
  const used = owners.reduce((n, owner) => n + weights.get(owner), 0);
  const monitorReserve = kind !== 'monitor' && !owners.includes('monitor') ? 2 : 0;
  if (used + weights.get(kind) + monitorReserve > 12) return false;
  state.active.set(generation, kind);
  state.latest = generation;
  return true;
}
function release(state, generation, { closed, fenced }) {
  return closed === true && fenced === true && state.active.delete(generation);
}
const empty = () => ({ active: new Map(), latest: 0 });

test('either order of competing job and rollout claims preserves capacity', () => {
  for (const [first, second] of [
    ['job', 'app'],
    ['app', 'job']
  ]) {
    const state = empty();
    assert.ok(claim(state, 1, 'monitor'));
    assert.ok(claim(state, 2, 'app'));
    assert.ok(claim(state, 3, first));
    assert.ok(claim(state, 3, first));
    assert.equal(state.active.size, 3);
    assert.equal(claim(state, 4, second), false);
  }
});

test('unknown drain or reconnect authority blocks reuse even after a timeout', () => {
  const state = empty();
  assert.ok(claim(state, 1, 'monitor'));
  for (const evidence of [{}, { closed: true }, { fenced: true }]) {
    assert.equal(release(state, 1, evidence), false);
    assert.equal(claim(state, 2, 'monitor'), false);
  }
  const proof = { closed: true, fenced: true };
  assert.ok(release(state, 1, proof));
  assert.ok(claim(state, 2, 'monitor'));
  assert.equal(release(state, 1, proof), false);
  assert.equal(claim(state, 1, 'monitor'), false);
  assert.equal(state.active.get(2), 'monitor');
});

test('a lease timeout alone can overbook an apparently healthy replacement', () => {
  const full = 2 * weights.get('app') + weights.get('monitor');
  assert.equal(full, 12);
  assert.equal(full + weights.get('app'), 17);
});

test('daily Firestore sensitivity includes three schedules and per-minute monitoring', () => {
  const { poll, delivery, rank } = operatingProfile('personal');
  const jobs = [poll, delivery, rank].reduce((n, interval) => n + 1440 / interval, 0);
  assert.equal(jobs, 192);
  const writes = 2 * (1440 + jobs + 100);
  assert.equal(writes, 3464);
  assert.ok(writes < 20000 && writes < 50000);
  assert.ok(writes + (2 * 86400) / 10 > 20000);
});

test('jobs cannot consume the monitor reservation during replacement', () => {
  const state = empty();
  assert.ok(claim(state, 1, 'app'));
  assert.ok(claim(state, 2, 'app'));
  assert.equal(claim(state, 3, 'job'), false);
  assert.ok(claim(state, 4, 'monitor'));
});

// Model a frozen admission ledger. Evidence must cover every login and app owner.
// The model assumes independent evidence, it cannot revoke database credentials.
const appLogins = ['runtime', 'identity', 'session', 'community', 'editor'];
function recoverApps(state, snapshot, evidence) {
  const apps = [...state.active].filter(([, kind]) => kind === 'app').map(([id]) => id);
  if (!apps.length || snapshot.length !== apps.length || !apps.every((id) => snapshot.includes(id)))
    return false;
  if (
    !appLogins.every((login) => evidence[login]?.fenced === true && evidence[login]?.sessions === 0)
  )
    return false;
  for (const id of apps) state.active.delete(id);
  return true;
}

test('shared credentials require complete group evidence before releasing any owner', () => {
  const state = empty();
  assert.ok(claim(state, 1, 'app'));
  assert.ok(claim(state, 2, 'app'));
  assert.ok(claim(state, 3, 'monitor'));
  const proof = Object.fromEntries(
    appLogins.map((login) => [login, { fenced: true, sessions: 0 }])
  );
  assert.equal(recoverApps(state, [1], proof), false);
  for (const login of appLogins) {
    for (const partial of [
      undefined,
      { fenced: false, sessions: 0 },
      { fenced: true, sessions: 1 }
    ]) {
      assert.equal(recoverApps(state, [1, 2], { ...proof, [login]: partial }), false);
      assert.equal(state.active.size, 3);
    }
  }
  assert.ok(recoverApps(state, [1, 2], proof));
  assert.deepEqual([...state.active], [[3, 'monitor']]);
  assert.ok(claim(state, 4, 'app'));
  assert.equal(recoverApps(state, [1, 2], proof), false);
  assert.equal(state.active.get(4), 'app');
});
