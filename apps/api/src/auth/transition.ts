import type postgres from 'postgres';
import { actorHash } from './admission.js';
type Binding = { issuer: string; subject: string; user: string };
// Offline only. The operator has verified both identities independently.
export async function rehearse(db: postgres.Sql, profile: string, bindings: Binding[]) {
  const rollback = new Error('rehearsal');
  const inventory: Record<string, number> = {};
  try {
    await db.begin('isolation level serializable', async (tx) => {
      const snapshot = async () => {
        const result: Record<string, string> = {};
        for (const table of [
          'profile_members',
          'closed_accounts',
          'identity_grants',
          'suggestions',
          'votes',
          'comments',
          'reports',
          'moderation_actions',
          'sanctions',
          'follows',
          'story_revisions',
          'editorial_decisions'
        ]) {
          const [row] = await tx<
            { n: number; fingerprint: string }[]
          >`select count(*)::int n,coalesce(string_agg(md5(to_jsonb(t)::text),'' order by md5(to_jsonb(t)::text)),'') fingerprint from ${tx(table)} t`;
          if (!row) throw Error('Missing inventory');
          inventory[table] = row.n;
          result[table] = row.fingerprint;
        }
        return JSON.stringify(result);
      };
      const before = await snapshot();
      for (const { issuer, subject, user } of bindings) {
        if (!issuer || !subject || !user) throw Error('Missing binding');
        const hash = actorHash(issuer, subject);
        const [seat] =
          await tx`select 1 from profile_members where profile=${profile} and subject_hash=${hash} and activated_at is not null and revoked_at is null and not exists(select 1 from closed_accounts where subject_hash=${hash})`;
        if (!seat) throw Error('Inactive account');
        await tx`insert into actor_links(profile,user_id,issuer,subject) values(${profile},${user},${issuer},${subject}) on conflict do nothing`;
        const [exact] =
          await tx`select 1 from actor_links where profile=${profile} and user_id=${user} and issuer=${issuer} and subject=${subject} and suspended_at is null`;
        if (!exact) throw Error('Conflicting binding');
      }
      if ((await snapshot()) !== before) throw Error('Ownership changed');
      throw rollback;
    });
  } catch (error) {
    if (error !== rollback) throw error;
  }
  return inventory;
}
