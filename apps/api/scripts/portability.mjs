// Local-only slot exercise. No Terraform, DNS changes or cloud credentials.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';
import postgres from 'postgres';
import { probe } from '../../../infra/hosting/probe.mjs';
import { host, switchTraffic } from '../../../infra/hosting/traffic.mjs';
import { verifyDestination } from '../../../infra/hosting/gcp/traffic.mjs';
import { migrate } from '../dist/db/migrate.js';
import { seed } from '../dist/db/seed.js';
import { fixtureStory } from '../dist/fixture.js';

const url = new URL(process.env.TEST_DATABASE_URL);
assert(
  ['127.0.0.1', 'localhost'].includes(url.hostname) && !url.search && !url.hash,
  'Disposable loopback database required'
);
const schema = 'portable_' + crypto.randomUUID().replaceAll('-', '');
const admin = postgres(url.href, { onnotice: () => {} });
url.searchParams.set('search_path', schema);
const db = postgres(url.href);
const children = [];
function start(app, script, env) {
  const child = spawn(process.execPath, [script], {
    cwd: new URL('../../' + app + '/', import.meta.url),
    env: { PATH: process.env.PATH, NODE_ENV: 'test', ...env },
    stdio: ['ignore', 'ignore', 'inherit']
  });
  children.push(child);
  return child;
}
let active = 'blue',
  fault = false;
const ports = { blue: 14173, green: 14174 };
const request = (input, options) => {
  const u = new URL(input);
  const shared = u.hostname === host;
  if (shared && fault && active === 'green' && u.pathname === '/api/v1/feed')
    return new Response(null, { status: 503 });
  const slot = shared ? active : u.hostname.split('.')[0];
  return fetch('http://127.0.0.1:' + ports[slot] + u.pathname, options);
};
const changes = [];
const adapter = {
  probe: (origin) => probe(origin, request),
  apply: (from, to) => {
    assert.equal(active, from);
    active = to;
    changes.push(to);
  },
  settle: (slot) => verifyDestination(slot, request)
};
async function eventually(check) {
  for (let i = 0; i < 80; i++) {
    assert(
      children.every((child) => child.exitCode === null && child.signalCode === null),
      'Child exited early'
    );
    try {
      await check();
      return;
    } catch (e) {
      if (i === 79) throw e;
    }
    await delay(200);
  }
}
await admin`create schema ${admin(schema)}`;
try {
  await migrate(db);
  await seed(db);
  start('api', 'dist/main.js', {
    API_HOST: '127.0.0.1',
    API_PORT: '3001',
    DATABASE_URL: url.href,
    FF_RANKING_MODE: 'external'
  });
  await eventually(async () => {
    const ready = await fetch('http://127.0.0.1:3001/api/v1/ready', {
      signal: AbortSignal.timeout(2000)
    });
    assert.equal((await ready.json()).status, 'ready');
  });
  for (const [slot, port] of Object.entries(ports)) {
    start('web', 'scripts/serve.mjs', {
      FF_STAGING_SLOT: slot,
      WEB_HOST: '127.0.0.1',
      WEB_PORT: String(port),
      FF_LOCAL_API: 'true',
      API_ORIGIN: 'http://127.0.0.1:3001'
    });
  }
  for (const slot of Object.keys(ports)) {
    await eventually(() => probe('https://' + slot + '.' + host, request));
  }
  await db`insert into votes(story_id,user_id) values(${fixtureStory.id},'synthetic')`;
  const scheduled = start('api', 'dist/community/rank-once.js', {
    DATABASE_URL: url.href,
    FF_PROFILE: 'personal'
  });
  const [code] = await once(scheduled, 'exit', { signal: AbortSignal.timeout(15000) });
  assert.equal(code, 0);
  // Only long-lived services must stay up for the subsequent switch rehearsal.
  children.splice(children.indexOf(scheduled), 1);
  assert.equal((await db`select voters from discussion_rank`)[0]?.voters, 1);
  await db`insert into votes(story_id,user_id) values(${fixtureStory.id},'second')`;
  start('api', 'dist/community/rank-worker.js', { COMMUNITY_DATABASE_URL: url.href });
  await eventually(async () =>
    assert.equal((await db`select voters from discussion_rank`)[0]?.voters, 2)
  );
  await switchTraffic('blue', 'green', adapter);
  await switchTraffic('green', 'blue', adapter);
  fault = true;
  await assert.rejects(switchTraffic('blue', 'green', adapter), /Traffic rolled back/);
  assert.deepEqual(changes, ['green', 'blue', 'green', 'blue']);
  console.log(
    'Local paired web previews, API, external ranking and simulated failed-edge rollback passed'
  );
} finally {
  await Promise.all(
    children.map(async (c) => {
      if (c.exitCode !== null || c.signalCode !== null) return;
      const done = once(c, 'exit');
      c.kill('SIGTERM');
      const timeout = setTimeout(() => c.kill('SIGKILL'), 5000);
      try {
        await done;
      } finally {
        clearTimeout(timeout);
      }
    })
  );
  await db.end();
  await admin`drop schema ${admin(schema)} cascade`;
  await admin.end();
}
