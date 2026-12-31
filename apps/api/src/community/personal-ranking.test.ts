import { voteBursts } from '@footballfan/contracts';
import { Community } from './community.js';
import { it, expect, vi } from 'vitest';
import postgres from 'postgres';
import { migrate } from '../db/migrate.js';
import { seed } from '../db/seed.js';
import { fixtureStory } from '../fixture.js';
import { PostgresStories } from '../db/repository.js';
import { PublicStories } from '../public-stories.js';
import { AppController } from '../app.controller.js';
import { deliverRanks } from './ranking.js';

const url = process.env.TEST_DATABASE_URL;
const id = fixtureStory.id;
async function isolated(run: (db: postgres.Sql) => Promise<void>) {
  const schema = 'ranking_' + crypto.randomUUID().replaceAll('-', '');
  const db = postgres(url!, { connection: { search_path: schema }, onnotice: () => {} });
  try {
    vi.stubEnv('FF_PROFILE', 'personal');
    await db`create schema ${db(schema)}`;
    await migrate(db);
    await seed(db);
    await db`insert into stories(id,slug,state) values('another','another','PUBLISHED')`;
    await db`insert into story_revisions select 'another',1,material_at,body,support,approved_by,approved_at from story_revisions where story_id=${id}`;
    await db`insert into revision_sources select 'another',1,position,revision_id,role from revision_sources where story_id=${id}`;
    await db`update stories set current_version=1 where id='another'`;
    await run(db);
  } finally {
    vi.unstubAllEnvs();
    try {
      await db`drop schema if exists ${db(schema)} cascade`;
    } finally {
      await db.end();
    }
  }
}
it.skipIf(!url)(
  'Personal Discussed ranks current activity without draining or trusting cached scores',
  () =>
    isolated(async (db) => {
      const repo = new PostgresStories(db);
      const api = new AppController(new PublicStories(repo));
      const first = async () => (await api.feed('discussed')).stories[0]?.id;
      const score = async () =>
        (await repo.current(undefined, undefined, true)).find((r) => r.story.id === id)
          ?.discussionScore;
      expect(await first()).toBe('another');
      await db`insert into discussion_rank(story_id,contributors,voters,burst,latest) values('another',999,100,false,now())`;
      await db`insert into comments(id,story_id,user_id,body) values(gen_random_uuid(),${id},'a','one'),(gen_random_uuid(),${id},'a','two'),(gen_random_uuid(),${id},'b','three')`;
      expect(await first()).toBe(id);
      expect(await score()).toBeCloseTo(2 * Math.log(3), 3);
      await db`update comments set hidden=true where user_id='b'`;
      expect(await score()).toBeCloseTo(2 * Math.log(2), 3);
      await db`update comments set created_at=now()-interval '1 day'`;
      expect(await score()).toBeCloseTo(Math.log(2), 3);
      expect((await db`select story_id from rank_events`).length).toBe(1);
      for (const profile of ['local', 'beta', 'production']) {
        vi.stubEnv('FF_PROFILE', profile);
        expect(await first()).toBe('another');
      }
      await deliverRanks(db);
      expect(await score()).toBeCloseTo(Math.log(2), 3);
      vi.stubEnv('FF_PROFILE', 'personal');
      await db`update stories set state='ARCHIVED' where id=${id}`;
      expect(await first()).toBe('another');
    })
);

it.skipIf(!url)(
  'burst detection and score cap agree on the 60-second boundary without worker delivery',
  () =>
    isolated(async (db) => {
      const community = new Community(db, false);
      const repo = new PostgresStories(db);
      const score = async () =>
        (await repo.current(undefined, undefined, true)).find((r) => r.story.id === id)
          ?.discussionScore;
      await db`insert into votes(story_id,user_id,created_at) select ${id},'user-'||i,now()-case when i=1 then interval '60 seconds' else interval '0 seconds' end from generate_series(1,8) i`;
      expect(voteBursts.parse(JSON.parse(JSON.stringify(await community.bursts())))).toMatchObject([
        { storyId: id, voters: 8 }
      ]);
      expect(await score()).toBeCloseTo(Math.log(8), 3);
      await deliverRanks(db);
      await db`update votes set created_at=created_at-interval '1 millisecond' where user_id='user-1'`;
      expect(await community.bursts()).toHaveLength(0);
      expect(await score()).toBeCloseTo(Math.log(9), 3);
      vi.stubEnv('FF_PROFILE', 'beta');
      expect(await community.bursts()).toHaveLength(1);
      vi.stubEnv('FF_PROFILE', 'personal');
      await db`delete from votes`;
      expect(await score()).toBe(0);
      expect(await community.bursts()).toHaveLength(0);
    })
);

