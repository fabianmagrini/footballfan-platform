import { recordMutation } from '../db/request-stage.js';
import { mergeDuplicate } from './merge.js';
import { Proposals } from './proposals.js';
import { ConflictException, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { storySchema, type Decision } from '@footballfan/contracts';
import { candidateLookup, hasEvidence } from '@footballfan/domain';
import type postgres from 'postgres';
import { readRevisions } from '../db/repository.js';

export class Workflow {
  readonly proposals: Proposals;
  constructor(
    private db: postgres.Sql,
    private production: boolean
  ) {
    this.proposals = new Proposals(db, production);
  }
  async onModuleDestroy() {
    await this.db.end();
  }
  async queue() {
    const rows = await readRevisions(this.db, this.production, undefined, true);
    const lookup = candidateLookup(
      rows
        .filter(
          ({ story, review }) =>
            ['PUBLISHED', 'DEVELOPING'].includes(story.state) && hasEvidence(story, review)
        )
        .map((r) => r.story)
    );
    return rows.map(({ story, review }) => ({
      candidateId: lookup(story),
      story,
      evidence: review.support,
      eligible: hasEvidence(story, review)
    }));
  }
  async history(id: string) {
    return await this.db<
      { actor: string; version: number; action: string; reason: string; decided_at: Date }[]
    >`select actor,version,action,reason,decided_at from editorial_decisions where story_id=${id} union all select e.actor,m.canonical_version,e.action,e.reason,e.decided_at from story_merges m join editorial_decisions e on e.story_id=m.duplicate_id and e.action='merge' where m.canonical_id=${id} order by version desc,decided_at desc`;
  }
  async decide(id: string, actor: string, key: string, d: Decision) {
    const hash = createHash('sha256')
      .update(JSON.stringify([id, d]))
      .digest('hex');
    return recordMutation(this.db, async (tx) => {
      await tx`select pg_advisory_xact_lock(hashtextextended(${actor + key},0))`;
      const [existing] = await tx<
        { fingerprint: string; version: number }[]
      >`select fingerprint,version from editorial_decisions where actor=${actor} and decision_key=${key}`;
      if (existing) {
        if (existing.fingerprint !== hash) throw new ConflictException('Key reused');
        return { version: existing.version };
      }
      if (d.action === 'merge') await mergeDuplicate(tx, id, d, actor, this.production);
      const [row] = await tx<
        { state: string; current_version: number }[]
      >`select state,current_version from stories where id=${id} for update`;
      if (!row) throw new NotFoundException();
      const old = d.expectedRevision;
      const version = old + 1;
      const pending = ['REVIEW_REQUIRED', 'READY'].includes(row.state);
      const live = ['PUBLISHED', 'DEVELOPING'].includes(row.state);
      const allowed =
        d.action === 'merge'
          ? pending || live
          : d.action === 'approve' || d.action === 'withhold'
            ? pending
            : live;
      if (row.current_version !== old || !allowed)
        throw new ConflictException('Reload the current revision');
      const publish = d.action === 'approve' || d.action === 'correct';
      let patch = {};
      let at: string | null = null;
      if (publish) {
        const rights = await tx<
          { allow_summary: boolean }[]
        >`select p.id,p.allow_summary from sources p join source_items i on i.source_id=p.id join source_revisions r on r.item_id=i.id join revision_sources l on l.revision_id=r.id where l.story_id=${id} and l.version=${old} order by p.id for share of p`;
        const current = (await readRevisions(tx, this.production, id, true)).find(
          (r) => r.story.id === id
        );
        if (!current || !hasEvidence(current.story, current.review))
          throw new UnprocessableEntityException('Check permissions and evidence');
        if (d.action === 'correct') {
          if (rights.some((r) => !r.allow_summary))
            throw new UnprocessableEntityException('Summary permission required');
          const story = current.story;
          at = new Date(
            Math.max(Date.now(), Date.parse(story.lastMaterialUpdateAt) + 1)
          ).toISOString();
          const refs = { claimIds: [d.claimId], sourceIds: [d.sourceId] };
          patch = {
            headline: d.headline,
            summary: d.brief ? [{ ...refs, text: d.brief }] : story.summary,
            timeline: [
              ...(story.timeline ?? []),
              { ...refs, kind: 'correction', at, status: story.evidenceStatus, text: d.note }
            ]
          };
          const next = storySchema.safeParse({ ...story, ...patch, lastMaterialUpdateAt: at });
          if (!next.success || !hasEvidence(next.data, current.review))
            throw new UnprocessableEntityException('Invalid correction evidence');
        }
      }
      await tx`insert into story_revisions(story_id,version,material_at,body,support,approved_by,approved_at)
select story_id,${version},coalesce(${at}::timestamptz,material_at),body || ${JSON.stringify(patch)}::text::jsonb,support,${publish ? actor : null},case when ${publish} then clock_timestamp() end
from story_revisions where story_id=${id} and version=${old}`;
      await tx`insert into revision_sources select story_id,${version},position,revision_id,role from revision_sources where story_id=${id} and version=${old}`;
      await tx`update stories set current_version=${version},state=${publish ? 'PUBLISHED' : d.action === 'merge' ? 'ARCHIVED' : 'WITHDRAWN'} where id=${id}`;
      await tx`insert into editorial_decisions(story_id,version,previous_version,actor,action,reason,decision_key,fingerprint) values(${id},${version},${old},${actor},${d.action},${d.reason},${key},${hash})`;
      return { version };
    });
  }
}
