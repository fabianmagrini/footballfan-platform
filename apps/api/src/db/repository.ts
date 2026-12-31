import { activity, liveRanks } from '../community/ranking.js';
import { databaseTransport } from '@footballfan/config';
import { operatingProfile } from '@footballfan/contracts/profiles';
import { requireSchema } from './migrate.js';
import { readerQuery } from '@footballfan/observability';
import postgres from 'postgres';
import { storySchema } from '@footballfan/contracts';
import type { Revision, StoryRepository } from '../story.repository.js';
import type { Review } from '@footballfan/domain';
function isSupport(value: unknown): value is Review['support'] {
  return (
    Array.isArray(value) &&
    value.every(
      (edge: unknown) =>
        typeof edge === 'object' &&
        edge !== null &&
        'claimId' in edge &&
        typeof edge.claimId === 'string' &&
        'sourceId' in edge &&
        typeof edge.sourceId === 'string' &&
        'locator' in edge &&
        typeof edge.locator === 'string'
    )
  );
}
export class PostgresStories implements StoryRepository {
  constructor(
    private readonly db: postgres.Sql,
    private readonly production = false
  ) {}
  async readerVersion() {
    const [row] = await this.db<
      { token: string }[]
    >`select token from reader_version where singleton`;
    if (!row) throw Error('Missing reader version');
    return row.token;
  }
  async probe() {
    await requireSchema(this.db);
    await this.readerVersion();
    await readRevisions(this.db, this.production, '');
  }
  async onModuleDestroy() {
    await this.db.end();
  }
  async canonicalId(key: string) {
    const [row] = await this.db<
      { canonical_id: string }[]
    >`select m.canonical_id from story_merges m join stories s on s.id=m.duplicate_id where (s.slug=${key} or s.id=${key}) and s.state='ARCHIVED' and exists(select 1 from story_revisions r where r.story_id=s.id and r.approved_at is not null)`;
    return row?.canonical_id;
  }
  async current(key?: string, query?: string, discussed = false): Promise<Revision[]> {
    return readerQuery(() =>
      readRevisions(this.db, this.production, key, false, query, discussed && liveRanks())
    );
  }
}
export async function readRevisions(
  sql: postgres.ISql,
  production: boolean,
  key?: string,
  editorial = false,
  query?: string,
  liveDiscussion = false
): Promise<Revision[]> {
  const tally = liveDiscussion
    ? sql`(${activity(sql)}) live`
    : sql`discussion_rank where story_id=s.id`;
  const rows = await sql<
    {
      id: string;
      slug: string;
      state: string;
      version: number;
      material_at: Date;
      body: Record<string, unknown>;
      support: unknown;
      sources: unknown;
      summary_allowed: boolean;
      score: number;
      upvotes: number;
      comments: number;
    }[]
  >`
 select s.id,s.slug,s.state,r.version,r.material_at,r.body,r.support,
 jsonb_agg(jsonb_build_object('id',o.id,'publisher',p.publisher,'url',i.canonical_url,'role',l.role) order by l.position) sources,
 bool_and(p.allow_summary) summary_allowed,
 coalesce((select (2*ln(1+contributors)+ln(1+least(voters,case when burst then 7 else 100 end)))/(1+greatest(0,extract(epoch from now()-latest))/86400) from ${tally}),0)::float8 score,
 (select count(*)::int from votes where story_id=s.id) upvotes,
 (select count(*)::int from comments where story_id=s.id and not hidden) comments
 from stories s join story_revisions r on (s.id,s.current_version)=(r.story_id,r.version)
 join revision_sources l using(story_id,version)
 join source_revisions o on o.id=l.revision_id
 join source_items i on i.id=o.item_id join sources p on p.id=i.source_id
 where ${editorial ? sql`s.state in ('REVIEW_REQUIRED','READY','PUBLISHED','DEVELOPING')` : sql`s.state in ('PUBLISHED','DEVELOPING') and r.approved_at is not null`}
 ${key === undefined ? sql`` : sql`and (s.id=${key} or s.slug=${key})`}
 ${
   query
     ? sql`and (story_text(r.body) @@ plainto_tsquery('simple',${query}) or exists(
 select from revision_sources rs join source_revisions sr on sr.id=rs.revision_id join source_items si on si.id=sr.item_id join sources pub on pub.id=si.source_id
 where rs.story_id=s.id and rs.version=r.version and (story_text(r.body)||to_tsvector('simple',pub.publisher)) @@ plainto_tsquery('simple',${query})))`
     : sql``
 }
 group by s.id,r.story_id,r.version
 having bool_and(p.enabled and p.review_state='approved' and p.allow_links and (p.allow_headline or not exists(select 1 from feed_outbox f where f.revision_id=o.id)) and (p.method<>'fixture' or ${!production}))
 order by r.material_at desc,s.id`;
  return rows.flatMap((row) => {
    const parsed = storySchema.safeParse({
      ...row.body,
      engagement: { upvotes: row.upvotes, commentCount: row.comments },
      indexable: production ? true : undefined,
      id: row.id,
      slug: row.slug,
      state: row.state,
      version: row.version,
      lastMaterialUpdateAt: row.material_at.toISOString(),
      sources: row.sources
    });
    if (
      !parsed.success ||
      !isSupport(row.support) ||
      (!row.summary_allowed &&
        (parsed.data.summary.length ||
          parsed.data.timeline?.length ||
          parsed.data.uncertainty?.length))
    )
      return [];
    return [
      {
        story: parsed.data,
        discussionScore: row.score,
        approvedVersion: row.version,
        review: {
          storyId: row.id,
          version: row.version,
          support: row.support,
          permittedSources: parsed.data.sources.map((source) => source.id)
        }
      }
    ];
  });
}
export function openRepository(url: string, production: boolean) {
  return new PostgresStories(
    postgres(url, {
      ...databaseTransport(url),
      max: operatingProfile(process.env.FF_PROFILE).pool,
      connect_timeout: 5
    }),
    production
  );
}