it.skipIf(!url)(
  'commits reader invalidation with votes, moderation and account closure, excluding replays',
  () =>
    isolated(async (db) => {
      const community = new Community(db, false);
      const reader = new PostgresStories(db);
      const version = () => reader.readerVersion();
      const first = async () => (await new PublicStories(reader).published(undefined, true))[0]?.id;
      const token = await version();
      const key = crypto.randomUUID();
      await community.vote('member', id, true, key);
      const voted = await version();
      expect(voted).not.toBe(token);
      expect(await first()).toBe(id);
      await community.vote('member', id, true, key);
      await community.vote('member', id, true, crypto.randomUUID());
      await community.vote('member', id);
      expect(await version()).toBe(voted);
      await community.vote('member', id, false, crypto.randomUUID());
      expect(await first()).toBe('another');
      const removed = await version();
      expect(removed).not.toBe(voted);
      const comment = await community.post(
        'member',
        id,
        'Test comment',
        undefined,
        crypto.randomUUID()
      );
      const posted = await version();
      expect(posted).not.toBe(removed);
      expect(await first()).toBe(id);
      const report = crypto.randomUUID();
      await db`insert into reports(id,actor,story_id,comment_id,reason,detail) values(${report},'reviewer',${id},${comment.id},'safety','fixture')`;
      await community.moderation.decide('mod', crypto.randomUUID(), report, {
        action: 'hide',
        reason: 'pending review',
        commentVersion: 1,
        expectedActions: 0
      });
      const hidden = await version();
      expect(hidden).not.toBe(posted);
      expect(await first()).toBe('another');
      await community.moderation.decide('mod', crypto.randomUUID(), report, {
        action: 'restore',
        reason: 'review complete',
        commentVersion: 2,
        expectedActions: 1
      });
      const restored = await version();
      expect(restored).not.toBe(hidden);
      expect(await first()).toBe(id);
      await community.close('member', crypto.randomUUID());
      expect(await version()).not.toBe(restored);
      expect(await first()).toBe('another');
    })
);
it.skipIf(!url)(
  'rolls back engagement on invalidation failure and preserves batch profile invalidation',
  () =>
    isolated(async (db) => {
      const community = new Community(db, false);
      await db`delete from reader_version`;
      await expect(community.vote('member', id, true, crypto.randomUUID())).rejects.toThrow(
        'Missing reader version'
      );
      expect(await db`select from votes`).toHaveLength(0);
      expect(await db`select from rank_events`).toHaveLength(0);
      await db`insert into reader_version default values`;
      vi.stubEnv('FF_PROFILE', 'beta');
      const reader = new PostgresStories(db);
      const initial = await reader.readerVersion();
      await community.vote('member', id, true, crypto.randomUUID());
      expect(await reader.readerVersion()).toBe(initial);
      await deliverRanks(db);
      expect(await reader.readerVersion()).not.toBe(initial);
    })
);

it.skipIf(!url)(
  'a separate read-only client sees concurrent Personal votes before any batch runs',
  () =>
    isolated(async (db) => {
      const [row] = await db<{ name: string }[]>`select current_schema() as name`;
      const reader = postgres(url!, {
        max: 1,
        connection: { search_path: row!.name, default_transaction_read_only: true }
      });
      const community = new Community(db, false);
      const repo = new PostgresStories(reader);
      const api = new AppController(new PublicStories(repo));
      try {
        community.onModuleInit();
        const start = await repo.readerVersion();
        const before = await api.feed('discussed');
        await Promise.all(
          Array.from({ length: 10 }, (_, i) =>
            community.vote('member-' + i, id, true, crypto.randomUUID())
          )
        );
        const changed = await repo.readerVersion();
        expect(changed).not.toBe(start);
        const after = await api.feed('discussed');
        expect(after.snapshotId).not.toBe(before.snapshotId);
        expect(after.stories[0]).toMatchObject({
          id,
          engagement: { upvotes: 10, commentCount: 0 }
        });
        expect(JSON.stringify(after)).not.toMatch(/member-|discussionScore|contributors|burst/);
        expect(await repo.readerVersion()).toBe(changed);
        expect(await reader`select from discussion_rank`).toHaveLength(0);
        expect(await reader`select from rank_events`).toHaveLength(1);
        await db`update sources set enabled=false`;
        expect((await api.feed('discussed')).stories).toEqual([]);
      } finally {
        await reader.end();
      }
    })
);
