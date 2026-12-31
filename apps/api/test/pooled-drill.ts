import { sustainedDrill } from './sustained-drill.js';
import { createHash, randomUUID } from 'node:crypto';
import type { Server } from 'node:http';
import { Test } from '@nestjs/testing';
import { ThrottlerModule } from '@nestjs/throttler';
import { operatingProfile } from '@footballfan/contracts/profiles';
import postgres from 'postgres';
import request from 'supertest';
import { expect } from 'vitest';
import { Sessions, type BrowserRequest } from '../src/auth/sessions.js';
import type { Scope } from '../src/auth/scope.js';
import { Community } from '../src/community/community.js';
import { CommunityController } from '../src/community/controller.js';
import { CapacityFilter } from '../src/db/capacity.js';
import { trackRequest } from '../src/db/request-stage.js';
import { seed } from '../src/db/seed.js';
import { fixtureStory } from '../src/fixture.js';

// Separate window from the one-login drill. Authentication and quota checks can
// already have run before a pool failure, so every failed request stops this run.
export async function pooledDrill(
  url: string,
  schema: string,
  db: postgres.Sql,
  scope: Scope,
  members: BrowserRequest[],
  protectedChecks: () => Promise<void>,
  limited: string,
  sustained: boolean
) {
  const profile = operatingProfile('personal');
  const plan = Array.from({ length: profile.concurrency }, (_, i) =>
    i % 4 === 0 ? { key: randomUUID(), body: 'Fixture comment ' + i } : null
  );
  const writes = plan.filter((item) => item !== null);
  await seed(db);
  const login = members[0]!;
  const session = await scope.exchange('community', login, {});
  const headers = {
    Cookie: login.headers.cookie + '; __Host-ff-community=' + session.id,
    Origin: scope.service.origin,
    'x-ff-session': session.proof!
  };
  const { actor } = await scope.resolve('community', {
    method: 'GET',
    headers: { cookie: headers.Cookie, 'x-ff-session': session.proof }
  });
  const owner = createHash('sha256').update(actor).digest('hex');
  const pool = postgres(url, { max: profile.pool, connection: { search_path: schema } });
  const community = new Community(pool, false);
  const module = await Test.createTestingModule({
    imports: [ThrottlerModule.forRoot([{ ttl: 60000, limit: 60 }])],
    controllers: [CommunityController],
    providers: [
      { provide: Community, useValue: community },
      { provide: Sessions, useValue: { scope } }
    ]
  }).compile();
  const app = module.createNestApplication();
  app.use(trackRequest);
  app.useGlobalFilters(new CapacityFilter(app.getHttpAdapter()));
  try {
    await app.init();
    const http = request(app.getHttpServer() as Server);
    const path = '/api/v1/stories/' + fixtureStory.id;
    const read = () =>
      http
        .get(path + '/vote')
        .set(headers)
        .timeout(10000)
        .expect(200, { voted: false });
    await read();
    await protectedChecks();
    // Hold every community slot until the real guard reaches its first community
    // query on every request. Authentication still uses its own live pools.
    const held: postgres.ReservedSql[] = [];
    let arrivals = 0;
    const open = community.requireOpen.bind(community);
    community.requireOpen = async (actor) => {
      arrivals++;
      return open(actor);
    };
    const start = performance.now();
    let normal: number;
    let results;
    try {
      for (let i = 0; i < profile.pool; i++) held.push(await pool.reserve());
      const pending = Promise.allSettled(
        plan.map(async (item) => {
          if (!item) {
            await read();
            return null;
          }
          const response = await http
            .post(path + '/comments')
            .set(headers)
            .set('Idempotency-Key', item.key)
            .send({ body: item.body })
            .timeout(10000)
            .expect(201);
          return { key: item.key, id: response.body.id as string, body: item.body };
        })
      );
      try {
        await expect.poll(() => arrivals, { timeout: 5000, interval: 10 }).toBe(plan.length);
        await protectedChecks();
      } finally {
        // Count backlog drain against the recovery limit.
        normal = performance.now();
        for (const slot of held.splice(0)) slot.release();
        results = await pending;
      }
    } finally {
      for (const slot of held) slot.release();
      community.requireOpen = open;
    }
    expect(arrivals).toBe(plan.length);
    const drainMs = Math.ceil(performance.now() - normal);
    const elapsed = () => Math.ceil(performance.now() - normal);
    const [readyMs, readMs] = await Promise.all([
      pool`select 1 as ready`.then((rows) => {
        expect(rows[0]?.ready).toBe(1);
        return elapsed();
      }),
      read().then(elapsed),
      protectedChecks()
    ]);
    const recoveryMs = Math.max(readyMs, readMs);
    expect(recoveryMs).toBeLessThanOrEqual(30000);
    const committed = results
      .map((result) => {
        if (result.status === 'rejected') throw result.reason;
        return result.value;
      })
      .filter((item) => item !== null);
    expect(committed).toHaveLength(writes.length);
    // Independent application connection, including orphan and duplicate checks.
    const comments = await db`select id,body,user_id,story_id from comments`;
    const [quota] =
      await db`select sum(used)::int as charged from account_limits where actor=${actor} and bucket='post'`;
    expect(quota?.charged).toBe(writes.length);
    const receipts =
      await db`select request_id as key,result->>'id' as id,actor_hash from member_receipts`;
    expect(comments).toHaveLength(writes.length);
    expect(receipts).toHaveLength(writes.length);
    expect(new Set(committed.map((row) => row.id)).size).toBe(writes.length);
    for (const { key, id, body } of committed) {
      expect(comments).toContainEqual({ id, body, user_id: actor, story_id: fixtureStory.id });
      expect(receipts).toContainEqual({ key, id, actor_hash: owner });
    }
    process.stdout.write(
      JSON.stringify({
        event: 'personal.drill.pooled',
        pool: profile.pool,
        issued: plan.length,
        arrivals,
        reads: plan.length - writes.length,
        writes: committed.length,
        receipts: receipts.length,
        charges: quota?.charged,
        drainMs,
        windowMs: Math.ceil(normal - start),
        readyMs,
        readMs,
        recoveryMs,
        qualified: false
      }) + '\n'
    );
    await sustainedDrill({
      server: app.getHttpServer() as Server,
      db,
      community,
      scope,
      members,
      limited,
      protectedChecks,
      sustained,
      baseline: writes.length
    });
  } finally {
    await app.close();
  }
}
