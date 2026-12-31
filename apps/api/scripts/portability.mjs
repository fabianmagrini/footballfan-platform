import { createHmac, createHash, randomBytes } from 'node:crypto';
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
  const issuer = 'urn:footballfan:account',
    secret = crypto.randomUUID();
  const apiConfig = {
    FF_PROFILE: 'personal',
    FF_IDENTITY_SECRET: secret,
    FF_GOOGLE_CLIENT_ID: 'fixture-client',
    FF_GOOGLE_CLIENT_SECRET: crypto.randomUUID(),
    IDENTITY_DATABASE_URL: process.env.TEST_DATABASE_URL,
    WEB_ORIGIN: 'https://private.example',
    SESSION_DATABASE_URL: url.href,
    EDITOR_DATABASE_URL: url.href,
    COMMUNITY_DATABASE_URL: url.href,
    API_HOST: '127.0.0.1',
    API_PORT: '3001',
    DATABASE_URL: url.href,
    FF_RANKING_MODE: 'external'
  };
  const apiProcess = start('api', 'dist/main.js', apiConfig);
  const maintenance = {
    FF_PROFILE: 'personal',
    FF_MAINTENANCE: 'true',
    FF_LOCAL_API: 'true',
    WEB_HOST: '127.0.0.1',
    WEB_PORT: '14177',
    API_ORIGIN: 'http://127.0.0.1:3001'
  };
  start('web', 'scripts/serve.mjs', maintenance);
  start('api', 'dist/main.js', { ...apiConfig, FF_MAINTENANCE: 'true', API_PORT: '14178' });
  await eventually(async () => {
    for (const port of [14177, 14178]) {
      const origin = 'http://127.0.0.1:' + port;
      for (const path of [
        '/api/v1/ready',
        '/api/v1/identity/callback/google?code=fixture',
        '/assets/test.js'
      ]) {
        const response = await fetch(origin + path, { redirect: 'manual' });
        assert.equal(response.status, 503);
        assert.equal(response.headers.get('cache-control'), 'private, no-store');
        assert(!response.headers.has('location'));
      }
    }
    assert.equal((await fetch('http://127.0.0.1:14178/api/v1/health')).status, 200);
    const page = await fetch('http://127.0.0.1:14177/', { headers: { accept: 'text/html' } });
    assert.equal(page.status, 503);
    assert.match(await page.text(), /undergoing maintenance/);
  });
  console.log('Personal web and API maintenance admission passed');
  await eventually(async () => {
    const ready = await fetch('http://127.0.0.1:3001/api/v1/ready', {
      signal: AbortSignal.timeout(2000)
    });
    assert.equal((await ready.json()).status, 'ready');
  });
  const webConfig = {
    FF_PROFILE: 'personal',
    WEB_HOST: '127.0.0.1',
    WEB_PORT: '14175',
    FF_LOCAL_API: 'true',
    API_ORIGIN: 'http://127.0.0.1:3001'
  };
  const webProcess = start('web', 'scripts/serve.mjs', webConfig);
  const privateGet = (path, cookie = '') =>
    fetch('http://127.0.0.1:14175' + path, {
      redirect: 'manual',
      headers: { cookie, 'x-forwarded-for': '127.0.0.1', authorization: 'Bearer forged' }
    });
  await eventually(async () => assert.equal((await privateGet('/')).status, 303));
  for (const path of [
    '/stories/' + fixtureStory.slug,
    '/sitemap.xml',
    '/following',
    '/editorial'
  ]) {
    const response = await privateGet(path);
    assert.equal(response.headers.get('location'), '/sign-in');
    assert.match(response.headers.get('cache-control'), /no-store/);
  }
  assert.equal((await privateGet('/api/v1/feed')).status, 401);
  const login = await privateGet('/sign-in');
  assert.equal(login.status, 200);
  const html = await login.text();
  assert(!html.includes(fixtureStory.slug));
  const asset = html.match(/\/assets\/[\w.-]+\.css/);
  assert(asset);
  assert.equal((await privateGet(asset[0])).status, 200);
  const identity = db(schema + '_identity');
  const hash = (value) => createHash('sha256').update(value).digest('hex');
  async function member(id) {
    const token = randomBytes(32).toString('base64url');
    const parent =
      '__Secure-ffba.session_token=' +
      encodeURIComponent(token + '.' + createHmac('sha256', secret).update(token).digest('base64'));
    const subject = hash(JSON.stringify([issuer, id]));
    await db`insert into ${identity}."user"(id,name,email,"emailVerified") values(${id},'Member',${id + '@example.org'},true)`;
    await db`insert into ${identity}."session"(id,"expiresAt",token,"updatedAt","userId") values(${id},now()+interval '5 minutes',${token},now(),${id})`;
    await db`insert into actor_links(profile,user_id,issuer,subject) values('personal',${id},${issuer},${id})`;
    await db`insert into profile_members(profile,subject_hash,approved_by) values('personal',${subject},'fixture')`;
    return { parent, subject };
  }
  const { parent, subject } = await member('friend');
  const exchange = (primary = parent) =>
    fetch('http://127.0.0.1:14175/api/v1/auth/reader', {
      method: 'POST',
      headers: {
        cookie: primary,
        origin: 'https://private.example',
        'content-type': 'application/json'
      },
      body: '{}'
    });
  assert.equal((await exchange()).status, 403);
  await db`update profile_members set activated_at=now() where subject_hash=${subject}`;
  const response = await exchange();
  assert.equal(response.status, 201);
  const child = response.headers.get('set-cookie').split(';')[0];
  assert.match(child, /^__Host-ff-reader=[\w-]{43}$/);
  const cookie = child + '; ' + parent;
  assert.equal((await privateGet('/api/v1/feed', child)).status, 401);
  await probe('http://127.0.0.1:14175', (url, options) =>
    fetch(url, { ...options, headers: { ...options.headers, cookie } })
  );
  const admitted = await privateGet('/', cookie);
  assert.equal(admitted.status, 200);
  assert.match(admitted.headers.get('cache-control'), /private, no-store/);
  assert((await admitted.text()).includes(fixtureStory.slug));
  assert.equal((await privateGet('/api/v1/feed', cookie)).status, 200);
  await db`update profile_members set revoked_at=now() where subject_hash=${subject}`;
  assert.equal((await privateGet('/api/v1/feed', cookie)).status, 403);
  assert.equal((await privateGet('/', cookie)).status, 303);
  console.log('Private SSR, assets, feed, admission and revocation passed');
  start('web', 'scripts/serve.mjs', {
    FF_SPEND_HOLD: 'true',
    WEB_HOST: '127.0.0.1',
    WEB_PORT: '14176'
  });
  await eventually(async () => {
    for (const path of ['/', '/api/v1/feed', '/sign-in', asset[0]]) {
      const held = await fetch('http://127.0.0.1:14176' + path);
      assert.equal(held.status, 503);
      assert.equal(held.headers.get('cache-control'), 'no-store');
    }
  });
  assert.equal((await fetch('http://127.0.0.1:3001/api/v1/ready')).status, 200);
  for (const [app, script] of [
    ['api', 'db/dispatch'],
    ['api', 'community/rank-once'],
    ['api', 'community/rank-worker'],
    ['api', 'mail-cli'],
    ['worker', 'ingest']
  ]) {
    const child = start(app, 'dist/' + script + '.js', { FF_SPEND_HOLD: 'true' });
    const [exitCode] = await once(child, 'exit', { signal: AbortSignal.timeout(10000) });
    assert.equal(exitCode, 0);
    children.splice(children.indexOf(child), 1);
  }
  console.log('Emergency hold refused traffic and preserved database readiness');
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
  async function retire(child) {
    const exited = once(child, 'exit', { signal: AbortSignal.timeout(12000) });
    child.kill('SIGTERM');
    assert.deepEqual(await exited, [0, null]);
    children.splice(children.indexOf(child), 1);
  }
  const holdPage = async () => {
    const held = await fetch('http://127.0.0.1:14177/', { headers: { accept: 'text/html' } });
    assert.equal(held.status, 503);
    assert.match(await held.text(), /undergoing maintenance/);
  };
  await holdPage();
  const survivor = await member('survivor');
  await db`update profile_members set activated_at=now() where subject_hash=${survivor.subject}`;
  const signed = await exchange(survivor.parent);
  assert.equal(signed.status, 201);
  const liveCookie = signed.headers.get('set-cookie').split(';')[0] + '; ' + survivor.parent;
  assert.equal((await privateGet('/api/v1/feed', liveCookie)).status, 200);
  await retire(webProcess);
  // Block the reader after admission and verify SIGTERM waits for it before
  // disconnecting pools. Observe the waiting backend independently of HTTP.
  let pending, exited, pid;
  await db.begin(async (tx) => {
    await tx`lock table reader_version in access exclusive mode`;
    pending = fetch('http://127.0.0.1:3001/api/v1/reader/version', {
      signal: AbortSignal.timeout(12000)
    });
    await eventually(async () => {
      const [blocked] =
        await admin`select pid from pg_locks where relation=to_regclass(${schema + '.reader_version'}) and not granted`;
      assert(blocked);
      pid = blocked.pid;
    });
    exited = once(apiProcess, 'exit', { signal: AbortSignal.timeout(12000) });
    apiProcess.kill('SIGTERM');
    await eventually(async () => {
      await assert.rejects(
        fetch('http://127.0.0.1:3001/api/v1/health', {
          headers: { connection: 'close' },
          signal: AbortSignal.timeout(1000)
        }),
        (e) => e.cause?.code === 'ECONNREFUSED'
      );
    });
    assert.equal(apiProcess.exitCode, null);
  });
  assert.equal((await pending).status, 200);
  assert.deepEqual(await exited, [0, null]);
  children.splice(children.indexOf(apiProcess), 1);
  await eventually(async () =>
    assert.equal((await admin`select 1 from pg_stat_activity where pid=${pid}`).length, 0)
  );
  console.log(
    'Personal SIGTERM drained blocked SQL, refused new connections and retired the backend'
  );
  // Rehearse a failed replacement on the same loopback port. A held API
  // passes startup but cannot pass readiness. No traffic goes to the candidate.
  await holdPage();
  const failed = start('api', 'dist/main.js', { ...apiConfig, FF_MAINTENANCE: 'true' });
  await eventually(async () => {
    assert.equal((await fetch('http://127.0.0.1:3001/api/v1/health')).status, 200);
    assert.equal((await fetch('http://127.0.0.1:3001/api/v1/ready')).status, 503);
  });
  await retire(failed);
  await holdPage();
  start('api', 'dist/main.js', apiConfig);
  await eventually(async () =>
    assert.equal((await fetch('http://127.0.0.1:3001/api/v1/ready')).status, 200)
  );
  start('web', 'scripts/serve.mjs', webConfig);
  await eventually(async () => assert.equal((await privateGet('/api/v1/feed')).status, 401));
  assert.equal((await privateGet('/api/v1/feed', cookie)).status, 403);
  assert.equal((await exchange()).status, 403);
  assert.equal(
    (await db`select voters from discussion_rank where story_id=${fixtureStory.id}`)[0]?.voters,
    2
  );
  assert.equal((await privateGet('/api/v1/feed', liveCookie)).status, 200);
  const headers = {
    cookie: liveCookie,
    origin: 'https://private.example',
    'content-type': 'application/json'
  };
  const community = await fetch('http://127.0.0.1:14175/api/v1/auth/community', {
    method: 'POST',
    headers,
    body: '{}'
  });
  assert.equal(community.status, 201);
  const key = crypto.randomUUID();
  const write = await fetch(
    'http://127.0.0.1:14175/api/v1/stories/' + fixtureStory.id + '/comments',
    {
      method: 'POST',
      headers: {
        ...headers,
        cookie: liveCookie + '; ' + community.headers.get('set-cookie').split(';')[0],
        'x-ff-session': (await community.json()).proof,
        'Idempotency-Key': key
      },
      body: JSON.stringify({ body: 'Rollback check' })
    }
  );
  assert.equal(write.status, 201);
  const saved =
    await db`select c.id from comments c join member_receipts r on r.result->>'id'=c.id::text where r.request_id=${key} and r.actor_hash=${survivor.subject} and c.body='Rollback check'`;
  assert.equal(saved.length, 1);
  assert.equal(saved[0].id, (await write.json()).id);
  await holdPage();
  console.log(
    'Personal failed replacement restored prior configuration and preserved revocation and votes'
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
  await admin`drop schema ${admin(schema + '_identity')} cascade`;
  await admin`drop schema ${admin(schema)} cascade`;
  await admin.end();
}
