import { requireRights, type FeedPolicy } from './rights.js';
import { operatingProfile } from '@footballfan/contracts/profiles';
import type postgres from 'postgres';
import { randomUUID, createHash } from 'node:crypto';
import { parseFeed } from './feed.js';
import { fetchFeed, type FeedRequest } from './transport.js';

interface Lease extends FeedRequest, FeedPolicy {
  id: string;
  method: string;
  policy_version: string;
  cadence_seconds: number;
}
const exhausted = new Error('Daily poll quota exhausted');
async function claim(db: postgres.Sql, token: string, policy: ReturnType<typeof operatingProfile>) {
  return db.begin(async (tx) => {
    if (
      policy.provider !== 'local' &&
      (await tx`select 1 from pollable_sources offset ${policy.sources} limit 1`).length
    )
      throw Error('Source limit exceeded');
    await tx`insert into feed_polls(source_id,policy_version) select id,policy_version from pollable_sources order by id on conflict do nothing`;
    const [source] = await tx<Lease[]>`with next as (
 select p.source_id from feed_polls p join pollable_sources s on s.id=p.source_id
 where (p.policy_version<>s.policy_version or (p.dead_at is null and p.due_at<=now()))
 and (p.lease_until is null or p.lease_until<=now())
 order by p.due_at,p.source_id limit 1 for update of p skip locked
 )
 update feed_polls p set token=${token},lease_until=now()+interval '60 seconds',
 failures=case when p.policy_version=s.policy_version then p.failures else 0 end,
 etag=case when p.policy_version=s.policy_version then p.etag end,
 modified=case when p.policy_version=s.policy_version then p.modified end,
 dead_at=null,policy_version=s.policy_version
 from next n join pollable_sources s on s.id=n.source_id where p.source_id=n.source_id
 returning s.id,s.method,s.policy_version,s.cadence_seconds,s.domain,s.feed_url,s.terms_ref,s.allow_ai,s.allow_summary,p.etag,p.modified`;
    if (source && policy.provider !== 'local') {
      const usage =
        await tx`insert into poll_usage values((now() at time zone 'UTC')::date,1) on conflict(day) do update set used=poll_usage.used+1 where poll_usage.used<${policy.requests} returning used`;
      if (!usage.length) throw exhausted;
    }
    return source;
  });
}

async function record(
  tx: postgres.TransactionSql,
  s: Lease,
  entry: ReturnType<typeof parseFeed>[number]
) {
  const { canonical, headline } = entry;
  const checksum = createHash('sha256').update(headline).digest('hex');
  await tx`insert into source_items values(${randomUUID()},${s.id},${canonical}) on conflict(source_id,canonical_url) do nothing`;
  await tx`with observation as (
 insert into source_revisions(id,item_id,checksum)
 select ${randomUUID()},id,${checksum} from source_items where source_id=${s.id} and canonical_url=${canonical}
 on conflict(item_id,checksum) do nothing returning id)
 insert into feed_outbox(revision_id,headline,policy_version) select id,${headline},${s.policy_version} from observation`;
}

export async function poll(db: postgres.Sql, fetcher = fetchFeed) {
  const token = randomUUID();
  const policy = operatingProfile(process.env.FF_PROFILE);
  const source = await claim(db, token, policy).catch((err: unknown) => {
    if (err !== exhausted) throw err;
    return undefined;
  });
  if (!source) return 'idle';
  let stage = 'transport';
  try {
    if (fetcher === fetchFeed) requireRights(source);
    const response = await fetcher(source);
    if (fetcher === fetchFeed) requireRights(source);
    stage = 'validation';
    const entries =
      response.body === null ? [] : parseFeed(source.method, source.domain, response.body);
    stage = 'storage';
    return await db.begin(async (tx) => {
      const valid =
        await tx`select s.id from pollable_sources s join feed_polls p on p.source_id=s.id
 where s.id=${source.id} and s.policy_version=${source.policy_version} and p.token=${token}
 and p.lease_until>clock_timestamp() for update of p for share of s`;
      if (!valid.length) return 'stale';
      for (const entry of entries) await record(tx, source, entry);
      await tx`update feed_polls set failures=0,last_error=null,token=null,lease_until=null,
 due_at=clock_timestamp()+make_interval(secs=>${source.cadence_seconds}),
 etag=${response.etag ?? (response.body === null ? source.etag : null)},modified=${response.modified ?? (response.body === null ? source.modified : null)}
 where source_id=${source.id}`;
      return response.body === null ? 'unchanged' : 'processed';
    });
  } catch {
    const [row] = await db`update feed_polls set token=null,lease_until=null,last_error=${stage},
 failures=failures+1,dead_at=case when failures>=${policy.provider === 'local' ? 4 : policy.retries} then now() end,
 due_at=now()+make_interval(secs=>30*power(2,failures)+random()*10)
 where source_id=${source.id} and token=${token} returning dead_at`;
    return !row ? 'stale' : row.dead_at ? 'dead' : 'retry';
  }
}
