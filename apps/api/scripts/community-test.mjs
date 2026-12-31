import { trackRequest } from '../dist/db/request-stage.js';
import { CapacityFilter } from '../dist/db/capacity.js';
import { Workflow } from '../dist/editorial/workflow.js';
import { Sessions } from '../dist/auth/sessions.js';
import { charge, deliverRanks } from '../dist/community/ranking.js';
import 'reflect-metadata';
import assert from 'node:assert/strict';
import request from 'supertest';
import { generateKeyPair, exportSPKI, SignJWT } from 'jose';
import { Test } from '@nestjs/testing';
import postgres from 'postgres';
import { AppModule } from '../dist/app.module.js';
import { Community } from '../dist/community/community.js';
import { PostgresStories } from '../dist/db/repository.js';
import { StoryRepository } from '../dist/story.repository.js';
import { migrate } from '../dist/db/migrate.js';
import { seed } from '../dist/db/seed.js';
import { fixtureStory } from '../dist/fixture.js';
const url = process.env.TEST_DATABASE_URL;
assert(url);
const schema = 'community_' + crypto.randomUUID().replaceAll('-', '');
const admin = postgres(url, { onnotice: () => {} });
const db = postgres(url, { connection: { search_path: schema } });
const pair = await generateKeyPair('RS256');
process.env.COMMUNITY_PUBLIC_KEY = await exportSPKI(pair.publicKey);
process.env.COMMUNITY_ISSUER = 'test';
process.env.EDITOR_PUBLIC_KEY = process.env.COMMUNITY_PUBLIC_KEY;
process.env.EDITOR_ISSUER = 'test';
const sign = (
  id,
  role = 'contributor',
  verified = true,
  mfa = false,
  audience = 'footballfan-community'
) =>
  new SignJWT({ role, email_verified: verified, amr: mfa ? ['mfa'] : [] })
    .setSubject(id)
    .setIssuer('test')
    .setAudience(audience)
    .setIssuedAt()
    .setExpirationTime('5m')
    .setProtectedHeader({ alg: 'RS256' })
    .sign(pair.privateKey);
const alice = await sign('alice'),
  bob = await sign('bob'),
  mod = await sign('mod', 'moderator', true, true);
