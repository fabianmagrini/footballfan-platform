import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { drill } from './drill-db.mjs';
import { fixtureStory } from '../dist/fixture.js';
import { Workflow } from '../dist/editorial/workflow.js';
import { PostgresStories } from '../dist/db/repository.js';
import { PublicStories } from '../dist/public-stories.js';
import { migrate } from '../dist/db/migrate.js';
import { deliver } from '../dist/db/delivery.js';
import { poll } from '../../worker/dist/poll.js';

const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
async function manifest(db) {
  const result = {};
  for (const {
    tablename
  } of await db`select tablename from pg_tables where schemaname='public' order by tablename`) {
    const rows = await db`select to_jsonb(t)::text as data from ${db(tablename)} t order by 1`;
    result[tablename] = hash(JSON.stringify(rows));
  }
  return result;
}
const { id } = fixtureStory;
const key = crypto.randomUUID();
const correction = {
  action: 'correct',
  expectedRevision: 1,
  headline: 'Recovered headline',
  note: 'Venue checked',
  reason: 'Synthetic drill',
  claimId: 'claim-location',
  sourceId: 'revision-fa-1'
};
let backup, checksum, expected, started, snapshotTime, incident;
await drill(async ({ db, exec }) => {
  await new Workflow(db, false).decide(id, 'editor', key, correction);
  await db`insert into votes(story_id,user_id) values(${id},'fan')`;
  await db`insert into sources(id,publisher,domain,origin_group,locale,owner_name,method,feed_url,cadence_seconds,parser_version,coverage,enabled,review_state,terms_ref,reviewed_by,reviewed_at,allow_links,allow_fetch,allow_headline)
 values('test','Synthetic','test.example','test','en','test','api','https://test.example/feed',300,'1','{}',true,'approved','synthetic','test',now(),true,true,true)`;
  assert.equal(
    await poll(db, async () => ({
      body: '{"items":[{"title":"Pending","url":"https://test.example/a"}]}'
    })),
    'processed'
  );
  await db`create extension vector`;
  await db`create table restore_vectors (embedding vector(2))`;
  await db`insert into restore_vectors values ('[3,4]')`;
  await db`create index restore_hnsw on restore_vectors using hnsw (embedding vector_l2_ops)`;
  expected = await manifest(db);
  snapshotTime = Date.now();
  backup = exec(['pg_dump', '-U', 'postgres', '-Fc', 'postgres']);
  checksum = hash(backup);
  await db`insert into votes(story_id,user_id) values(${id},'after-snapshot')`;
  incident = Date.now();
  started = performance.now();
});
// Source cluster has been stopped. Restore into a new empty cluster only.
await drill(
  async ({ db, exec }) => {
    assert.deepEqual(await manifest(db), {});
    const verify = (archive) => assert.equal(hash(archive), checksum);
    assert.throws(() => verify(backup.subarray(1)));
    verify(backup);
    exec(
      ['pg_restore', '-U', 'postgres', '--single-transaction', '--exit-on-error', '-d', 'postgres'],
      backup
    );
    assert.deepEqual(await manifest(db), expected);
    assert.equal(
      (await db`select embedding <-> '[0,0]'::vector as distance from restore_vectors`)[0].distance,
      5
    );
    assert.equal(
      (await db`select indisvalid from pg_index where indexrelid='restore_hnsw'::regclass`)[0]
        .indisvalid,
      true
    );
    await migrate(db);
    const repository = new PostgresStories(db);
    await repository.probe();
    const reader = new PublicStories(repository);
    const story = await reader.byId(id);
    assert.equal(story.headline, correction.headline);
    assert.equal(story.engagement.upvotes, 1);
    await assert.rejects(db`insert into votes(story_id,user_id) values(${id},'fan')`, {
      code: '23505'
    });
    await assert.rejects(db`delete from editorial_decisions`, /immutable/);
    const workflow = new Workflow(db, false);
    assert.equal((await workflow.decide(id, 'editor', key, correction)).version, 2);
    assert.equal((await workflow.history(id)).length, 1);
    assert.equal(await deliver(db), 'delivered');
    assert.equal(await deliver(db), 'idle');
    assert.equal((await reader.published()).length, 1);
    const recoverySeconds = (performance.now() - started) / 1000;
    const snapshotAgeSeconds = (incident - snapshotTime) / 1000;
    console.log(
      JSON.stringify({
        event: 'recovery',
        tables: Object.keys(expected).length,
        bytes: backup.length,
        snapshotAgeSeconds,
        recoverySeconds
      })
    );
    assert(snapshotAgeSeconds <= 86400 && recoverySeconds <= 14400);
  },
  { empty: true }
);
