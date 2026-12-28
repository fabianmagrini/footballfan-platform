import { it, expect } from 'vitest';
import postgres from 'postgres';
import { migrate } from '../db/migrate.js';
const url = process.env.TEST_DATABASE_URL;
it.skipIf(!url)('migrates once and prevents actor collision', async () => {
  const schema = 'link_' + crypto.randomUUID().replaceAll('-', '');
  const db = postgres(url!, { connection: { search_path: schema }, onnotice: () => {} });
  try {
    await db`create schema ${db(schema)}`;
    await migrate(db);
    await migrate(db);
    expect(await db`select * from ${db(schema + '_identity')}.session`).toHaveLength(0);
    const bind = (id: string) =>
      db`insert into actor_links(profile,user_id,issuer,subject) values('personal',${id},'legacy','member')`;
    await bind('first');
    await expect(bind('second')).rejects.toThrow();
  } finally {
    await db`drop schema if exists ${db(schema + '_identity')} cascade`;
    await db`drop schema if exists ${db(schema)} cascade`;
    await db.end();
  }
});
