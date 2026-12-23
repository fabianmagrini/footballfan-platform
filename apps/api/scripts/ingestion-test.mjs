import { deliver } from '../dist/db/delivery.js';
import { Workflow } from '../dist/editorial/workflow.js';
import { PostgresStories } from '../dist/db/repository.js';
import assert from 'node:assert/strict';
import postgres from 'postgres';
import { migrate } from '../dist/db/migrate.js';
import { poll } from '../../worker/dist/poll.js';
const url = process.env.TEST_DATABASE_URL;
assert(url);
const schema = 'ingest_' + crypto.randomUUID().replaceAll('-', '');
const admin = postgres(url, { onnotice: () => {} });
const connect = () => postgres(url, { connection: { search_path: schema } });
let db = connect();
await admin`create schema ${admin(schema)}`;
try {
  await migrate(db);
  await db`insert into sources(id,publisher,domain,origin_group,locale,owner_name,method,feed_url,cadence_seconds,parser_version,coverage,enabled,review_state,terms_ref,reviewed_by,reviewed_at,allow_links,allow_fetch)
values('test','News','news.example','news','en','test','api','https://news.example/feed',300,'1','{}',true,'approved','fiction','test',now(),true,true)`;
  const due = () => db`update feed_polls set due_at=now(),lease_until=null`;
  const bad = async () => ({ body: 'malformed' });
  assert.equal(await poll(db, bad), 'idle');
  await db`update sources set allow_headline=true`;
  for (let i = 1; i <= 5; i++) {
    assert.equal(await poll(db, bad), i === 5 ? 'dead' : 'retry');
    assert.equal((await db`select due_at>now() as delayed from feed_polls`)[0].delayed, true);
    await due();
  }
  assert.equal(await poll(db, bad), 'idle');
  await db`update feed_polls set dead_at=null,failures=0`;
  assert.equal(
    await poll(db, async () => {
      await db`update sources set enabled=false`;
      return { body: '{"items":[]}' };
    }),
    'stale'
  );
  await due();
  assert.equal(await poll(db, bad), 'idle');
  await db`update sources set enabled=true,allow_ai=true,allow_summary=true`;
  console.log('Registry, retry, dead letter and policy race passed');
  const feed = async (title = 'Test') => ({
    etag: 'v1',
    modified: 'Mon, 01 Jan 2024 00:00:00 GMT',
    body: JSON.stringify({
      items: ['?utm_source=a', '#b'].map((suffix) => ({
        title,
        url: 'https://news.example/story' + suffix
      }))
    })
  });
  let calls = 0;
  const fetcher = async () => {
    calls++;
    return feed();
  };
  assert.deepEqual((await Promise.all([poll(db, fetcher), poll(db, fetcher)])).sort(), [
    'idle',
    'processed'
  ]);
  assert.equal(calls, 1);
  await due();
  let reclaimed;
  assert.equal(
    await poll(db, async () => {
      await db`update feed_polls set lease_until=now()-interval '1 minute'`;
      reclaimed = await poll(db, fetcher);
      return feed('Stale response');
    }),
    'stale'
  );
  assert.equal(reclaimed, 'processed');
  await due();
  let validators;
  assert.equal(
    await poll(db, async (source) => {
      validators = source;
      return { body: null };
    }),
    'unchanged'
  );
  assert.equal(validators.etag, 'v1');
  assert.ok(validators.modified);
  await due();
  assert.equal(await poll(db, fetcher), 'processed');
  for (const table of ['source_items', 'source_revisions', 'feed_outbox'])
    assert.equal((await db`select * from ${db(table)}`).length, 1);
  await db.end();
  db = connect();
  await db`create function fail_delivery() returns trigger language plpgsql as $$begin raise exception 'synthetic fault';end$$`;
  await db`create trigger fail_delivery before insert on revision_sources for each row execute function fail_delivery()`;
  for (let i = 1; i <= 5; i++) {
    assert.equal(await deliver(db), i === 5 ? 'dead' : 'retry');
    await db`update feed_outbox set due_at=now()`;
  }
  assert.equal(await deliver(db), 'idle');
  assert.equal((await db`select * from stories`).length, 0);
  await db`drop trigger fail_delivery on revision_sources`;
  await db`update feed_outbox set failures=0,dead_at=null`;
  assert.deepEqual((await Promise.all([deliver(db), deliver(db)])).sort(), ['delivered', 'idle']);
  const workflow = new Workflow(db, true);
  const reader = new PostgresStories(db, true);
  const queue = await workflow.queue();
  assert.equal(queue.length, 1);
  const { story, eligible } = queue[0];
  assert.equal(eligible, true);
  assert.equal(story.state, 'REVIEW_REQUIRED');
  assert.equal(story.sources[0].url, 'https://news.example/story');
  assert.deepEqual(await reader.current(), []);
  process.env.AI_PROPOSALS_ENABLED = 'true';
  const propose = () => workflow.proposals.run(story.id, 1, 'reviewer', crypto.randomUUID());
  const run = await propose();
  assert.equal(run.output.headline.text, story.headline);
  assert.equal(run.output.claims[0].citations[0].sourceId, story.sources[0].id);
  assert.deepEqual(await reader.current(), []);
  await workflow.decide(story.id, 'reviewer', crypto.randomUUID(), {
    action: 'approve',
    expectedRevision: 1,
    reason: 'Verified synthetic source'
  });
  await db`update feed_outbox set dispatched_at=null`;
  assert.equal(await deliver(db), 'delivered');
  assert.equal((await reader.current())[0].story.version, 2);
  assert.equal((await workflow.history(story.id)).length, 1);
  await due();
  assert.equal(await poll(db, () => feed('Changed')), 'processed');
  assert.equal((await db`select * from source_items`).length, 1);
  assert.equal((await db`select * from source_revisions`).length, 2);
  await db`update sources set allow_headline=false`;
  assert.equal(await deliver(db), 'quarantined');
  assert.deepEqual(await reader.current(), []);
  console.log('Replay, validators, deduplication, review, approval and revocation passed');
} finally {
  await db.end();
  await admin`drop schema ${admin(schema)} cascade`;
  await admin.end();
}
