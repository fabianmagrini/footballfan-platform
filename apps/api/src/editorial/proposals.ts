import { createHash, randomUUID } from 'node:crypto';
import {
  ConflictException,
  UnprocessableEntityException,
  ServiceUnavailableException
} from '@nestjs/common';
import type postgres from 'postgres';
import {
  briefProposal,
  evidencePacket,
  runResult,
  usageSchema,
  type EvidencePacket,
  type reviewInput
} from '@footballfan/contracts';
import { evaluate, extractive, policyVersion, type ProposalAdapter } from '@footballfan/domain';
import { readRevisions } from '../db/repository.js';

function digest(value: unknown) {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex');
}

async function snapshot(
  tx: postgres.TransactionSql,
  id: string,
  revision: number,
  production: boolean
) {
  const [story] =
    await tx`select id from stories where id=${id} and current_version=${revision} and state in ('REVIEW_REQUIRED','READY') for share`;
  if (!story) throw new ConflictException();
  const rows = await tx<
    {
      source_id: string;
      origin_group: string;
      policy_version: string;
      headline: string | null;
      method: string;
      checksum: string;
      role: string;
      allowed: boolean;
    }[]
  >`
 select o.id source_id,p.origin_group,p.policy_version,p.method,f.headline,o.checksum,l.role,
 (p.allow_ai and p.allow_summary and p.allow_links and p.enabled and p.review_state='approved'
 and (p.method='fixture' or p.allow_headline)) allowed
 from revision_sources l join source_revisions o on o.id=l.revision_id
 join source_items i on i.id=o.item_id join sources p on p.id=i.source_id
 left join feed_outbox f on f.revision_id=o.id
 where l.story_id=${id} and l.version=${revision} order by l.position for share of p`;
  if (!rows.length || rows.some((row) => !row.allowed)) throw new UnprocessableEntityException();
  const current = (await readRevisions(tx, production, id, true)).find((r) => r.story.id === id);
  if (!current) throw new UnprocessableEntityException();
  const evidence = rows.map((row) => {
    const synthetic = row.method === 'fixture' && !production;
    const text = synthetic ? current.story.headline : row.headline;
    if (!text || (!synthetic && createHash('sha256').update(text).digest('hex') !== row.checksum))
      throw new UnprocessableEntityException();
    return {
      text,
      claimId: 'headline-' + row.source_id,
      sourceId: row.source_id,
      locator: 'headline',
      origin: row.origin_group,
      policy: String(row.policy_version),
      official: false,
      role: row.role === 'origin' ? 'supports' : row.role === 'denial' ? 'disputes' : 'context'
    };
  });
  const parsed = evidencePacket.safeParse({
    storyId: id,
    revision,
    entities: current.story.entities.map((e) => e.id),
    sensitive: false,
    evidence
  });
  if (!parsed.success) throw new UnprocessableEntityException();
  return parsed.data;
}

async function generate(adapter: ProposalAdapter, packet: EvidencePacket, timeout: number) {
  try {
    const signal = AbortSignal.timeout(timeout);
    const result = await Promise.race([
      adapter.generate(structuredClone(packet), signal),
      new Promise<never>((_, reject) =>
        signal.addEventListener('abort', () => reject(Error('deadline')), { once: true })
      )
    ]);
    const output = briefProposal.safeParse(result.output);
    const usage = usageSchema.safeParse(result.usage);
    if (!usage.success) throw Error('Invalid metrics');
    const assessment = evaluate(packet, result.output);
    return {
      assessment,
      usage: usage.data,
      hash: output.success ? digest(output.data) : null,
      output: output.success && !assessment.findings.length ? output.data : null
    };
  } catch {
    return {
      assessment: { decision: 'withhold', findings: ['adapter-failure'], supported: 0, total: 0 },
      usage: null,
      hash: null,
      output: null
    };
  }
}
export class Proposals {
  constructor(
    private db: postgres.Sql,
    private production: boolean,
    private adapter: ProposalAdapter = extractive,
    private timeout = 5000
  ) {}
  private enabled() {
    if (process.env.AI_PROPOSALS_ENABLED !== 'true') throw new ServiceUnavailableException();
  }
  private async result(tx: postgres.TransactionSql, id: string, hash: string) {
    const [row] =
      await tx`select a.id,a.version revision,a.model,a.prompt,a.policy,a.assessment,a.output,r.verdict,r.reason
 from ai_runs a left join ai_reviews r on r.run_id=a.id where a.id=${id} and a.input_hash=${hash}`;
    if (!row) throw new ConflictException();
    return runResult.parse(row);
  }
  async run(id: string, revision: number, actor: string, key: string) {
    this.enabled();
    const prior = async (tx: postgres.TransactionSql, hash: string) => {
      const [existing] = await tx<
        { id: string }[]
      >`select id from ai_runs where actor=${actor} and request_key=${key}`;
      return existing ? this.result(tx, existing.id, hash) : null;
    };
    const { packet, hash, existing } = await this.db.begin(async (tx) => {
      const packet = await snapshot(tx, id, revision, this.production);
      const hash = digest(packet);
      return { packet, hash, existing: await prior(tx, hash) };
    });
    if (existing) return existing;
    const result = await generate(this.adapter, packet, this.timeout);
    return this.db.begin(async (tx) => {
      this.enabled();
      if (digest(await snapshot(tx, id, revision, this.production)) !== hash)
        throw new ConflictException();
      const refs = packet.evidence.map(({ text, ...ref }) => ({ ...ref, hash: digest(text) }));
      await tx`insert into ai_runs(id,story_id,version,actor,request_key,model,prompt,schema_version,policy,input_hash,evidence_refs,output_hash,output,assessment,usage)
 values(${randomUUID()},${id},${revision},${actor},${key},${this.adapter.model},${this.adapter.prompt},'brief.v1',${policyVersion},${hash},
 ${JSON.stringify(refs)}::text::jsonb,${result.hash},${result.output ? JSON.stringify(result.output) : null}::text::jsonb,
 ${JSON.stringify(result.assessment)}::text::jsonb,${result.usage ? JSON.stringify(result.usage) : null}::text::jsonb) on conflict(actor,request_key) do nothing`;
      return (await prior(tx, hash))!;
    });
  }
  async latest(id: string, revision: number) {
    return this.db.begin(async (tx) => {
      const hash = digest(await snapshot(tx, id, revision, this.production));
      const [row] = await tx<
        { id: string }[]
      >`select id from ai_runs where story_id=${id} and version=${revision} and input_hash=${hash} order by created_at desc,id desc limit 1`;
      return { run: row ? await this.result(tx, row.id, hash) : null };
    });
  }
  async review(id: string, actor: string, input: ReturnType<typeof reviewInput.parse>) {
    return this.db.begin(async (tx) => {
      const hash = digest(await snapshot(tx, id, input.revision, this.production));
      await this.result(tx, input.runId, hash);
      await tx`insert into ai_reviews(run_id,actor,verdict,reason) values(${input.runId},${actor},${input.verdict},${input.reason}) on conflict do nothing`;
      const [row] =
        await tx`select actor,verdict,reason from ai_reviews where run_id=${input.runId}`;
      if (row?.actor !== actor || row.verdict !== input.verdict || row.reason !== input.reason)
        throw new ConflictException();
      return this.result(tx, input.runId, hash);
    });
  }
}
