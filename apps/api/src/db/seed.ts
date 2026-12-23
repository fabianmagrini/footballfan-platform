import type postgres from 'postgres';
import { fixtureStory, fixtureReview } from '../fixture.js';
import { createHash } from 'node:crypto';
export async function seed(db: postgres.Sql, pending = false) {
  const { id, slug, version, state, lastMaterialUpdateAt, sources, ...body } = fixtureStory;
  const source = sources[0]!;
  await db.begin(async (tx) => {
    const inserted =
      await tx`insert into sources(id,publisher,domain,origin_group,locale,owner_name,method,parser_version,coverage,enabled,review_state,terms_ref,reviewed_by,reviewed_at,allow_links,allow_summary)
values('fixture-fa',${source.publisher},'example.org','fixture','en-AU','development','fixture','1',array['international'],true,'approved','synthetic-only','fixture',now(),true,true) on conflict(id) do nothing returning id`;
    if (!inserted.length) {
      if (
        !(
          await tx`select 1 from sources where id='fixture-fa' and method='fixture' and domain='example.org'`
        ).length
      )
        throw Error('Fixture identity conflict');
      return;
    }
    await tx`insert into source_items values('fixture-item','fixture-fa',${source.url})`;
    await tx`insert into source_revisions(id,item_id,checksum) values(${source.id},'fixture-item',${createHash('sha256').update(JSON.stringify(source)).digest('hex')})`;
    await tx`insert into stories(id,slug,state) values(${id},${slug},${pending ? 'REVIEW_REQUIRED' : state})`;
    await tx`insert into story_revisions(story_id,version,material_at,body,support,approved_by,approved_at)
values(${id},${version},${lastMaterialUpdateAt},${JSON.stringify(body)}::text::jsonb,${JSON.stringify(fixtureReview.support)}::text::jsonb,${pending ? null : 'fixture'},case when ${pending} then null else now() end)`;
    await tx`insert into revision_sources values(${id},${version},0,${source.id},${source.role})`;
    await tx`update stories set current_version=${version} where id=${id}`;
  });
}
