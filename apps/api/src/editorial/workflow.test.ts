import { briefProposal } from '@footballfan/contracts';
import { AppController } from '../app.controller.js';
import { Proposals } from './proposals.js';
import { extractive } from '@footballfan/domain';
import { Test } from '@nestjs/testing';
import { AppModule } from '../app.module.js';
import { StoryRepository } from '../story.repository.js';
import { generateKeyPair, exportSPKI, SignJWT } from 'jose';
import { vi } from 'vitest';
import request from 'supertest';
import type { Server } from 'node:http';
import { expect, it } from 'vitest';
import postgres from 'postgres';
import { migrate } from '../db/migrate.js';
import { seed } from '../db/seed.js';
import { PostgresStories } from '../db/repository.js';
import { PublicStories } from '../public-stories.js';
import { fixtureStory } from '../fixture.js';
import { Workflow } from './workflow.js';
const url = process.env.TEST_DATABASE_URL;
export async function isolated(run: (db: postgres.Sql) => Promise<void>) {
  const schema = 'edit_' + crypto.randomUUID().replaceAll('-', '');
  const admin = postgres(url!, { onnotice: () => {} });
  const db = postgres(url!, { connection: { search_path: schema } });
  await admin`create schema ${admin(schema)}`;
  try {
    await migrate(db);
    await seed(db, true);
    await run(db);
  } finally {
    await db.end();
    await admin`drop schema ${admin(schema)} cascade`;
    await admin.end();
  }
}
const id = fixtureStory.id;
const approve = { action: 'approve', expectedRevision: 1, reason: 'Checked announcement' } as const;
const key = () => crypto.randomUUID();
it.skipIf(!url)('serializes approval, correction and withdrawal with immutable audit', () =>
  isolated(async (db) => {
    const editor = new Workflow(db, false);
    const reader = new PublicStories(new PostgresStories(db));
    expect(await reader.byId(id)).toBeUndefined();
    expect((await editor.queue())[0]?.eligible).toBe(true);
    const token = key();
    const decide = () => editor.decide(id, 'alice', token, approve);
    expect(await Promise.all([decide(), decide()])).toEqual([{ version: 2 }, { version: 2 }]);
    await expect(
      editor.decide(id, 'alice', token, { ...approve, reason: 'Changed' })
    ).rejects.toMatchObject({ status: 409 });
    expect((await reader.byId(id))?.version).toBe(2);
    const correction = {
      action: 'correct',
      expectedRevision: 2,
      headline: 'Revised title',
      note: 'Corrected spelling',
      reason: 'Private note',
      claimId: 'claim-location',
      sourceId: 'revision-fa-1'
    } as const;
    await expect(
      editor.decide(id, 'alice', key(), { ...correction, claimId: 'invented' })
    ).rejects.toMatchObject({ status: 422 });
    const race = await Promise.allSettled(
      ['bob', 'alice'].map((actor) => editor.decide(id, actor, key(), correction))
    );
    expect(race.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    const updated = await reader.byId(id);
    expect(updated?.headline).toBe(correction.headline);
    expect(updated?.timeline?.slice(0, -1)).toEqual(fixtureStory.timeline);
    expect(updated?.timeline?.at(-1)?.text).toBe(correction.note);
    expect(JSON.stringify(updated)).not.toContain(correction.reason);
    await editor.decide(id, 'alice', key(), {
      action: 'withdraw',
      expectedRevision: 3,
      reason: 'Rights review'
    });
    expect(await reader.byId(id)).toBeUndefined();
    expect(await reader.published()).toEqual([]);
    expect((await editor.history(id)).map((e) => e.action)).toEqual([
      'withdraw',
      'correct',
      'approve'
    ]);
    await expect(db`delete from editorial_decisions`).rejects.toThrow('immutable');
  })
);
it.skipIf(!url)('rejects revoked rights and permits withholding', () =>
  isolated(async (db) => {
    const workflow = new Workflow(db, false);
    await db`update sources set enabled=false`;
    await expect(workflow.decide(id, 'alice', key(), approve)).rejects.toMatchObject({
      status: 422
    });
    expect(await workflow.history(id)).toHaveLength(0);
    await workflow.decide(id, 'alice', key(), { ...approve, action: 'withhold' });
    expect(await workflow.history(id)).toHaveLength(1);
  })
);

it.skipIf(!url)('guards real HTTP review, public visibility and restricted history', () =>
  isolated(async (db) => {
    const pair = await generateKeyPair('RS256');
    vi.stubEnv('EDITOR_ISSUER', 'test');
    vi.stubEnv('EDITOR_PUBLIC_KEY', await exportSPKI(pair.publicKey));
    const sign = (role: string) =>
      new SignJWT({ role, amr: ['mfa'] })
        .setSubject('reviewer')
        .setIssuer('test')
        .setAudience('footballfan-editorial')
        .setIssuedAt()
        .setExpirationTime('5m')
        .setProtectedHeader({ alg: 'RS256' })
        .sign(pair.privateKey);
    const editor = 'Bearer ' + (await sign('editor'));
    const fan = 'Bearer ' + (await sign('contributor'));
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(Workflow)
      .useValue(new Workflow(db, false))
      .overrideProvider(StoryRepository)
      .useValue(new PostgresStories(db))
      .compile();
    const app = module.createNestApplication();
    try {
      await app.init();
      const http = request(app.getHttpServer() as Server);
      const queue = '/api/v1/admin/editorial/queue';
      const story = '/api/v1/stories/' + id;
      const admin = '/api/v1/admin/stories/' + id;
      await http.get(queue).expect(401);
      await http.get(queue).set('Authorization', 'Bearer invalid').expect(401);
      await http.get(queue).set('Authorization', fan).expect(403);
      await http
        .get(queue)
        .set('Authorization', editor)
        .expect('Cache-Control', /no-store/)
        .expect(200);
      await http.get(story).expect(404);
      const post = (auth: string) =>
        http
          .post(admin + '/decisions')
          .set('Authorization', auth)
          .set('Idempotency-Key', key());
      const propose = (auth: string) =>
        http
          .post(admin + '/proposals')
          .set('Authorization', auth)
          .set('Idempotency-Key', key())
          .send({ revision: 1 });
      await propose(fan).expect(403);
      vi.stubEnv('AI_PROPOSALS_ENABLED', 'false');
      await propose(editor).expect(503);
      vi.stubEnv('AI_PROPOSALS_ENABLED', 'true');
      await propose(editor).expect(422);
      await db`update sources set allow_ai=true`;
      await propose(editor)
        .expect('Cache-Control', /no-store/)
        .expect(201);
      await http
        .get(admin + '/proposals/1')
        .set('Authorization', fan)
        .expect(403);
      await http
        .get(admin + '/proposals/1')
        .set('Authorization', editor)
        .expect(200);
      await http.get(story).expect(404);
      await post(fan).send(approve).expect(403);
      await post(editor)
        .send({ ...approve, actor: 'forged' })
        .expect(400);
      const version = () =>
        http
          .get('/api/v1/reader/version')
          .expect('Cache-Control', /no-store/)
          .expect(200);
      const before = await version();
      await post(editor).send(approve).expect(200, { version: 2 });
      const after = await version();
      expect(after.body).not.toEqual(before.body);
      expect(Buffer.byteLength(after.text)).toBeLessThanOrEqual(64);
      expect(Object.keys(after.body as object)).toEqual(['version']);
      for (const path of [story, story + '/timeline', '/api/v1/feed']) {
        await http
          .get(path)
          .expect('Cache-Control', /no-store/)
          .expect('X-Reader-Version', (after.body as { version: string }).version);
      }
      await post(editor).send(approve).expect(409);
      await http.get(story).expect(200);
      await http
        .get(admin + '/history')
        .set('Authorization', fan)
        .expect(403);
      const history = await http
        .get(admin + '/history')
        .set('Authorization', editor)
        .expect(200);
      expect(history.body).toMatchObject([{ actor: 'reviewer', action: 'approve' }]);
    } finally {
      vi.unstubAllEnvs();
      await app.close();
    }
  })
);

it.skipIf(!url)('rolls back the entire publication if the audit insert fails', () =>
  isolated(async (db) => {
    const workflow = new Workflow(db, false);
    await db`alter table editorial_decisions add constraint fail_audit check (false)`;
    await expect(workflow.decide(id, 'alice', key(), approve)).rejects.toThrow('fail_audit');
    expect(await db`select * from story_revisions`).toHaveLength(1);
    expect((await workflow.queue())[0]?.story.state).toBe('REVIEW_REQUIRED');
    expect(await workflow.history(id)).toHaveLength(0);
  })
);

it.skipIf(!url)('keeps proposal replay, review and publication independent', () =>
  isolated(async (db) => {
    vi.stubEnv('AI_PROPOSALS_ENABLED', 'true');
    try {
      await db`update sources set allow_ai=true`;
      const workflow = new Workflow(db, false);
      const service = workflow.proposals;
      const token = key();
      const run = () => service.run(id, 1, 'alice', token);
      const [first, second] = await Promise.all([run(), run()]);
      expect(first).toEqual(second);
      expect(first.output?.headline.text).toBe(fixtureStory.headline);
      expect((await service.latest(id, 1)).run).toEqual(first);
      expect(await db`select * from ai_runs`).toHaveLength(1);
      const input = {
        runId: first.id,
        revision: 1,
        verdict: 'reject',
        reason: 'Too terse'
      } as const;
      await service.review(id, 'alice', input);
      await service.review(id, 'alice', input);
      await expect(service.review(id, 'bob', input)).rejects.toMatchObject({ status: 409 });
      await expect(db`update ai_runs set model='changed'`).rejects.toThrow('immutable');
      await expect(db`delete from ai_reviews`).rejects.toThrow('immutable');
      expect(await workflow.history(id)).toHaveLength(0);
      expect(await new PostgresStories(db).current()).toHaveLength(0);
      await workflow.decide(id, 'alice', key(), approve);
      await expect(run()).rejects.toMatchObject({ status: 409 });
      expect((await new PostgresStories(db).current())[0]?.story.summary).toEqual(
        fixtureStory.summary
      );
    } finally {
      vi.unstubAllEnvs();
    }
  })
);
it.skipIf(!url)('withholds outages and checks permission again after generation', () =>
  isolated(async (db) => {
    vi.stubEnv('AI_PROPOSALS_ENABLED', 'true');
    try {
      await db`update sources set allow_ai=true`;
      const stalled = new Proposals(
        db,
        false,
        { ...extractive, generate: () => new Promise(() => {}) },
        10
      );
      expect((await stalled.run(id, 1, 'alice', key())).assessment.findings).toContain(
        'adapter-failure'
      );
      const invalid = new Proposals(db, false, {
        ...extractive,
        generate: async (packet, signal) => ({
          ...(await extractive.generate(packet, signal)),
          output: { secret: 'never persist' }
        })
      });
      expect((await invalid.run(id, 1, 'alice', key())).output).toBeNull();
      const invented = new Proposals(db, false, {
        ...extractive,
        generate: async (packet, signal) => {
          const result = await extractive.generate(packet, signal);
          const proposal = briefProposal.parse(result.output);
          proposal.claims[0]!.citations[0]!.sourceId = 'invented';
          return { ...result, output: proposal };
        }
      });
      const rejected = await invented.run(id, 1, 'alice', key());
      expect(rejected.output).toBeNull();
      expect(rejected.assessment.findings).toContain('unresolved-reference');
      expect((await invented.latest(id, 1)).run?.id).toBe(rejected.id);
      expect(await new PostgresStories(db).current()).toHaveLength(0);
      const revoke = new Proposals(db, false, {
        ...extractive,
        generate: async (packet, signal) => {
          await db`update sources set allow_ai=false`;
          return extractive.generate(packet, signal);
        }
      });
      await expect(revoke.run(id, 1, 'alice', key())).rejects.toMatchObject({ status: 422 });
      await expect(revoke.latest(id, 1)).rejects.toMatchObject({ status: 422 });
      expect(await db`select * from ai_runs`).toHaveLength(3);
      expect(JSON.stringify(await db`select * from ai_runs`)).not.toContain('never persist');
    } finally {
      vi.unstubAllEnvs();
    }
  })
);

it.skipIf(!url)(
  'merges approved duplicates atomically and keeps discussion, redirects and audit',
  () =>
    isolated(async (db) => {
      const flow = new Workflow(db, false);
      const reader = new PublicStories(new PostgresStories(db));
      await flow.decide(id, 'editor', key(), approve);
      await db`insert into stories(id,slug,state) values('copy','old-url','PUBLISHED')`;
      await db`insert into story_revisions select 'copy',1,material_at,body,support,approved_by,approved_at from story_revisions where story_id=${id} and version=2`;
      await db`insert into revision_sources select 'copy',1,position,revision_id,role from revision_sources where story_id=${id} and version=2`;
      await db`update stories set current_version=1 where id='copy'`;
      const controller = new AppController(reader);
      const parent = key();
      await db`insert into comments(id,story_id,user_id,body,parent_id) values(${parent},'copy','u','First',null),(${key()},'copy','v','Reply',${parent})`;
      await db`insert into votes(story_id,user_id) values('copy','u'),('copy','v'),(${id},'u')`;
      const decision = {
        action: 'merge',
        canonicalId: id,
        canonicalVersion: 2,
        expectedRevision: 1,
        reason: 'Duplicate verification'
      } as const;
      const token = key();
      const merge = () => flow.decide('copy', 'editor', token, decision);
      await expect(
        flow.decide('copy', 'editor', key(), { ...decision, canonicalVersion: 1 })
      ).rejects.toMatchObject({ status: 409 });
      await db`insert into locked_threads values('copy')`;
      await expect(merge()).rejects.toMatchObject({ status: 409 });
      await db`delete from locked_threads where story_id='copy'`;
      expect(await reader.published()).toHaveLength(2);
      await db`insert into reports(id,actor,story_id,reason,detail) values(${key()},'reviewer','copy','safety','test')`;
      await expect(merge()).rejects.toMatchObject({ status: 409 });
      await db`delete from reports where story_id='copy'`;
      expect((await controller.feed('discussed')).stories[0]?.id).toBe('copy');
      const before = await reader.readerVersion();
      await Promise.all([merge(), merge()]);
      expect(await reader.readerVersion()).not.toBe(before);
      expect(await reader.published()).toHaveLength(1);
      expect((await controller.feed('discussed')).stories.map((s) => s.id)).toEqual([id]);
      expect(await reader.resolve('old-url')).toMatchObject({
        id,
        engagement: { upvotes: 2, commentCount: 2 }
      });
      expect(
        await db`select id from comments where story_id=${id} and parent_id=${parent}`
      ).toHaveLength(1);
      expect(await flow.history('copy')).toMatchObject([{ action: 'merge' }]);
      await expect(db`delete from story_merges`).rejects.toThrow('immutable');
      await flow.decide(id, 'editor', key(), {
        ...approve,
        action: 'withdraw',
        expectedRevision: 2
      });
      expect(await reader.resolve('old-url')).toBeUndefined();
    })
);
