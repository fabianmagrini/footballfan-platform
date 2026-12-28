import type postgres from 'postgres';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { ForbiddenException } from '@nestjs/common';
import { operatingProfile } from '@footballfan/contracts/profiles';
export const namespace = 'urn:footballfan:account';
export const digest = (value: string) => createHash('sha256').update(value).digest('hex');
const recipient = (token: string, email: string) =>
  digest(token + '|' + email.trim().toLowerCase());
export const actorHash = (issuer: string, subject: string) =>
  digest(JSON.stringify([issuer, subject]));

// Only the operator can insert both an invitation and a pending seat.
export async function invite(db: postgres.Sql, profile: string, email: string, owner: string) {
  const token = randomBytes(32).toString('base64url'),
    account = randomUUID();
  await db.begin(async (tx) => {
    await tx`insert into identity_invites(digest,recipient,profile,account_id,expires_at,approved_by)
 values(${digest(token)},${recipient(digest(token), email)},${profile},${account},now()+interval '24 hours',${owner})`;
    await tx`insert into profile_members(profile,subject_hash,approved_by) values(${profile},${actorHash(namespace, account)},${owner})`;
  });
  return token;
}
export class Admission {
  constructor(
    readonly db: postgres.Sql,
    readonly profile: string
  ) {}
  async actor(user: string) {
    const [account] = await this.db<
      { issuer: string; subject: string }[]
    >`select issuer,subject from actor_links where user_id=${user} and profile=${this.profile} and suspended_at is null`;
    if (!account) throw new ForbiddenException();
    const hash = actorHash(account.issuer, account.subject);
    const [seat] = await this
      .db`select 1 from profile_members where profile=${this.profile} and subject_hash=${hash} and activated_at is not null and revoked_at is null and not exists(select 1 from closed_accounts where subject_hash=${hash})`;
    if (!seat) throw new ForbiddenException();
    return { ...account, hash };
  }
  async role(user: string, area: 'reader' | 'community' | 'editorial') {
    const account = await this.actor(user);
    const grants = await this.db<
      { role: 'moderator' | 'editor' | 'administrator'; approved: Date }[]
    >`select role,approved_at as approved from identity_grants where profile=${this.profile} and subject_hash=${account.hash} and revoked_at is null`;
    const eligible = grants.filter((g) =>
      area === 'community' ? g.role === 'moderator' : area === 'editorial' && g.role !== 'moderator'
    );
    if (eligible.length > 1 || (!eligible.length && area === 'editorial'))
      throw new ForbiddenException();
    return {
      ...account,
      role: eligible[0]?.role ?? ('contributor' as const),
      approved: eligible[0]?.approved,
      staff: grants.length > 0
    };
  }
  async eligible(key: string, email: string, verified: boolean) {
    if (!verified || !/^[0-9a-f]{64}$/.test(key)) return false;
    const [row] = await this
      .db`select 1 from identity_invites where profile=${this.profile} and digest=${key} and recipient=${recipient(key, email)} and expires_at>now() and revoked_at is null and redeemed_at is null`;
    return !!row;
  }
  async redeem(key: string, email: string, user: string) {
    const profile = this.profile;
    await this.db.begin(async (tx) => {
      const [row] = await tx<
        { account_id: string }[]
      >`update identity_invites set redeemed_at=now() where digest=${key} and profile=${profile} and recipient=${recipient(key, email)} and expires_at>now() and revoked_at is null and redeemed_at is null returning account_id`;
      if (!row) throw new ForbiddenException();
      const hash = actorHash(namespace, row.account_id);
      const [seat] =
        await tx`select 1 from profile_members where subject_hash=${hash} and profile=${profile} and revoked_at is null and activated_at is null for update`;
      if (!seat) throw new ForbiddenException();
      await tx`select pg_advisory_xact_lock(5445221)`;
      const [used] = await tx<
        { n: number }[]
      >`select count(*)::int n from profile_members where profile=${profile} and revoked_at is null and activated_at is not null`;
      if (!used || used.n >= operatingProfile(profile).members) throw new ForbiddenException();
      await tx`insert into actor_links(profile,user_id,issuer,subject) values(${profile},${user},${namespace},${row.account_id})`;
      await tx`update profile_members set activated_at=now() where profile=${profile} and subject_hash=${hash}`;
    });
  }
}
