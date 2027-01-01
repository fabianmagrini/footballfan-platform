import { followsStory } from '@footballfan/contracts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { prepare } from './database.mjs';
import postgres from 'postgres';
import { stories } from './stories.mjs';
import { PublicStories } from '../../dist/public-stories.js';
import { PostgresStories } from '../../dist/db/repository.js';
test('discovery, review isolation and repeat seed', async () => {
  const db = postgres(await prepare());
  try {
    await stories(db);
    const reader = new PublicStories(new PostgresStories(db));
    const feed = await reader.published();
    assert.ok(feed.length >= 6);
    const cup = feed.find((s) => s.slug === 'cup-night');
    for (const interest of ['harbour-fc', 'coast-united']) {
      const choice = { interest, frequency: 'major' };
      assert.ok(followsStory(cup, [choice]));
      assert.ok(!followsStory(cup, [choice, { interest: 'southern-cup', frequency: 'mute' }]));
    }
    assert.ok(
      !followsStory(
        feed.find((s) => s.slug === 'coast-loan'),
        [{ interest: 'coast-united', frequency: 'major' }]
      )
    );
    assert.ok(
      (await reader.published(undefined, false, 'Coast United')).some((s) => s.id === cup.id)
    );

    assert.ok((await reader.published(undefined, false, 'Harbour')).length >= 2);
    assert.ok(feed.some((s) => s.evidenceStatus === 'speculative' && s.timeline.length === 2));
    const [pending] = await db`select state from stories where slug='valley-coach'`;
    if (pending.state === 'REVIEW_REQUIRED')
      assert.equal(await reader.byId('valley-coach'), undefined);
    assert.deepEqual(await new PublicStories(new PostgresStories(db, true)).published(), []);
  } finally {
    await db.end();
  }
});
