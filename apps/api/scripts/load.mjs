import 'reflect-metadata';
import assert from 'node:assert/strict';
import { Test } from '@nestjs/testing';
import { AppModule } from '../dist/app.module.js';
import { StoryRepository } from '../dist/story.repository.js';
import { PostgresStories } from '../dist/db/repository.js';
import { fixtureStory } from '../dist/fixture.js';
import { poll } from '../../worker/dist/poll.js';
import { deliver } from '../dist/db/delivery.js';
import { drill } from './drill-db.mjs';
import { metrics } from '../dist/db/operations.js';

async function parallel(count, concurrency, fn) {
  let cursor = 0;
  const jobs = await Promise.allSettled(
    Array.from({ length: concurrency }, async () => {
      while (cursor < count) await fn(cursor++);
    })
  );
  for (const job of jobs) if (job.status === 'rejected') throw job.reason;
}
await drill(async ({ db }) => {
  await db`insert into sources(id,publisher,domain,origin_group,locale,owner_name,method,feed_url,cadence_seconds,parser_version,coverage,enabled,review_state,terms_ref,reviewed_by,reviewed_at,allow_links,allow_fetch,allow_headline)
 select 'load-'||n,'Synthetic','load.example','load','en','test','api','https://load.example/'||n,3600,'1','{}',true,'approved','synthetic','test',now(),true,true,true from generate_series(1,200) n`;
  const started = performance.now();
  await parallel(200, 4, async () => {
    const result = await poll(db, async (source) => ({
      body: JSON.stringify({
        items: Array.from({ length: 50 }, (_, i) => ({
          url: source.feed_url + '/' + i,
          title: 'Fixture ' + i
        }))
      })
    }));
    assert.equal(result, 'processed');
  });
  assert.equal((await metrics(db)).pending, 10000);
  // Isolate all Nest providers from configured deployment databases.
  for (const name of ['DATABASE_URL', 'EDITOR_DATABASE_URL', 'COMMUNITY_DATABASE_URL'])
    delete process.env[name];
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(StoryRepository)
    .useValue(new PostgresStories(db))
    .compile();
  const app = module.createNestApplication();
  try {
    await app.listen(0, '127.0.0.1');
    const base = (await app.getUrl()) + '/api/v1/';
    const times = { feed: [], story: [] };
    const readStart = performance.now();
    let elapsed;
    const jobs = await Promise.allSettled([
      parallel(10000, 4, async () => assert.equal(await deliver(db), 'delivered')),
      parallel(2000, 8, async (i) => {
        const type = i % 2 ? 'feed' : 'story';
        const start = performance.now();
        const res = await fetch(base + (i % 2 ? 'feed' : 'stories/' + fixtureStory.id), {
          signal: AbortSignal.timeout(5000)
        });
        assert.equal(res.status, 200);
        const data = await res.json();
        if (i % 2)
          assert.deepEqual(
            data.stories.map((s) => s.id),
            [fixtureStory.id]
          );
        else assert.equal(data.id, fixtureStory.id);
        times[type].push(performance.now() - start);
      }).then(() => {
        elapsed = performance.now() - readStart;
      })
    ]);
    for (const job of jobs) if (job.status === 'rejected') throw job.reason;
    const snapshot = await metrics(db);
    assert.equal(snapshot.pending, 0);
    assert.equal(snapshot.editorial_pending, 10000);
    assert.deepEqual(snapshot.alerts, []);
    const p95 = {};
    for (const [name, list] of Object.entries(times)) {
      assert.equal(list.length, 1000);
      p95[name] = list.sort((a, b) => a - b)[949];
    }
    const totalSeconds = (performance.now() - started) / 1000;
    console.log(
      JSON.stringify({
        event: 'load',
        sources: 200,
        delivered: 10000,
        concurrency: 8,
        reads: 2000,
        readsPerSecond: 2000000 / elapsed,
        p95Ms: p95,
        totalSeconds
      })
    );
    assert(totalSeconds < 900 && Object.values(p95).every((ms) => ms < 400), 'Load gate failed');
  } finally {
    await app.close();
  }
});
