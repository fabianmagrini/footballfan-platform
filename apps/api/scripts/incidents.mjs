import 'reflect-metadata';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import postgres from 'postgres';
import { migrate } from '../dist/db/migrate.js';
import { seed } from '../dist/db/seed.js';
import { metrics } from '../dist/db/operations.js';
import { SourceRegistry } from '../dist/db/registry.js';
import { PostgresStories } from '../dist/db/repository.js';
import { PublicStories } from '../dist/public-stories.js';
import { Community } from '../dist/community/community.js';
import { Workflow } from '../dist/editorial/workflow.js';
import { fixtureStory } from '../dist/fixture.js';

const url = process.env.TEST_DATABASE_URL;
assert(
  url && ['localhost', '127.0.0.1', '[::1]'].includes(new URL(url).hostname),
  'Use disposable loopback TEST_DATABASE_URL'
);
const admin = postgres(url, { onnotice: () => {} });
const id = fixtureStory.id;
async function rehearse(name, exercise) {
  const schema = 'incident_' + randomUUID().replaceAll('-', '');
  await admin`create schema ${admin(schema)}`;
  const db = postgres(url, { connection: { search_path: schema } });
  try {
    await migrate(db);
    await seed(db);
    const reader = new PublicStories(new PostgresStories(db));
    assert(await reader.byId(id));
    const start = performance.now();
    await exercise(db, reader, new Workflow(db, false));
    console.log(
      JSON.stringify({
        event: 'incident.verified',
        synthetic: true,
        name,
        elapsedMs: Math.round(performance.now() - start)
      })
    );
  } finally {
    await db.end();
    await admin`drop schema ${admin(schema)} cascade`;
  }
}
try {
  await rehearse('safety', async (db) => {
    const community = new Community(db, false);
    const comment = await community.post(
      'author',
      id,
      'Synthetic safety case',
      undefined,
      randomUUID()
    );
    await community.report('reader', id, 'safety', 'Restricted context', comment.id, randomUUID());
    assert.deepEqual((await metrics(db)).alerts, ['safety-report']);
    const [report] = await community.moderation.queue(0);
    assert.equal(report.reason, 'safety');
    await community.moderation.decide('moderator', randomUUID(), report.id, {
      action: 'hide',
      commentVersion: report.commentVersion,
      expectedActions: report.expectedActions,
      reason: 'Contain simulated exposure'
    });
    assert.equal((await community.discussion(id)).comments[0].body, null);
    assert.deepEqual((await metrics(db)).alerts, []);
    assert.equal((await community.moderation.queue(0))[0].history[0].action, 'hide');
  });
  await rehearse('withdrawal', async (db, reader, workflow) => {
    const version = await reader.readerVersion();
    await workflow.decide(id, 'editor', randomUUID(), {
      action: 'withdraw',
      expectedRevision: 1,
      reason: 'Simulated unsafe claim'
    });
    assert.notEqual(await reader.readerVersion(), version);
    assert.equal(await reader.resolve(fixtureStory.slug), undefined);
    assert.equal((await reader.published()).length, 0);
    assert.equal((await workflow.history(id))[0].action, 'withdraw');
  });
  await rehearse('source', async (db, reader) => {
    const version = await reader.readerVersion();
    await new SourceRegistry(db).disable('fixture-fa');
    assert.notEqual(await reader.readerVersion(), version);
    assert.equal((await reader.published()).length, 0);
    assert.equal((await db`select id from source_revisions`).length, 1);
  });
  await rehearse('ai', async (db, reader, workflow) => {
    process.env.AI_PROPOSALS_ENABLED = 'false';
    await assert.rejects(workflow.proposals.run(id, 1, 'editor', randomUUID()), { status: 503 });
    assert.equal((await db`select id from ai_runs`).length, 0);
    assert(await reader.byId(id));
  });
} finally {
  await admin.end();
}
