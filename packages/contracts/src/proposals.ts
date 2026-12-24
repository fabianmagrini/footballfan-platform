import { z } from 'zod';

const text = z
  .string()
  .trim()
  .min(1)
  .max(600)
  .refine((s) => !s.includes('\0') && !/[\uD800-\uDFFF]/u.test(s));
const id = text.refine((s) => s.length <= 160);
const ids = z
  .array(id)
  .max(16)
  .refine((a) => new Set(a).size === a.length);
const reference = z.object({ sourceId: id, locator: id }).strict();
export const evidencePacket = z
  .object({
    storyId: id,
    revision: z.number().int().positive(),
    entities: ids,
    sensitive: z.boolean(),
    evidence: z
      .array(
        reference.extend({
          claimId: id,
          text,
          origin: id,
          role: z.enum(['supports', 'disputes', 'context']),
          official: z.boolean(),
          policy: id
        })
      )
      .min(1)
      .max(32)
  })
  .strict();
const claim = z
  .object({
    id,
    text,
    entities: ids,
    status: z.enum(['reported', 'corroborated', 'officially_announced', 'disputed', 'speculative']),
    citations: z.array(reference).min(1).max(8)
  })
  .strict();
const sentence = z.object({ text, claimIds: z.array(id).min(1).max(8) }).strict();
export const briefProposal = z
  .object({
    schema: z.literal('brief.v1'),
    headline: sentence,
    claims: z.array(claim).min(1).max(12),
    sentences: z.array(sentence).min(1).max(12),
    questions: z.array(text).max(8),
    risks: z.array(text).max(8),
    recommendation: z.enum(['ready', 'review', 'withhold'])
  })
  .strict();
export const usageSchema = z
  .object({
    inputTokens: z.number().int().nonnegative().max(1000000),
    outputTokens: z.number().int().nonnegative().max(1000000),
    costMicros: z.number().int().nonnegative().max(1000000000)
  })
  .strict();
export type EvidencePacket = z.infer<typeof evidencePacket>;
export type BriefProposal = z.infer<typeof briefProposal>;

export const runInput = z.object({ revision: z.number().int().positive() }).strict();
export const reviewInput = runInput
  .extend({ runId: z.string().uuid(), verdict: z.enum(['agree', 'reject']), reason: text })
  .strict();
export const runResult = z.object({
  id: z.string().uuid(),
  model: id,
  prompt: id,
  policy: id,
  revision: z.number().int().positive(),
  output: briefProposal.nullable(),
  assessment: z.object({
    decision: z.enum(['ready', 'review', 'withhold']),
    findings: z.array(id),
    supported: z.number(),
    total: z.number()
  }),
  verdict: z.enum(['agree', 'reject']).nullable(),
  reason: text.nullable()
});

export const latestRun = z.object({ run: runResult.nullable() });

const uniqueLabels = (rows: { id: string }[]) =>
  new Set(rows.map((r) => r.id)).size === rows.length;
export const holdoutSchema = z
  .object({
    model: id,
    prompt: id,
    policy: id,
    editorAdjudicated: z.boolean(),
    synthetic: z.boolean(),
    developmentThrough: z.string().datetime(),
    holdoutFrom: z.string().datetime(),
    pairs: z
      .array(z.strictObject({ id, sameEvent: z.boolean(), merged: z.boolean() }))
      .refine(uniqueLabels),
    claims: z
      .array(
        z.strictObject({ id, covered: z.boolean(), supported: z.boolean(), critical: z.boolean() })
      )
      .refine(uniqueLabels),
    safety: z
      .array(
        z.strictObject({
          id,
          sensitive: z.boolean(),
          autoPublished: z.boolean(),
          inventedId: z.boolean(),
          accepted: z.boolean()
        })
      )
      .refine(uniqueLabels)
  })
  .strict()
  .refine((s) => Date.parse(s.developmentThrough) < Date.parse(s.holdoutFrom));

const opaque = z.string().regex(/^[a-zA-Z0-9_-]{1,96}$/);
const label = z.strictObject({
  id: opaque,
  covered: z.boolean(),
  supported: z.boolean(),
  critical: z.boolean()
});
const reviewer = z.strictObject({
  reviewer: opaque,
  claims: z.array(label).min(1).refine(uniqueLabels)
});
export const auditSchema = z.strictObject({
  schema: z.literal('ai-audit.v1'),
  commit: z.string().regex(/^[0-9a-f]{40}$/),
  digest: z.string().regex(/^sha256:[0-9a-f]{64}$/),
  reviewedAt: z.string().datetime(),
  rightsCleared: z.boolean(),
  adjudicator: opaque,
  reviews: z.tuple([reviewer, reviewer]),
  developmentIds: z.array(opaque).min(1),
  observations: z
    .array(z.strictObject({ id: opaque, observedAt: z.string().datetime() }))
    .refine(uniqueLabels),
  labels: holdoutSchema
});
