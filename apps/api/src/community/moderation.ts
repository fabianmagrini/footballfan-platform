import { invalidateDiscussion } from './ranking.js';
import { recordMutation } from '../db/request-stage.js';
import type postgres from 'postgres';
import { ConflictException, NotFoundException, BadRequestException } from '@nestjs/common';
import type { actionInput } from '@footballfan/contracts';

type Action = ReturnType<typeof actionInput.parse>;
export class Moderation {
  constructor(private db: postgres.Sql) {}
  async queue(page: number) {
    return this
      .db`select r.id,r.story_id as "storyId",r.reason,r.detail,r.resolved,r.reported_body as original,
 c.body,c.version as "commentVersion",c.hidden,l.story_id is not null as locked,
 (select count(*)::int from moderation_actions a join reports t on t.id=a.report_id where t.story_id=r.story_id and t.comment_id is not distinct from r.comment_id) as "expectedActions",
 coalesce((select json_agg(json_build_object('action',a.action,'reason',a.reason,'actor',a.actor,'at',a.created_at) order by seq) from moderation_actions a where a.report_id=r.id),'[]') history
 from reports r left join comments c on c.id=r.comment_id left join locked_threads l on l.story_id=r.story_id
 order by r.resolved,(r.reason='safety') desc,r.created_at,r.id limit 30 offset ${page * 30}`;
  }
  async decide(actor: string, key: string, id: string, input: Action) {
    return recordMutation(this.db, async (tx) => {
      await tx`select pg_advisory_xact_lock(hashtextextended(${actor + key},0))`;
      const [prior] =
        await tx`select * from moderation_actions where actor=${actor} and request_id=${key}`;
      if (prior) {
        if (
          prior.report_id !== id ||
          prior.action !== input.action ||
          prior.reason !== input.reason ||
          prior.expected_actions !== input.expectedActions ||
          prior.comment_version !== input.commentVersion
        )
          throw new ConflictException();
        return { resolved: true };
      }
      const [report] = await tx<
        { story_id: string; comment_id: string | null; resolved: boolean }[]
      >`select r.story_id,r.comment_id,r.resolved from reports r join stories s on s.id=r.story_id where r.id=${id} for update of s,r`;
      if (!report) throw new NotFoundException();
      const { story_id: story, comment_id: comment } = report;
      const [count] =
        await tx`select count(*)::int as n from moderation_actions a join reports r on a.report_id=r.id where r.story_id=${story} and r.comment_id is not distinct from ${comment}`;
      if (count?.n !== input.expectedActions) throw new ConflictException();
      const action = input.action;
      if (comment) {
        const [target] =
          await tx`select version,hidden from comments where id=${comment} for update`;
        if (target?.version !== input.commentVersion) throw new ConflictException();
        if (action === 'hide' || action === 'restore') {
          if (target?.hidden === (action === 'hide')) throw new ConflictException();
          await tx`update comments set hidden=${action === 'hide'},version=version+1 where id=${comment}`;
          await invalidateDiscussion(tx);
        } else if (action !== 'dismiss') throw new BadRequestException();
      } else if (action === 'lock' || action === 'unlock') {
        const changed =
          action === 'lock'
            ? await tx`insert into locked_threads values(${story}) on conflict do nothing returning story_id`
            : await tx`delete from locked_threads where story_id=${story} returning story_id`;
        if (!changed.length) throw new ConflictException();
      } else if (action !== 'dismiss') throw new BadRequestException();
      if (action === 'dismiss' && report.resolved) throw new ConflictException();
      await tx`insert into moderation_actions(actor,request_id,report_id,action,reason,expected_actions,comment_version) values(${actor},${key},${id},${action},${input.reason},${input.expectedActions},${input.commentVersion})`;
      await tx`update reports set resolved=true where id=${id}`;
      return { resolved: true };
    });
  }
}
