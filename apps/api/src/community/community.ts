import { memberWrite } from './receipt.js';
import { recordMutation } from '../db/request-stage.js';
import { operatingProfile } from '@footballfan/contracts/profiles';
import { interests, preferences, followsStory, type Preferences } from '@footballfan/contracts';
import { charge, deliverRanks, voteActivity, liveRanks, invalidateDiscussion } from './ranking.js';
import { Safety, writable } from './safety.js';
import { Moderation } from './moderation.js';
import type postgres from 'postgres';
import { createHash, randomUUID } from 'node:crypto';
import { isIP } from 'node:net';
import {
  ForbiddenException,
  BadRequestException,
  ConflictException,
  NotFoundException
} from '@nestjs/common';
import { canonicalisePublicUrl } from '@footballfan/domain';
import { readRevisions } from '../db/repository.js';
import { PublicStories } from '../public-stories.js';

export class Community {
  readonly safety: Safety;
  readonly moderation: Moderation;
  constructor(
    private db: postgres.Sql,
    private production: boolean
  ) {
    this.safety = new Safety(db);
    this.moderation = new Moderation(db);
  }
  private timer?: NodeJS.Timeout;
  limit(actor: string, scope: string) {
    return charge(this.db, actor, scope);
  }
  bursts() {
    if (liveRanks()) {
      return this.db`select s.id as "storyId",v.voters,statement_timestamp() computed
      from stories s cross join lateral (${voteActivity(this.db)}) v
      where v.burst order by v.latest desc,s.id limit 100`;
    }
    return this
      .db`select story_id as "storyId",voters,computed from discussion_rank where burst order by computed desc limit 100`;
  }
  onModuleInit() {
    if (
      operatingProfile(process.env.FF_PROFILE).provider !== 'local' ||
      process.env.FF_RANKING_MODE === 'external'
    )
      return;
    let busy = false;
    this.timer = setInterval(() => {
      if (busy) return;
      busy = true;
      void deliverRanks(this.db)
        .catch(() => console.error(JSON.stringify({ event: 'discussion.delivery.failed' })))
        .finally(() => {
          busy = false;
        });
    }, 5000).unref();
  }
  async preferences(actor: string) {
    return preferences.parse(
      await this.db`select interest,frequency from follows where actor=${actor} order by interest`
    );
  }
  private published() {
    return new PublicStories({
      current: () => readRevisions(this.db, this.production)
    }).published();
  }
  async following(actor: string) {
    const choices = await this.preferences(actor);
    return (await this.published()).filter((story) => followsStory(story, choices));
  }
  async follow(
    actor: string,
    id: string,
    frequency: Preferences[number]['frequency'] | undefined,
    key: string
  ) {
    await memberWrite(this.db, actor, key, ['follow', id, frequency], async (tx) => {
      if (!frequency) await tx`delete from follows where actor=${actor} and interest=${id}`;
      else {
        const reader = new PublicStories({ current: () => readRevisions(tx, this.production) });
        if (!(await reader.published()).some((s) => interests(s).some((i) => i.id === id)))
          throw new NotFoundException();
        const rows =
          await tx`insert into follows select ${actor},${id},${frequency} where (select count(*) from follows where actor=${actor} and interest<>${id})<200 on conflict(actor,interest) do update set frequency=excluded.frequency returning interest`;
        if (!rows.length) throw new ConflictException();
      }
      return { saved: true };
    });
    return this.preferences(actor);
  }
  // A read must never activate a pending seat, including after re-invitation.
  async requireActiveReader(actor: string) {
    const subject = createHash('sha256').update(actor).digest('hex');
    const [grant] = await this.db`select 1 from profile_members
      where profile=${operatingProfile(process.env.FF_PROFILE).name} and subject_hash=${subject}
      and activated_at is not null and revoked_at is null
      and not exists (select 1 from closed_accounts where subject_hash=${subject})`;
    if (!grant) throw new ForbiddenException();
  }
  async requireOpen(actor: string) {
    if (
      (
        await this
          .db`select 1 from closed_accounts where subject_hash=${createHash('sha256').update(actor).digest('hex')}`
      ).length
    )
      throw new ForbiddenException();
    const policy = operatingProfile(process.env.FF_PROFILE);
    if (policy.provider === 'local') return;
    const subject = createHash('sha256').update(actor).digest('hex');
    await this.db.begin(async (tx) => {
      const [grant] =
        await tx`select activated_at from profile_members where profile=${policy.name} and subject_hash=${subject} and revoked_at is null for update`;
      if (!grant) throw new ForbiddenException();
      if (grant.activated_at) return;
      await tx`select pg_advisory_xact_lock(5445221)`;
      const [row] =
        await tx`select count(*)::int as seats from profile_members where profile=${policy.name} and activated_at is not null and revoked_at is null`;
      if (!row || row.seats >= policy.members) throw new ForbiddenException();
      await tx`update profile_members set activated_at=now() where profile=${policy.name} and subject_hash=${subject}`;
    });
  }
  async close(actor: string, key: string) {
    await recordMutation(this.db, async (tx) => {
      await tx`select pg_advisory_xact_lock(hashtextextended(${actor},1))`;
      const owner = createHash('sha256').update(actor).digest('hex');
      const [closed] = await tx<
        { closure_request: string | null }[]
      >`select closure_request from closed_accounts where subject_hash=${owner}`;
      if (closed) {
        if (closed.closure_request === key.toLowerCase()) return;
        throw new ForbiddenException();
      }
      await tx`insert into closed_accounts(subject_hash,closure_request) values(${owner},${key})`;
      await tx`delete from member_receipts where actor_hash=${owner}`;
      await tx`update profile_members set revoked_at=now() where subject_hash=${owner} and revoked_at is null`;
      await tx`delete from follows where actor=${actor}`;
      await tx`delete from account_limits where actor=${actor}`;
      await tx`delete from boundaries where viewer=${actor} or subject=${actor}`;
      const votes = await tx`delete from votes where user_id=${actor}`;
      await tx`delete from submission_keys where actor=${actor}`;
      await tx`delete from suggestions where owner_id=${actor}`;
      const comments =
        await tx`update comments set user_id='closed:'||id, body='Deleted', hidden=true,version=version+1 where user_id=${actor}`;
      if (votes.count || comments.count) await invalidateDiscussion(tx);
    });
    return { closed: true };
  }
  async onModuleDestroy() {
    clearInterval(this.timer);
    await this.db.end();
  }
  private async visible(tx: postgres.TransactionSql, id: string) {
    const reader = new PublicStories({ current: () => readRevisions(tx, this.production, id) });
    const story = await reader.byId(id);
    if (!story || story.id !== id) throw new NotFoundException();
    return story;
  }
  async submit(actor: string, key: string, raw: string, context = '') {
    let url: string;
    try {
      url = canonicalisePublicUrl(raw);
      const host = new URL(url).hostname;
      if (
        !host.includes('.') ||
        isIP(host) ||
        host.includes(':') ||
        host.endsWith('.localhost') ||
        host.endsWith('.') ||
        url.length > 1800
      )
        throw Error();
    } catch {
      throw new BadRequestException();
    }
    const fingerprint = createHash('sha256')
      .update(JSON.stringify([url, context]))
      .digest('hex');
    const id = await recordMutation(this.db, async (tx) => {
      await writable(tx, actor);
      await tx`select pg_advisory_xact_lock(hashtextextended(${actor + key},0))`;
      const [prior] = await tx<
        { suggestion: string; fingerprint: string }[]
      >`select * from submission_keys where actor=${actor} and request_id=${key}`;
      if (prior) {
        if (prior.fingerprint !== fingerprint) throw new ConflictException();
        return prior.suggestion;
      }
      await tx`insert into suggestions values(${randomUUID()},${actor},${url},${context}) on conflict do nothing`;
      const [row] = await tx<
        { suggestion: string }[]
      >`insert into submission_keys select ${actor},${key},id,${fingerprint} from suggestions where owner_id=${actor} and url=${url} returning suggestion`;
      return row!.suggestion;
    });
    return this.status(actor, id);
  }
  notifications(actor: string, page: number) {
    return this
      .db`select id,url,outcome,reason,decided from suggestions join suggestion_decisions using(id) where owner_id=${actor} order by decided desc,id limit 30 offset ${page * 30}`;
  }
  async pending(actor: string, page: number) {
    const rows = await this.db<
      { id: string; owner_id: string; url: string; context: string }[]
    >`select id,owner_id,url,context from suggestions s where owner_id<>${actor} and not exists(select from suggestion_decisions d where d.id=s.id) order by created_at,id limit 30 offset ${page * 30}`;
    const items = [];
    for (const row of rows) {
      if ((await this.status(row.owner_id, row.id)).state === 'pending')
        items.push({ id: row.id, url: row.url, context: row.context });
    }
    return items;
  }
  async decideSuggestion(actor: string, id: string, outcome: string, reason: string, key: string) {
    return memberWrite(
      this.db,
      actor,
      key,
      ['decideSuggestion', id, outcome, reason],
      async (tx) => {
        const [row] = await tx<
          { owner_id: string }[]
        >`select owner_id from suggestions where id=${id} and owner_id<>${actor} for update`;
        if (!row) throw new NotFoundException();
        if ((await this.lookup(tx, row.owner_id, id)).state !== 'pending')
          throw new ConflictException();
        await tx`insert into suggestion_decisions(id,staff,outcome,reason) values(${id},${actor},${outcome},${reason})`;
        return { outcome };
      }
    );
  }
  async status(actor: string, id: string) {
    return this.db.begin((tx) => this.lookup(tx, actor, id));
  }
  private async lookup(tx: postgres.TransactionSql, actor: string, id: string) {
    const [row] = await tx<
      { url: string }[]
    >`select url from suggestions where id=${id} and owner_id=${actor}`;
    if (!row) throw new NotFoundException();
    const [decision] = await tx<
      { outcome: string; reason: string }[]
    >`select outcome,reason from suggestion_decisions where id=${id}`;
    if (decision) return { id, state: decision.outcome, reason: decision.reason };
    const matches = await tx<
      { id: string }[]
    >`select distinct s.id from source_items i join source_revisions o on i.id=o.item_id join revision_sources l on l.revision_id=o.id join stories s on s.id=l.story_id and s.current_version=l.version where i.canonical_url=${row.url} order by s.id`;
    for (const match of matches) {
      try {
        const story = await this.visible(tx, match.id);
        return { id, state: 'matched', slug: story.slug };
      } catch (error) {
        if (!(error instanceof NotFoundException)) throw error;
      }
    }
    return { id, state: 'pending' };
  }

