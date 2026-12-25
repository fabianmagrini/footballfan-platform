import { operatingProfile } from '@footballfan/contracts/profiles';
import type postgres from 'postgres';

interface Event {
  seq: string;
  revision_id: string;
  headline: string;
  observed_at: Date;
  source_id: string;
  policy_version: string;
}

async function enqueue(tx: postgres.TransactionSql, event: Event) {
  const id = 'feed-' + event.revision_id;
  const body = {
    headline: event.headline,
    category: 'other',
    evidenceStatus: 'reported',
    summary: [],
    entities: [],
    engagement: { upvotes: 0, commentCount: 0 },
    aiAssisted: false,
    firstSeenAt: event.observed_at.toISOString()
  };
  const created = await tx`insert into stories(id,slug,state) values(${id},${id},'REVIEW_REQUIRED')
 on conflict(id) do nothing returning id`;
  if (created.length) {
    await tx`insert into story_revisions(story_id,version,material_at,body,support)
 values(${id},1,${event.observed_at},${JSON.stringify(body)}::text::jsonb,'[]')`;
    await tx`insert into revision_sources values(${id},1,0,${event.revision_id},'origin')`;
    await tx`update stories set current_version=1 where id=${id}`;
  } else if (
    !(
      await tx`select 1 from revision_sources where story_id=${id} and version=1 and revision_id=${event.revision_id}`
    ).length
  )
    throw Error('Conflicting candidate');
  await tx`update feed_outbox set dispatched_at=now() where seq=${event.seq}`;
}

export async function deliver(db: postgres.Sql) {
  const policy = operatingProfile(process.env.FF_PROFILE);
  return db.begin(async (tx) => {
    const [event] = await tx<Event[]>`select f.*,o.observed_at,i.source_id from feed_outbox f
 join source_revisions o on o.id=f.revision_id join source_items i on i.id=o.item_id
 where f.dispatched_at is null and f.dead_at is null and f.due_at<=now()
 order by f.seq limit 1 for update of f skip locked`;
    if (!event) return 'idle';
    const permitted = await tx`select id from pollable_sources where id=${event.source_id}
 and policy_version=${event.policy_version} for share`;
    if (!permitted.length) {
      await tx`update feed_outbox set dead_at=now() where seq=${event.seq}`;
      return 'quarantined';
    }
    try {
      await tx.savepoint((inner) => enqueue(inner, event));
      return 'delivered';
    } catch {
      const [row] = await tx`update feed_outbox set failures=failures+1,
 dead_at=case when failures>=${policy.provider === 'local' ? 4 : policy.retries} then now() end,
 due_at=now()+make_interval(secs=>30*power(2,failures)+random()*10)
 where seq=${event.seq} returning dead_at`;
      return row?.dead_at ? 'dead' : 'retry';
    }
  });
}
