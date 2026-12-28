import { it, expect } from 'vitest';
import { Admission, invite, digest } from './admission.js';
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
    const email = 'friend@example.org';
    const a = new Admission(db, 'personal');
    const key = digest(await invite(db, 'personal', email, 'operator'));
    expect(await a.eligible(key, email, false)).toBe(false);
    expect(await a.eligible(key, 'other@example.org', true)).toBe(false);
    expect(await a.eligible(key, email, true)).toBe(true);
    const attempts = await Promise.allSettled(['one', 'two'].map((id) => a.redeem(key, email, id)));
    expect(attempts.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(await a.eligible(key, email, true)).toBe(false);
    const stale = digest(await invite(db, 'personal', email, 'operator'));
    await db`update identity_invites set expires_at=now()`;
    await expect(a.redeem(stale, email, 'third')).rejects.toThrow();
    await bind('first');
    await expect(bind('second')).rejects.toThrow();
  } finally {
    await db`drop schema if exists ${db(schema + '_identity')} cascade`;
    await db`drop schema if exists ${db(schema)} cascade`;
    await db.end();
  }
});
