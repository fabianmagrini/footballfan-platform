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
// A concurrent writer waits on the queued row and re-enqueues after delivery.
export function deliverRanks(db: postgres.Sql) {
  return db.begin(async (tx) => {
    const events = await tx<
      { story_id: string }[]
    >`select story_id from rank_events order by queued,story_id limit 50 for update skip locked`;
    if (!events.length) return 0;
    const ids = events.map((row) => row.story_id);
    await tx`insert into discussion_rank(story_id,contributors,voters,burst,latest)
 select e.story_id,c.n,v.n,coalesce(v.burst,false),greatest(c.latest,v.latest)
 from rank_events e
 cross join lateral (select count(distinct user_id) n,max(created_at) latest from comments where story_id=e.story_id and not hidden) c
 cross join lateral (select count(*) n,max(created_at) latest,bool_or(created_at-previous<=interval '60 seconds') burst
 from (select created_at,lag(created_at,7) over(order by created_at) previous from votes where story_id=e.story_id) arrivals) v
 where e.story_id in ${tx(ids)}
 on conflict(story_id) do update set contributors=excluded.contributors,voters=excluded.voters,burst=excluded.burst,latest=excluded.latest,computed=now()`;
    await tx`delete from rank_events where story_id in ${tx(ids)}`;
    await tx`update reader_version set token=gen_random_uuid() where singleton`;
    return ids.length;
  });
}
