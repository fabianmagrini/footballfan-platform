import type postgres from 'postgres';
export async function metrics(db: postgres.Sql) {
  const [snapshot] = await db`select
 now() as sampled_at,
 (select count(*)::int from feed_polls where dead_at is not null) dead_polls,
 (select count(*)::int from feed_outbox where dead_at is not null) dead_deliveries,
 (select count(*)::int from feed_outbox where dispatched_at is null and dead_at is null) pending,
 (select coalesce(extract(epoch from now()-min(o.observed_at)),0)::int from feed_outbox f join source_revisions o on o.id=f.revision_id where f.dispatched_at is null and f.dead_at is null) oldest_pending_seconds,
 (select count(*)::int from stories where state in ('READY','REVIEW_REQUIRED')) editorial_pending,
 (select count(*)::int from reports where reason='safety' and not resolved) safety_reports,
 count(*) filter(where assessment->'findings' ? 'adapter-failure')::int as ai_failures,
 coalesce(sum((usage->>'costMicros')::bigint),0)::text as ai_cost_micros,
 coalesce(sum((assessment->>'supported')::int),0)::int as ai_supported,
 coalesce(sum((assessment->>'total')::int),0)::int as ai_claims
 from ai_runs where created_at>=date_trunc('month',now() at time zone 'UTC') at time zone 'UTC'`;
  if (!snapshot) throw Error('No metrics');
  const alerts: string[] = [];
  if (snapshot.dead_polls || snapshot.dead_deliveries) alerts.push('dead-letter');
  if (snapshot.oldest_pending_seconds >= 900) alerts.push('late-delivery');
  if (snapshot.safety_reports) alerts.push('safety-report');
  if (snapshot.ai_failures) alerts.push('model-failure');
  if (snapshot.ai_cost_micros !== '0') alerts.push('unexpected-spend');
  return {
    event: 'operations.snapshot',
    ...snapshot,
    sampled_at: snapshot.sampled_at as Date,
    alerts
  };
}