let app;
await admin`create schema ${admin(schema)}`;
try {
  await migrate(db);
  await seed(db);
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(Workflow)
    .useValue(new Workflow(db, false))
    .overrideProvider(Sessions)
    .useValue(new Sessions(db))
    .overrideProvider(Community)
    .useValue(new Community(db, false))
    .overrideProvider(StoryRepository)
    .useValue(new PostgresStories(db))
    .compile();
  app = module.createNestApplication();
  app.use(trackRequest);
  app.useGlobalFilters(new CapacityFilter(app.getHttpAdapter()));
  await app.init();
  const http = request(app.getHttpServer());
  const call = (method, path, token = alice, key = crypto.randomUUID()) =>
    http[method]('/api/v1/' + path)
      .set('Authorization', 'Bearer ' + token)
      .set('Idempotency-Key', key);
  {
    process.env.FF_PROFILE = 'personal';
    await call('get', 'notifications', alice).expect(503);
    await http.get('/api/v1/auth/config').expect(200, { mode: 'disabled' });
    await http.post('/api/v1/identity/start').send({}).expect(503);
    delete process.env.FF_PROFILE;
  }
  const editorialQueue = 'admin/editorial/queue';
  await call('get', editorialQueue, alice).expect(401);
  const contributor = await sign('alice', 'contributor', true, true, 'footballfan-editorial');
  await call('get', editorialQueue, contributor).expect(403);
  const key = crypto.randomUUID(),
    url = fixtureStory.sources[0].url;
  const submit = (token, body) => call('post', 'submissions', token, key).send(body);
  process.env.COMMUNITY_SUBMISSIONS_ENABLED = 'false';
  await submit(alice, { url }).expect(503);
  process.env.COMMUNITY_SUBMISSIONS_ENABLED = 'true';
  await submit('invalid', { url }).expect(401);
  await submit(await sign('x', 'contributor', false), { url }).expect(403);
  await submit(await sign('x', 'moderator'), { url }).expect(403);
  await submit(alice, { url, owner: 'bob' }).expect(400);
  await submit(alice, { url: 'http://127.0.0.1' }).expect(400);
  // Lose the status read after the submission and its receipt commit.
  const community = app.get(Community);
  const status = community.status;
  community.status = async () => {
    throw new postgres.PostgresError({ code: '53300', severity: 'FATAL', message: 'private' });
  };
  try {
    const failure = await submit(alice, { url }).expect(503);
    assert.equal(failure.body.outcome, 'recorded');
    assert.doesNotMatch(failure.text, /53300|private/);
  } finally {
    community.status = status;
  }
  const [a, b] = await Promise.all(
    [url, url + '?utm_campaign=x'].map((url) => submit(alice, { url }).expect(202))
  );
  assert.deepEqual(a.body, b.body);
  const receipts = await db`select suggestion from submission_keys where request_id=${key}`;
  assert.equal(receipts.length, 1);
  assert.equal(receipts[0].suggestion, a.body.id);
  assert.equal(
    (await db`select id from suggestions where owner_id=${JSON.stringify(['test', 'alice'])}`)
      .length,
    1
  );
  assert.equal(a.body.slug, fixtureStory.slug);
  await submit(alice, { url: url + '2' }).expect(409);
  await call('get', 'submissions/' + a.body.id, bob).expect(404);
  await call('get', 'submissions/' + a.body.id).expect(200, a.body);
  console.log('Verified identity, ownership and concurrent submissions passed');
  const pending = (
    await call('post', 'submissions').send({ url: 'https://example.org/new' }).expect(202)
  ).body;
  await call('get', 'admin/submissions').expect(403);
  const triage = (await call('get', 'admin/submissions', mod).expect(200)).body;
  assert.deepEqual(
    triage.map((x) => x.id),
    [pending.id]
  );
  const decideLink = (id) =>
    call('post', 'admin/submissions/' + id, mod).send({
      outcome: 'accepted',
      reason: 'Review separately'
    });
  await decideLink(a.body.id).expect(409);
  const decisions = await Promise.all([decideLink(pending.id), decideLink(pending.id)]);
  assert.deepEqual(decisions.map((r) => r.status).sort(), [201, 409]);
  assert.equal((await call('get', 'notifications')).body[0].reason, 'Review separately');
  assert.equal((await call('get', 'notifications', bob)).body.length, 0);
  assert.equal((await call('get', 'submissions/' + pending.id)).body.state, 'accepted');
  const story = 'stories/' + fixtureStory.id;
  await Promise.all(Array.from({ length: 10 }, () => call('put', story + '/vote').expect(200)));
  const voteKey = crypto.randomUUID();
  await call('put', story + '/vote', bob, voteKey).expect(200);
  assert.equal((await call('get', story)).body.engagement.upvotes, 2);
  for (let i = 0; i < 2; i++) await call('delete', story + '/vote', bob).expect(200);
  // A stale repeat must not overwrite a subsequent removal.
  await call('put', story + '/vote', bob, voteKey).expect(200);
  assert.equal((await call('get', story)).body.engagement.upvotes, 1);
  const post = (body, who = alice) => call('post', story + '/comments', who).send(body);
  const commentKey = crypto.randomUUID();
  const firstComment = () =>
    call('post', story + '/comments', alice, commentKey)
      .send({ body: 'First' })
      .expect(201);
  const [initial, duplicate] = await Promise.all([firstComment(), firstComment()]);
  const { id } = initial.body;
  assert.equal(duplicate.body.id, id);
  assert.equal((await db`select id from comments where body='First'`).length, 1);
  await call('post', story + '/comments', alice, commentKey)
    .send({ body: 'Changed' })
    .expect(409);
  await call('put', story + '/vote', alice, commentKey).expect(409);
  await call('post', story + '/comments', alice, 'invalid')
    .send({ body: 'First' })
    .expect(400);
  await http
    .post('/api/v1/' + story + '/comments')
    .set('Authorization', 'Bearer ' + alice)
    .send({ body: 'First' })
    .expect(400);
  await post({ body: 'Reply', parentId: id }, bob).expect(201);
  const invalidKey = crypto.randomUUID();
  await call('post', story + '/comments', alice, invalidKey)
    .send({ body: 'Invalid', parentId: crypto.randomUUID() })
    .expect(404);
  assert.equal((await db`select 1 from member_receipts where request_id=${invalidKey}`).length, 0);
  const edit = (token, body = 'Updated') =>
    call('patch', 'comments/' + id, token).send({ body, version: 1 });
  await edit(bob).expect(404);
  assert.deepEqual(
    (await Promise.all([edit(alice), edit(alice)])).map((r) => r.status).sort(),
    [200, 409]
  );
  const thread = () => http.get('/api/v1/' + story + '/comments').expect(200);
  const publicPage = await thread();
  assert.equal(publicPage.body.comments[0].parentId, id);
  assert.equal(publicPage.body.comments[1].body, 'Updated');
  assert(!publicPage.text.includes('alice'));
  assert.equal((await call('get', story + '/discussion')).body.comments[1].mine, true);
  console.log('Concurrent votes, public privacy, replies and stale author edits passed');
  const report = { storyId: fixtureStory.id, reason: 'abuse', detail: 'private detail' };
  // The same UUID for a different authenticated member cannot expose Alice's receipt.
  for (let i = 0; i < 2; i++)
    await call('post', 'reports', bob, commentKey).send(report).expect(201);
  const acknowledgements =
    await db`select result from member_receipts where request_id=${commentKey}`;
  assert.equal(acknowledgements.length, 2);
  assert.doesNotMatch(JSON.stringify(acknowledgements), /First|private detail|alice|bob/);
  const safety = { ...report, reason: 'safety', commentId: id };
  await call('post', 'reports', bob).send(safety).expect(201);
  await call('post', 'reports', bob).send(safety).expect(409);
  await call('get', 'admin/reports').expect(403);
  const queue = async () => (await call('get', 'admin/reports', mod).expect(200)).body;
  const [flag, storyFlag] = await queue();
  assert.equal(flag.reason, 'safety');
  const prefer = (mode) =>
    call('put', 'comments/' + id + '/preference', bob)
      .send({ mode })
      .expect(200);
  await prefer('mute');
  assert.equal((await call('get', story + '/discussion', bob)).body.comments[1].body, null);
  await prefer('block');
  await post({ body: 'blocked', parentId: id }, bob).expect(404);
  await prefer('clear');
  const issue = (token, receipt) =>
    call('post', 'admin/reports/' + flag.id + '/sanction', token, receipt).send({
      hours: 1,
      reason: 'Rules'
    });
  await issue(bob).expect(403);
  const sanctionKey = crypto.randomUUID();
  await issue(mod, sanctionKey).expect(201);
  await issue(mod, sanctionKey).expect(201);
  await issue(bob, sanctionKey).expect(403);
  await issue(mod).expect(409);
  await post({ body: 'restricted' }).expect(403);
  await call('put', story + '/vote').expect(403);
  const notice = (await call('get', 'notices').expect(200)).body[0];
  assert.equal((await call('get', 'notices', bob)).body.length, 0);
  const appeal = (who) =>
    call('post', 'notices/' + notice.id + '/appeal', who).send({ detail: 'Context' });
  await appeal(bob).expect(409);
  await appeal(alice).expect(201);
  await appeal(alice).expect(409);
  assert.equal((await call('get', 'admin/appeals', mod).expect(200)).body[0].detail, 'Context');
  await call('post', 'admin/appeals/' + notice.id, mod)
    .send({ lift: true, reason: 'Reviewed' })
    .expect(201);
  await call('put', story + '/vote').expect(200);
  const decide = (r, action, token = mod, k = crypto.randomUUID()) =>
    call('post', 'admin/reports/' + r.id + '/actions', token, k).send({
      action,
      reason: 'private decision',
      commentVersion: r.commentVersion,
      expectedActions: r.expectedActions
    });
  await decide(flag, 'hide', alice).expect(403);
  await decide(flag, 'hide', mod, key).expect(201);
  await decide(flag, 'hide', mod, key).expect(201);
  await decide(flag, 'restore').expect(409);
  await decide(flag, 'restore', mod, key).expect(409);
  await call('get', 'admin/reports?page=-1', mod).expect(400);
  await call('get', 'admin/reports?page=1', mod).expect(200, []);
  const hidden = await thread();
  assert.equal(hidden.body.comments[1].body, null);
  assert(!hidden.text.includes('private'));
  assert.equal((await call('get', story)).body.engagement.commentCount, 1);
  await edit(alice).expect(404);
  await decide(storyFlag, 'lock').expect(201);
  await post({ body: 'locked' }).expect(409);
  const resolved = await queue();
  assert.equal(resolved[0].history.length, 1);
  await decide(resolved[0], 'restore').expect(201);
  await decide(resolved[1], 'unlock').expect(201);
  assert.equal((await thread()).body.comments[1].body, 'Updated');
  await post({ body: 'Unlocked' }).expect(201);
  await assert.rejects(db`delete from moderation_actions`, /immutable/);
  await call('post', 'reports', bob).send(safety).expect(201);
  await decide((await queue())[0], 'dismiss').expect(201);
  await db`insert into comments(id,story_id,user_id,body) select gen_random_uuid(),${fixtureStory.id},'fixture','Page '||i from generate_series(1,30) i`;
  const first = (await thread()).body;
  assert.equal(first.comments.length, 30);
  const last = (await call('get', story + '/comments?cursor=' + first.next).expect(200)).body;
  assert.equal(last.next, null);
  assert.equal(new Set([...first.comments, ...last.comments].map((c) => c.id)).size, 33);
  const former = await sign('former');
  await post({ body: 'Leaving' }, former).expect(201);
  await call('delete', 'account', former).expect(400);
  const closure = crypto.randomUUID();
  await call('delete', 'account', former, closure).set('X-Confirm-Closure', 'DELETE').expect(200);
  await call('delete', 'account', former, closure).set('X-Confirm-Closure', 'DELETE').expect(403);
  const [closed] =
    await db`select subject_hash from closed_accounts where closure_request=${closure}`;
  assert.ok(closed);
  assert.equal(
    (await db`select 1 from member_receipts where actor_hash=${closed.subject_hash}`).length,
    0
  );
  await call('get', story + '/discussion', former).expect(403);
  assert.equal((await db`select from comments where body='Leaving'`).length, 0);
  process.env.COMMUNITY_JWKS_URL = 'http://invalid';
  await call('get', story + '/discussion').expect(503);
  delete process.env.COMMUNITY_JWKS_URL;
  const limits = await Promise.allSettled(
    Array.from({ length: 33 }, () => charge(db, 'quota', 'post'))
  );
  assert.equal(limits.filter((r) => r.status === 'fulfilled').length, 30);
  await db`update account_limits set started=now()-interval '2 minutes' where actor='quota'`;
  await charge(db, 'quota', 'post');
  await db`insert into votes(story_id,user_id) select ${fixtureStory.id},'burst'||i from generate_series(1,8) i`;
  await Promise.all([deliverRanks(db), deliverRanks(db)]);
  assert.equal(await deliverRanks(db), 0);
  await call('get', 'admin/vote-bursts').expect(403);
  assert.equal((await call('get', 'admin/vote-bursts', mod)).body[0].storyId, fixtureStory.id);
  const [rank] = await db`select * from discussion_rank where story_id=${fixtureStory.id}`;
  assert(rank.contributors < 5 && rank.burst);
  await db`delete from votes where user_id like 'burst%'`;
  await deliverRanks(db);
  assert.equal((await call('get', 'admin/vote-bursts', mod)).body.length, 0);
  await call('get', 'feed?view=discussed').expect(200);
  for (const q of ['Football Australia', 'squad', 'competition', 'Sydney Australia'])
    assert.equal(
      (await call('get', 'search?q=' + encodeURIComponent(q)).expect(200)).body.stories.length,
      1
    );
  await call('get', 'search?q=...').expect(400);
  await call('put', 'me/follows/unknown').send({ frequency: 'all' }).expect(404);
  const club = 'me/follows/australia-women';
  const followKey = crypto.randomUUID();
  await call('put', club, alice, followKey).send({ frequency: 'all' }).expect(200);
  await call('delete', club).expect(200);
  await call('put', club, alice, followKey).send({ frequency: 'all' }).expect(200, []);
  await call('put', club).send({ frequency: 'all' }).expect(200);
  assert.equal((await call('get', 'me/following')).body.length, 1);
  assert.equal((await call('get', 'me/following', bob)).body.length, 0);
  await call('put', 'me/follows/topic:competition').send({ frequency: 'mute' }).expect(200);
  assert.equal((await call('get', 'me/following')).body.length, 0);
  assert.equal((await call('get', 'feed')).body.stories.length, 1);
  await call('delete', 'me/follows/topic:competition').expect(200);
  await db`update stories set state='WITHDRAWN'`;
  assert.equal((await call('get', 'search?q=squad')).body.stories.length, 0);
  assert.equal((await call('get', 'me/following')).body.length, 0);
  await call('put', story + '/vote').expect(404);
  await call('get', story + '/comments').expect(404);
  console.log(
    'Private safety queue, MFA, replay, hide, restore, lock, unlock and withdrawal passed'
  );
} finally {
  await app?.close();
  await db.end();
  await admin`drop schema ${admin(schema)} cascade`;
  await admin.end();
}
