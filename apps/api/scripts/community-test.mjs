import { Workflow } from '../dist/editorial/workflow.js';
import { Sessions } from '../dist/auth/sessions.js';
import { claimName } from '@footballfan/contracts';
import { createHash } from 'node:crypto';
import { charge, deliverRanks } from '../dist/community/ranking.js';
import 'reflect-metadata';
import assert from 'node:assert/strict';
import request from 'supertest';
import { exportJWK, generateKeyPair, exportSPKI, SignJWT } from 'jose';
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
  await app.init();
  const http = request(app.getHttpServer());
  const call = (method, path, token = alice, key = crypto.randomUUID()) =>
    http[method]('/api/v1/' + path)
      .set('Authorization', 'Bearer ' + token)
      .set('Idempotency-Key', key);
  {
    process.env.FF_PROFILE = 'personal';
    await call('get', 'notifications', alice).expect(503);
    const issuer = 'https://test.au.auth0.com/',
      clientId = 'test-client',
      origin = 'https://reader.example';
    const oldFetch = globalThis.fetch;
    const jwk = { ...(await exportJWK(pair.publicKey)), kid: 'fixture' };
    globalThis.fetch = async (url) => {
      assert.equal(String(url), issuer + '.well-known/jwks.json');
      return Response.json({ keys: [jwk] });
    };
    process.env.FF_AUTH0_ISSUER = issuer;
    process.env.FF_AUTH0_CLIENT_ID = clientId;
    process.env.WEB_ORIGIN = origin;
    const managed = (id, role = 'contributor', area = 'community') =>
      new SignJWT({
        azp: clientId,
        'https://footballfan.com.au/mfa_at': Math.floor(Date.now() / 1000),
        [claimName]: { role, mfa: role !== 'contributor', verified: true }
      })
        .setIssuer(issuer)
        .setAudience('footballfan-' + area)
        .setSubject(id)
        .setIssuedAt()
        .setExpirationTime('5m')
        .setProtectedHeader({ alg: 'RS256', kid: 'fixture' })
        .sign(pair.privateKey);
    const first = await managed('alice'),
      second = await managed('bob');
    const login = (token, area = 'community', site = origin) =>
      call('post', 'auth/' + area, token).set('Origin', site);
    await http.get('/api/v1/auth/config').expect(200, { mode: 'auth0', issuer, clientId });
    await login(first).expect(403);
    await login(first, 'reader').expect(403);
    await login(first, 'reader', 'https://other.example').expect(403);
    await call('get', 'auth/reader', first).expect(401);
    await login(first, 'community', 'https://wrong.example').expect(403);
    await login(alice).expect(401);
    await login(first, 'editorial').expect(401);
    const access = (token) => call('get', 'notifications', token);
    await access(first).expect(403);
    const hash = (id) =>
      createHash('sha256')
        .update(JSON.stringify([issuer, id]))
        .digest('hex');
    await db`insert into profile_members(profile,subject_hash,approved_by,activated_at) select 'personal',lpad(i::text,64,'0'),'fixture',now() from generate_series(1,24)i`;
    for (const user of ['alice', 'bob'])
      await db`insert into profile_members(profile,subject_hash,approved_by) values('personal',${hash(user)},'fixture')`;
    const attempts = await Promise.all([access(first), access(second)]);
    assert.deepEqual(attempts.map((a) => a.status).sort(), [200, 403]);
    const [winner, waiting] = attempts[0].status === 200 ? [first, second] : [second, first];
    const memberId = winner === first ? 'alice' : 'bob';
    const elevated = await managed(memberId, 'moderator');
    await access(elevated).expect(403);
    await db`insert into identity_grants(profile,subject_hash,role,approved_by,approved_at) values ('personal',${hash(memberId)},'moderator','fixture',now()-interval '1 minute')`;
    await access(elevated).expect(200);
    await db`update identity_grants set revoked_at=now() where role='moderator'`;
    await access(elevated).expect(403);
    await access(winner).expect(200);
    await login(waiting, 'reader').expect(403);
    const readerLogin = async () => {
      const result = await login(winner, 'reader').expect(201, {});
      const cookie = result.headers['set-cookie'][0];
      assert.match(
        cookie,
        /^__Host-ff-reader=[\w-]{43}; Path=\/; Secure; HttpOnly; SameSite=Strict; Max-Age=\d+$/
      );
      return cookie.split(';')[0];
    };
    const read = (cookie) => http.get('/api/v1/auth/reader').set('Cookie', cookie);
    const leave = (cookie) => http.delete('/api/v1/auth/reader').set('Cookie', cookie);
    const old = await readerLogin();
    await read(old).expect(204);
    await read(old + '; ' + old).expect(401);
    await http.get('/api/v1/notifications').set('Cookie', old).expect(401);
    await leave(old).expect(403);
    await leave(old).set('Origin', origin).expect(200);
    await read(old).expect(401);
    const expired = await readerLogin();
    await db`update browser_sessions set expires_at=now()-interval '1 minute'`;
    await read(expired).expect(401);
    const reader = await readerLogin();
    const start = await login(winner).expect(201);
    const session = (path, receipt = start, method = 'get') =>
      http[method]('/api/v1/' + path)
        .set('Cookie', receipt.headers['set-cookie'][0].split(';')[0])
        .set('X-FF-Session', receipt.body.proof);
    assert.match(
      start.headers['set-cookie'][0],
      /^__Host-ff-community=[\w-]{43}; Path=\/; Secure; HttpOnly; SameSite=Strict; Max-Age=/
    );
    assert.match(start.headers['cache-control'], /no-store/);
    await session('notifications').expect(200);
    await session('notifications').set('X-FF-Session', 'x'.repeat(43)).expect(401);
    await session('auth/community', start, 'delete').expect(403);
    await session('auth/community', start, 'delete')
      .set('Origin', origin)
      .set('X-FF-Session', 'x'.repeat(43))
      .expect(401);
    await session('notifications').expect(200);
    process.env.FF_PROFILE = 'beta';
    await read(reader).expect(401);
    await session('notifications').expect(401);
    process.env.FF_PROFILE = 'personal';
    await session('me/follows/test', start, 'delete')
      .set('Origin', 'https://other.example')
      .expect(403);
    await session('admin/editorial/queue').expect(401);
    await db`update profile_members set revoked_at=now() where activated_at is not null and subject_hash in (${hash('alice')},${hash('bob')})`;
    await access(winner).expect(403);
    await read(reader).expect(403);
    await session('notifications').expect(403);
    await session('auth/community', start, 'delete').set('Origin', origin).expect(200);
    await session('notifications').expect(401);
    const staff = await managed('ed', 'editor', 'editorial');
    await login(staff, 'editorial').expect(403);
    await db`insert into identity_grants(profile,subject_hash,role,approved_by,approved_at) values
 ('beta',${hash('ed')},'editor','fixture',now()-interval '1 minute'),
 ('personal',${hash('ed')},'administrator','fixture',now()-interval '1 minute')`;
    await login(staff, 'editorial').expect(403);
    const adminToken = await managed('ed', 'administrator', 'editorial');
    const legacy = await login(adminToken, 'editorial').expect(201);
    await db`update browser_sessions set authenticated_at=null where role='administrator'`;
    await session('admin/editorial/queue', legacy).expect(403);
    await db`insert into identity_grants(profile,subject_hash,role,approved_by,approved_at) values ('personal',${hash('ed')},'editor','fixture',now()-interval '1 minute')`;
    const editorial = await login(await managed('ed', 'editor', 'editorial'), 'editorial').expect(
      201
    );
    await session('notifications', editorial).expect(401);
    await session('admin/editorial/queue', editorial).expect(200);
    await db`update identity_grants set revoked_at=now() where revoked_at is null`;
    await session('admin/editorial/queue', editorial).expect(403);
    await call('get', 'admin/editorial/queue', staff).expect(403);
    await db`insert into identity_grants(profile,subject_hash,role,approved_by) values ('personal',${hash('ed')},'editor','fixture')`;
    await session('admin/editorial/queue', editorial).expect(403);
    await login(staff, 'editorial').expect(403);
    await db`update browser_sessions set expires_at=now()-interval '1 minute'`;
    await session('admin/editorial/queue', editorial).expect(401);
    await db`insert into identity_grants(profile,subject_hash,role,approved_by,approved_at) values ('personal',${hash('closed-staff')},'editor','fixture',now()-interval '1 minute')`;
    const closedToken = await managed('closed-staff', 'editor', 'editorial');
    const beforeClosure = await login(closedToken, 'editorial').expect(201);
    await db`insert into closed_accounts(subject_hash) values (${hash('closed-staff')})`;
    await session('admin/editorial/queue', beforeClosure).expect(403);
    await login(closedToken, 'editorial').expect(403);
    await call('get', 'admin/editorial/queue', closedToken).expect(403);
    await access(waiting).expect(200);
    for (const profile of ['beta', 'production']) {
      process.env.FF_PROFILE = profile;
      await access(waiting).expect(403);
      await db`insert into profile_members(profile,subject_hash,approved_by) values(${profile},${hash('alice')},'fixture')`;
      await access(first).expect(200);
    }
    delete process.env.FF_PROFILE;
    delete process.env.FF_AUTH0_ISSUER;
    delete process.env.FF_AUTH0_CLIENT_ID;
    globalThis.fetch = oldFetch;
    console.log('Auth0 admission, roles, scoped sessions, origin, revocation and expiry passed');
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
  const [a, b] = await Promise.all(
    [url, url + '?utm_campaign=x'].map((url) => submit(alice, { url }).expect(202))
  );
  assert.deepEqual(a.body, b.body);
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
  await call('put', story + '/vote', bob).expect(200);
  assert.equal((await call('get', story)).body.engagement.upvotes, 2);
  for (let i = 0; i < 2; i++) await call('delete', story + '/vote', bob).expect(200);
  assert.equal((await call('get', story)).body.engagement.upvotes, 1);
  const post = (body, who = alice) => call('post', story + '/comments', who).send(body);
  const {
    body: { id }
  } = await post({ body: 'First' }).expect(201);
  await post({ body: 'Reply', parentId: id }, bob).expect(201);
  await post({ body: 'Invalid', parentId: crypto.randomUUID() }).expect(404);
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
  await call('post', 'reports', bob).send(report).expect(201);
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
  const issue = (token) =>
    call('post', 'admin/reports/' + flag.id + '/sanction', token).send({
      hours: 1,
      reason: 'Rules'
    });
  await issue(bob).expect(403);
  await issue(mod).expect(201);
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
  await call('delete', 'account', former).set('X-Confirm-Closure', 'DELETE').expect(200);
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
