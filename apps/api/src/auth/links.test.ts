import { rehearse } from './transition.js';
import { actorHash } from './admission.js';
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
    const id = attempts[0]?.status === 'fulfilled' ? 'one' : 'two';
    const account = await a.role(id, 'community');
    expect(account.role).toBe('contributor');
    await expect(a.role(id, 'editorial')).rejects.toThrow();
    const grant = (role: string) =>
      db`insert into identity_grants(profile,subject_hash,role,approved_by) values ('personal',${account.hash},${role},'operator')`;
    await grant('editor');
    expect((await a.role(id, 'editorial')).role).toBe('editor');
    expect((await a.role(id, 'community')).role).toBe('contributor');
    await grant('administrator');
    await expect(a.role(id, 'editorial')).rejects.toThrow();
    await grant('moderator');
    expect((await a.role(id, 'community')).role).toBe('moderator');
    expect((await a.role(id, 'reader')).role).toBe('contributor');
    await db`update identity_grants set revoked_at=now()`;
    await expect(a.role(id, 'editorial')).rejects.toThrow();
    await db`insert into closed_accounts(subject_hash) values(${account.hash})`;
    await expect(a.actor(id)).rejects.toThrow();
    const stale = digest(await invite(db, 'personal', email, 'operator'));
    await db`update identity_invites set expires_at=now()`;
    await expect(a.redeem(stale, email, 'third')).rejects.toThrow();
    const legacy = { issuer: 'legacy', subject: 'member', user: 'first' };
    expect((await rehearse(db, 'personal', [])).votes).toBe(0);
    await db`insert into profile_members(profile,subject_hash,activated_at,approved_by) values('personal',${actorHash('legacy', 'member')},now(),'operator')`;
    await db`insert into follows(actor,interest,frequency) values('legacy','club','major')`;
    expect((await rehearse(db, 'personal', [legacy, legacy])).follows).toBe(1);
    await expect(
      rehearse(db, 'personal', [legacy, { ...legacy, user: 'second' }])
    ).rejects.toThrow();
    await bind('first');
    await expect(bind('second')).rejects.toThrow();
  } finally {
    await db`drop schema if exists ${db(schema + '_identity')} cascade`;
    await db`drop schema if exists ${db(schema)} cascade`;
    await db.end();
  }
});
