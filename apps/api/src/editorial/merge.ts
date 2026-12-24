import { ConflictException, UnprocessableEntityException } from '@nestjs/common';
import type { Decision } from '@footballfan/contracts';
import { conflictingFixtures, hasEvidence } from '@footballfan/domain';
import type postgres from 'postgres';
import { readRevisions } from '../db/repository.js';

export async function mergeDuplicate(
  tx: postgres.TransactionSql,
  id: string,
  d: Extract<Decision, { action: 'merge' }>,
  actor: string,
  production: boolean
) {
  const target = d.canonicalId;
  if (target === id) throw new ConflictException('Choose a different story');
  // Same lock order for competing merges. Community writes take shared story locks.
  await tx`select id from stories where id in (${id},${target}) order by id for update`;
  if (
    (
      await tx`select 1 from story_merges where canonical_id=${id} or duplicate_id in (${id},${target})`
    ).length
  )
    throw new ConflictException('Merge chains are not supported');
  if (
    (
      await tx`select 1 from reports where story_id=${id} union all select 1 from locked_threads where story_id in (${id},${target})`
    ).length
  )
    throw new ConflictException('Preserve moderation history');
  await tx`select p.id from sources p join source_items i on i.source_id=p.id join source_revisions o on o.item_id=i.id join revision_sources l on l.revision_id=o.id where l.story_id in (${id},${target}) order by p.id for share of p`;
  async function checkedRevision(key: string, version: number) {
    const item = (await readRevisions(tx, production, key, key === id)).find(
      (r) => r.story.id === key
    );
    if (!item || item.story.version !== version) throw new ConflictException('Reload both stories');
    if (!hasEvidence(item.story, item.review)) throw new UnprocessableEntityException();
    return item.story;
  }
  const duplicate = await checkedRevision(id, d.expectedRevision);
  const survivor = await checkedRevision(target, d.canonicalVersion);
  if (conflictingFixtures(duplicate, survivor))
    throw new UnprocessableEntityException('Distinct fixtures');
  let next = d.canonicalVersion;
  if (!duplicate.sources.every((s) => survivor.sources.some((t) => t.id === s.id))) {
    const source = duplicate.sources[0];
    if (
      !source ||
      !d.attribution ||
      duplicate.sources.length !== 1 ||
      duplicate.evidenceStatus !== 'reported'
    )
      throw new UnprocessableEntityException('Review the source role');
    const denial = d.attribution === 'denial';
    const lead = survivor.sources[0];
    if (!lead || (denial && survivor.evidenceStatus !== 'reported'))
      throw new UnprocessableEntityException('Check the lead report');
    if (denial) {
      const originals = await tx<
        { revision_id: string; headline: string }[]
      >`select revision_id,headline from feed_outbox where revision_id in (${source.id},${lead.id})`;
      if (
        !originals.some((o) => o.revision_id === lead.id && o.headline === survivor.headline) ||
        !originals.some((o) => o.revision_id === source.id && o.headline === duplicate.headline)
      )
        throw new UnprocessableEntityException('Disputes require original headlines');
    }
    const positions = denial
      ? [lead, source].map((s, i) => ({
          text: s.publisher + ': ' + (i === 0 ? survivor.headline : duplicate.headline),
          claimIds: ['headline-' + s.id],
          sourceIds: [s.id]
        }))
      : [];
    const support = positions.map((p) => ({
      claimId: p.claimIds[0],
      sourceId: p.sourceIds[0],
      locator: 'headline'
    }));
    const patch = denial
      ? {
          evidenceStatus: 'disputed',
          headline: 'Disputed report: ' + survivor.headline,
          uncertainty: [...(survivor.uncertainty ?? []), ...positions]
        }
      : {};
    next++;
    await tx`insert into story_revisions(story_id,version,material_at,body,support,approved_by,approved_at)
 select story_id,${next},case when ${denial} then greatest(now(),material_at) else material_at end,body||${JSON.stringify(patch)}::text::jsonb,support||${JSON.stringify(support)}::text::jsonb,${actor},now() from story_revisions where story_id=${target} and version=${d.canonicalVersion}`;
    await tx`insert into revision_sources select story_id,${next},position,revision_id,role from revision_sources where story_id=${target} and version=${d.canonicalVersion}`;
    await tx`insert into revision_sources values(${target},${next},${survivor.sources.length},${source.id},${d.attribution})`;
    await tx`update stories set current_version=${next} where id=${target}`;
    await checkedRevision(target, next);
  }
  await tx`insert into story_merges values(${id},${target},${next})`;
  await tx`update comments set story_id=${target} where story_id=${id}`;
  await tx`insert into votes(story_id,user_id,created_at) select ${target},user_id,created_at from votes where story_id=${id} on conflict do nothing`;
  await tx`delete from votes where story_id=${id}`;
}
