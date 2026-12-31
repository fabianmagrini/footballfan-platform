import { metrics } from './operations.js';
import { PostgresStories } from './repository.js';
import { PublicStories } from '../public-stories.js';
import { AppController } from '../app.controller.js';
import { fixtureStory } from '../fixture.js';
import { SourceRegistry } from './registry.js';
import { seed } from './seed.js';
import { it, expect } from 'vitest';
import postgres from 'postgres';
import { migrate, migrations } from './migrate.js';
const url = process.env.TEST_DATABASE_URL;
if (process.env.REQUIRE_DB_TESTS && !url) throw Error('TEST_DATABASE_URL required');
it.skipIf(!url)('migrates and protects reader history', async () => {
  const schema = 'reader_' + crypto.randomUUID().replaceAll('-', '');
  const admin = postgres(url!, { onnotice: () => {} });
  const connect = () => postgres(url!, { connection: { search_path: schema }, onnotice: () => {} });
  let db = connect();
  await admin`create schema ${admin(schema)}`;
  try {
    await Promise.all([migrate(db), migrate(db)]);
    expect(
      (await db<{ version: number }[]>`select version from reader_migrations order by version`).map(
        (row) => row.version
      )
    ).toEqual(migrations.map(([version]) => version));
    await db`insert into stories(id,slug) values('test','test')`;
    await db`insert into story_revisions(story_id,version,material_at,body,support) values('test',1,now(),'{}','[]'),('test',2,now(),'{}','[]')`;
    await db`update stories set current_version=2`;
    await expect(db`update stories set current_version=1`).rejects.toThrow('regression');
    await expect(db`update stories set current_version=3`).rejects.toThrow(/foreign key/);
    await expect(db`delete from story_revisions`).rejects.toThrow('immutable');
    await expect(db`update story_revisions set body='{}'`).rejects.toThrow('immutable');
    await db.end();
    db = connect();
    expect(await db`select * from story_revisions`).toHaveLength(2);
    const registry = new SourceRegistry(db);
    const input = {
      id: 'test',
      publisher: 'Test',
      domain: 'example.org',
      originGroup: 'test',
      locale: 'en',
      owner: 'fixtures',
      method: 'rss' as const,
      feedUrl: 'https://example.org/feed',
      cadenceSeconds: 300,
      parserVersion: '1',
      coverage: ['test']
    };
    await expect(
      registry.register({ ...input, feedUrl: 'https://other.example/feed' })
    ).rejects.toThrow();
    await registry.register(input);
    await expect(db`update sources set enabled=true where id='test'`).rejects.toThrow(
      /check constraint/
    );
    expect(await registry.fetchable()).toHaveLength(0);
    await db`update sources set enabled=true,allow_links=true,allow_fetch=true,review_state='approved',reviewed_at=now(),reviewed_by='test',terms_ref='synthetic' where id='test'`;
    expect(await registry.fetchable()).toHaveLength(0);
    await db`update sources set allow_headline=true where id='test'`;
    expect(await registry.fetchable()).toHaveLength(1);
    await registry.disable('test');
    await Promise.all([seed(db), seed(db)]);
    expect(await registry.fetchable()).toHaveLength(0);
    expect(await db`select * from source_revisions`).toHaveLength(1);
    await expect(db`delete from source_revisions`).rejects.toThrow('immutable');
    await db.end();
    db = connect();
    const storage = new PostgresStories(db);
    await storage.probe();
    for (const version of [10, 11, 12, 13, 14, 15, 16, 17]) {
      await db`delete from reader_migrations where version=${version}`;
      await expect(storage.probe()).rejects.toThrow('Missing migration');
      await db`insert into reader_migrations(version) values(${version})`;
    }
    const token = await storage.readerVersion();
    await expect(
      db.begin(async (tx) => {
        await tx`update stories set state='WITHDRAWN' where id=${fixtureStory.id}`;
        expect(await storage.readerVersion()).toBe(token);
        throw Error('rollback');
      })
    ).rejects.toThrow('rollback');
    expect(await storage.readerVersion()).toBe(token);
    await db`update sources set owner_name='private'`;
    expect(await storage.readerVersion()).toBe(token);
    expect((await metrics(db)).alerts).toEqual([]);
    await db`insert into reports(id,actor,story_id,reason,detail) values(${crypto.randomUUID()},'private',${fixtureStory.id},'safety','sensitive')`;
    const snapshot = await metrics(db);
    expect(snapshot.alerts).toEqual(['safety-report']);
    expect(JSON.stringify(snapshot)).not.toMatch(/sensitive|private/);
    const api = new AppController(new PublicStories(new PostgresStories(db)));
    const seeded = { ...fixtureStory, engagement: { upvotes: 0, commentCount: 0 } };
    expect((await api.feed()).stories).toEqual([seeded]);
    expect((await api.search('squad')).stories).toEqual([seeded]);
    await expect(
      db`insert into revision_sources values(${fixtureStory.id},1,1,'revision-fa-1','context')`
    ).rejects.toThrow('immutable revision links');
    expect((await api.timeline(fixtureStory.id)).events).toEqual(fixtureStory.timeline);
    expect(await api.story(fixtureStory.slug)).toEqual(seeded);
    expect(await new PostgresStories(db, true).current()).toEqual([]);
    await db`update sources set allow_summary=false where id='fixture-fa'`;
    expect((await api.feed()).stories).toEqual([]);
    expect((await api.search('squad')).stories).toEqual([]);
    expect(await storage.readerVersion()).not.toBe(token);
    await db`update sources set allow_summary=true where id='fixture-fa'`;
    await db`update stories set state='WITHDRAWN' where id=${fixtureStory.id}`;
    await expect(api.story(fixtureStory.id)).rejects.toThrow('Story not found');
    await db`update stories set state='PUBLISHED' where id=${fixtureStory.id}`;
    await new SourceRegistry(db).disable('fixture-fa');
    await seed(db);
    expect((await api.feed()).stories).toEqual([]);
    expect((await api.search('squad')).stories).toEqual([]);
    await expect(api.timeline(fixtureStory.id)).rejects.toThrow('Story not found');
    await expect(api.story(fixtureStory.slug)).rejects.toThrow('Story not found');
  } finally {
    await db.end();
    await admin`drop schema ${admin(schema)} cascade`;
    await admin.end();
  }
});
