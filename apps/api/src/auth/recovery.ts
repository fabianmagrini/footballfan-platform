import type { Pool } from 'pg';
import type postgres from 'postgres';
import { actorHash } from './admission.js';
import { randomBytes } from 'node:crypto';
import { digest } from './admission.js';
// Operator tools only. Suspension commits before identity cleanup.
export async function suspend(db: postgres.Sql, profile: string, user: string) {
  await db.begin(async (tx) => {
    const [row] = await tx<
      { issuer: string; subject: string }[]
    >`update actor_links set suspended_at=now() where profile=${profile} and user_id=${user} returning issuer,subject`;
    if (!row) throw Error('Unknown identity');
    const hash = actorHash(row.issuer, row.subject);
    await tx`update identity_grants set revoked_at=now() where profile=${profile} and subject_hash=${hash} and revoked_at is null`;
    await tx`delete from browser_sessions where profile=${profile} and issuer=${row.issuer} and subject=${row.subject}`;
    await tx`delete from factor_setup where user_id=${user}`;
  });
}
export async function ticketFor(db: postgres.Sql, user: string, operator: string) {
  const token = randomBytes(32).toString('base64url');
  await db`insert into factor_setup(user_id,digest,expires_at,approved_by) values(${user},${digest(token)},now()+interval '5 minutes',${operator})
 on conflict(user_id) do update set digest=excluded.digest,expires_at=excluded.expires_at,approved_by=excluded.approved_by,parent_id=null`;
  return token;
}

export async function resetFactor(db: postgres.Sql, profile: string, user: string, pool: Pool) {
  await suspend(db, profile, user);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('delete from "session" where "userId"=$1', [user]);
    await client.query('delete from "twoFactor" where "userId"=$1', [user]);
    const result = await client.query('update "user" set "twoFactorEnabled"=false where id=$1', [
      user
    ]);
    if (result.rowCount !== 1) throw Error('Unknown identity');
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

// Operator only. Read both namespaces at one statement snapshot. Never fetch
// credentials, ticket digests, seeds, session tokens or personal identifiers.
export async function securitySnapshot(db: postgres.Sql, profile: string, user: string) {
  const [namespace] = await db<{ name: string }[]>`select current_schema() as name`;
  if (!namespace?.name) throw Error('Missing application schema');
  const app = namespace.name;
  const identity = app === 'public' ? 'ff_identity' : app + '_identity';
  const [row] = await db<
    {
      factor: 'enabled' | 'pending' | 'absent' | 'inconsistent';
      ticket: 'absent' | 'expired' | 'claimed' | 'unused';
      parents: number;
      scoped: number;
      suspended: boolean;
    }[]
  >`
    select case
      when u."twoFactorEnabled" is true and f.verified is true then 'enabled'
      when u."twoFactorEnabled" is not true and f.id is null then 'absent'
      when u."twoFactorEnabled" is not true and f.verified is false then 'pending'
      else 'inconsistent' end as factor,
    case when t.user_id is null then 'absent'
      when t.expires_at<=now() then 'expired'
      when t.parent_id is null then 'unused' else 'claimed' end as ticket,
    a.suspended_at is not null as suspended,
    (select count(*)::int from ${db(identity + '.session')} s where s."userId"=a.user_id) as parents,
    (select count(*)::int from ${db(app + '.browser_sessions')} b where
      b.profile=a.profile and b.issuer=a.issuer and b.subject=a.subject) as scoped
    from ${db(app + '.actor_links')} a
    join ${db(identity + '.user')} u on u.id=a.user_id
    left join ${db(identity + '.twoFactor')} f on f."userId"=a.user_id
    left join ${db(app + '.factor_setup')} t on t.user_id=a.user_id
    where a.profile=${profile} and a.user_id=${user}`;
  if (!row) throw Error('Unknown identity');
  return row;
}