  private async thread(tx: postgres.TransactionSql, id: string, write = false) {
    await tx`select id from stories where id=${id} for share`;
    await this.visible(tx, id);
    const locked = !!(await tx`select 1 from locked_threads where story_id=${id}`).length;
    if (write && locked) throw new ConflictException('Thread locked');
    return locked;
  }
  async vote(actor: string, id: string, ...change: [] | [boolean, string]) {
    const [on] = change;
    const apply = async (tx: postgres.TransactionSql) => {
      await this.thread(tx, id);
      if (on) await writable(tx, actor);
      if (on !== undefined) {
        const changed = on
          ? await tx`insert into votes(story_id,user_id) values(${id},${actor}) on conflict do nothing`
          : await tx`delete from votes where story_id=${id} and user_id=${actor}`;
        if (changed.count) await invalidateDiscussion(tx);
      }
      return {
        voted: !!(await tx`select 1 from votes where story_id=${id} and user_id=${actor}`).length
      };
    };
    return change.length === 0
      ? this.db.begin(apply)
      : memberWrite(this.db, actor, change[1], ['vote', id, on], apply);
  }
  async post(actor: string, id: string, body: string, parent: string | undefined, key: string) {
    return memberWrite(this.db, actor, key, ['post', id, body, parent], async (tx) => {
      await writable(tx, actor);
      await this.thread(tx, id, true);
      if (
        parent &&
        !(
          await tx`select id from comments where story_id=${id} and id=${parent} and not hidden and not exists(select from boundaries where mode='block' and ((viewer=${actor} and subject=comments.user_id) or (viewer=comments.user_id and subject=${actor}))) for share`
        ).length
      )
        throw new NotFoundException();
      const commentId = randomUUID();
      await tx`insert into comments(id,story_id,parent_id,user_id,body) values(${commentId},${id},${parent ?? null},${actor},${body})`;
      await invalidateDiscussion(tx);
      return { id: commentId };
    });
  }
  async edit(actor: string, id: string, version: number, body: string, key: string) {
    return memberWrite(this.db, actor, key, ['edit', id, version, body], async (tx) => {
      await writable(tx, actor);
      const [comment] = await tx<
        { story_id: string }[]
      >`select story_id from comments where user_id=${actor} and id=${id} and not hidden`;
      if (!comment) throw new NotFoundException();
      await this.thread(tx, comment.story_id, true);
      const changed =
        await tx`update comments set body=${body},version=version+1,edited_at=now() where id=${id} and version=${version} and not hidden returning id`;
      if (!changed.length) throw new ConflictException();
      return { version: version + 1 };
    });
  }
  async discussion(id: string, cursor?: string, actor?: string) {
    return this.db.begin(async (tx) => {
      const locked = await this.thread(tx, id);
      const rows = await tx<
        { id: string }[]
      >`select id,parent_id as "parentId",version,(select mode from boundaries where viewer=${actor ?? ''} and subject=comments.user_id) preference,
 case when hidden or exists(select from boundaries where (viewer=${actor ?? ''} and subject=comments.user_id) or (mode='block' and viewer=comments.user_id and subject=${actor ?? ''})) then null else body end body,
 (not hidden and user_id=${actor ?? ''}) mine,created_at as "createdAt"
 from comments where story_id=${id}
 ${cursor ? tx`and (created_at,id)<(select created_at,id from comments where story_id=${id} and id=${cursor})` : tx``}
 order by created_at desc,id desc limit 31`;
      return { locked, comments: rows.slice(0, 30), next: rows.length > 30 ? rows[29]!.id : null };
    });
  }

  async report(
    actor: string,
    id: string,
    reason: string,
    detail: string,
    comment: string | undefined,
    key: string
  ) {
    return memberWrite(this.db, actor, key, ['report', id, reason, detail, comment], async (tx) => {
      await this.thread(tx, id);
      const [target] = comment
        ? await tx<
            { body: string }[]
          >`select body from comments where id=${comment} and story_id=${id} and not hidden for share`
        : [];
      if (comment && !target) throw new NotFoundException();
      const rows =
        await tx`insert into reports(id,actor,story_id,comment_id,reason,detail,reported_body)
 values(${randomUUID()},${actor},${id},${comment ?? null},${reason},${detail},${target?.body ?? null}) on conflict do nothing returning id`;
      if (!rows.length) throw new ConflictException('Already reported');
      return { received: true };
    });
  }
}
