import { createHash, randomUUID } from 'node:crypto';
import { freemem, totalmem } from 'node:os';
import { setTimeout as pause } from 'node:timers/promises';
import type { Server } from 'node:http';
import postgres from 'postgres';
import request from 'supertest';
import { expect } from 'vitest';
import type { BrowserRequest } from '../src/auth/sessions.js';
import type { Scope } from '../src/auth/scope.js';
import { Community } from '../src/community/community.js';
import { fixtureStory } from '../src/fixture.js';

interface Drill {
  server: Server;
  db: postgres.Sql;
  community: Community;
  scope: Scope;
  members: BrowserRequest[];
  limited: string;
  protectedChecks: () => Promise<void>;
  sustained: boolean;
  baseline: number;
}

export async function sustainedDrill({
  server,
  db,
  community,
  scope,
  members,
  limited,
  protectedChecks,
  sustained,
  baseline
}: Drill) {
  const http = request(server);
  const path = '/api/v1/stories/' + fixtureStory.id;
  const users = await Promise.all(
    members.map(async (login) => {
      const session = await scope.exchange('community', login, {});
      const cookie = login.headers.cookie + '; __Host-ff-community=' + session.id;
      const { actor } = await scope.resolve('community', {
        method: 'GET',
        headers: { cookie, 'x-ff-session': session.proof }
      });
      return {
        actor,
        owner: createHash('sha256').update(actor).digest('hex'),
        headers: { Cookie: cookie, Origin: scope.service.origin, 'x-ff-session': session.proof! }
      };
    })
  );
  expect(new Set(users.map((u) => u.actor)).size).toBe(3);
  const read = (user: (typeof users)[number]) =>
    http
      .get(path + '/vote')
      .set(user.headers)
      .timeout(10000)
      .expect(200, { voted: false });
  // Isolated fault window. Swap only the community guard lookup, after real
  // session resolution. Never count this as an initial request login refusal.
  const holder = postgres(limited, { max: 1 });
  const blocked = postgres(limited, { max: 1, connect_timeout: 3 });
  const restricted = new Community(blocked, false);
  const original = community.requireOpen;
  let refused = 0;
  try {
    await holder`select 1`;
    community.requireOpen = async (actor) => {
      try {
        await restricted.requireOpen(actor);
      } catch (error) {
        if (
          error instanceof postgres.PostgresError &&
          error.code === '53300' &&
          error.severity === 'FATAL'
        )
          refused++;
        throw error;
      }
    };
    const response = await http
      .post(path + '/comments')
      .set(users[0]!.headers)
      .set('Idempotency-Key', randomUUID())
      .send({ body: 'Rejected fixture' })
      .timeout(5000)
      .expect(503);
    expect(response.body).toEqual({
      statusCode: 503,
      message: 'Service temporarily unavailable',
      outcome: 'unknown'
    });
    expect(response.headers['cache-control']).toBe('private, no-store');
    expect(response.headers['retry-after']).toBeUndefined();
    expect(refused).toBe(1);
    const [audit] = await db`select (select count(*)::int from comments) as comments,
      (select count(*)::int from member_receipts) as receipts,
      (select sum(used)::int from account_limits where bucket='post') as charges`;
    expect(audit).toEqual({ comments: baseline, receipts: baseline, charges: baseline });
    await protectedChecks();
    community.requireOpen = original;
    await holder.end();
    const restored = performance.now();
    await Promise.all([blocked`select 1`, read(users[0]!)]);
    const recoveryMs = Math.ceil(performance.now() - restored);
    expect(recoveryMs).toBeLessThanOrEqual(30000);
    process.stdout.write(
      JSON.stringify({
        event: 'personal.drill.guard',
        refused,
        recoveryMs,
        initialLogin: false,
        qualified: false
      }) + '\n'
    );
  } finally {
    community.requireOpen = original;
    await Promise.all([holder.end(), blocked.end()]);
  }

  const waves = sustained ? 18 : 3;
  const period = sustained ? 3600 : 50;
  const records = [];
  const latency: number[] = [];
  let minSpare = Infinity,
    minHostFree = Infinity,
    peakRss = 0;
  async function sample() {
    const [row] = await db`select current_setting('max_connections')::int
      - current_setting('superuser_reserved_connections')::int
      - coalesce(current_setting('reserved_connections',true)::int,0)
      - count(*)::int as spare from pg_stat_activity where backend_type='client backend'`;
    minSpare = Math.min(minSpare, Number(row?.spare));
    minHostFree = Math.min(minHostFree, freemem());
    peakRss = Math.max(peakRss, process.memoryUsage.rss());
    expect(minSpare).toBeGreaterThanOrEqual(2);
  }
  const start = performance.now();
  for (let wave = 0; wave < waves; wave++) {
    await pause(Math.max(0, start + wave * period - performance.now()));
    if (sustained) expect(performance.now() - start - wave * period).toBeLessThan(period);
    const tasks = users.map(async (user, i) => {
      const issued = performance.now();
      if (i !== wave % users.length) {
        await read(user);
        latency.push(Math.ceil(performance.now() - issued));
        return;
      }
      const key = randomUUID();
      const body = 'Wave ' + wave;
      const response = await http
        .post(path + '/comments')
        .set(user.headers)
        .set('Idempotency-Key', key)
        .send({ body })
        .timeout(10000)
        .expect(201);
      latency.push(Math.ceil(performance.now() - issued));
      return { key, body, id: response.body.id as string, user };
    });
    const results = await Promise.allSettled([...tasks, protectedChecks(), sample()]);
    for (const result of results) {
      if (result.status === 'rejected') throw result.reason;
      if (result.value) records.push(result.value);
    }
  }
  const normal = performance.now();
  await Promise.all([...users.map(read), db`select 1`, protectedChecks(), sample()]);
  const recoveryMs = Math.ceil(performance.now() - normal);
  expect(recoveryMs).toBeLessThanOrEqual(30000);
  expect(records).toHaveLength(waves);
  expect(latency).toHaveLength(waves * users.length);
  latency.sort((a, b) => a - b);
  expect(new Set(records.map((r) => r.id)).size).toBe(waves);
  const comments = await db`select id,body,user_id,story_id from comments`;
  const receipts = await db`select request_id,result->>'id' as id,actor_hash from member_receipts`;
  expect(comments).toHaveLength(baseline + waves);
  expect(receipts).toHaveLength(baseline + waves);
  for (const { key, body, id, user } of records) {
    expect(comments).toContainEqual({ id, body, user_id: user.actor, story_id: fixtureStory.id });
    expect(receipts).toContainEqual({ request_id: key, id, actor_hash: user.owner });
  }
  process.stdout.write(
    JSON.stringify({
      event: 'personal.drill.multi',
      users: users.length,
      waves,
      reads: 2 * waves,
      writes: waves,
      windowMs: Math.ceil(normal - start),
      recoveryMs,
      p95Ms: latency[Math.ceil(latency.length * 0.95) - 1],
      minSpare,
      minHostFree,
      hostBytes: totalmem(),
      peakRss,
      qualified: false
    }) + '\n'
  );
}
