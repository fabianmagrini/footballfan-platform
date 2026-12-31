import { operatingProfile } from '@footballfan/contracts/profiles';
import type postgres from 'postgres';
import { HttpException } from '@nestjs/common';
export async function charge(db: postgres.Sql, actor: string, bucket: string) {
  const allowed =
    await db`insert into account_limits(actor,bucket,started,used) values(${actor},${bucket},now(),1)
 on conflict(actor,bucket) do update set
 started=case when account_limits.started<=now()-interval '1 minute' then now() else account_limits.started end,
 used=case when account_limits.started<=now()-interval '1 minute' then 1 else account_limits.used+1 end
 where account_limits.used<30 or account_limits.started<=now()-interval '1 minute' returning used`;
  if (!allowed.length) throw new HttpException('Account limit', 429);
}
export function liveRanks() {
  return operatingProfile(process.env.FF_PROFILE).name === 'personal';
}

// Keep the version change in the same transaction as the engagement change.
export async function invalidateDiscussion(tx: postgres.TransactionSql) {
  if (!liveRanks()) return;
  const result = await tx`update reader_version set token=gen_random_uuid() where singleton`;
  if (result.count !== 1) throw Error('Missing reader version');
}

// Correlate against the outer story s. Keep batch, Personal and moderator thresholds identical.
export function voteActivity(sql: postgres.ISql) {
  return sql`select count(*)::int voters,max(created_at) latest,coalesce(bool_or(created_at-previous<=interval '60 seconds'),false) burst
 from (select created_at,lag(created_at,7) over(order by created_at) previous from votes where story_id=s.id) arrivals`;
}
export function activity(sql: postgres.ISql) {
  return sql`select c.contributors,v.voters,v.burst,greatest(c.latest,v.latest) latest
 from (select count(distinct user_id) contributors,max(created_at) latest from comments where story_id=s.id and not hidden) c
 cross join (${voteActivity(sql)}) v`;
}

// A concurrent writer waits on the queued row and re-enqueues after delivery.
export function deliverRanks(db: postgres.Sql) {
  return db.begin(async (tx) => {
    const events = await tx<
      { story_id: string }[]
    >`select story_id from rank_events order by queued,story_id limit 50 for update skip locked`;
    if (!events.length) return 0;
    const ids = events.map((row) => row.story_id);
    await tx`insert into discussion_rank(story_id,contributors,voters,burst,latest)
 select s.id,a.contributors,a.voters,a.burst,a.latest
 from (select story_id id from rank_events) s cross join lateral (${activity(tx)}) a
 where s.id in ${tx(ids)}
 on conflict(story_id) do update set contributors=excluded.contributors,voters=excluded.voters,burst=excluded.burst,latest=excluded.latest,computed=now()`;
    await tx`delete from rank_events where story_id in ${tx(ids)}`;
    await tx`update reader_version set token=gen_random_uuid() where singleton`;
    return ids.length;
  });
}
