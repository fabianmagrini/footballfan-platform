import { z } from 'zod';

const ref = z.string().trim().min(1).max(256);
const stamp = z.string().datetime();
const days = z.number().int().positive();
const permission = z.enum(['links', 'fetch', 'headline', 'summary', 'ai']);
const permissions = z
  .array(permission)
  .min(1)
  .refine((rows) => new Set(rows).size === rows.length);
const unique = (rows: { id: string }[]) => new Set(rows.map((row) => row.id)).size === rows.length;
const identity = { id: ref, domain: ref, terms: ref, version: z.string().regex(/^[1-9]\d*$/) };
export const registrySnapshot = z.strictObject({
  capturedAt: stamp,
  sources: z
    .array(
      z.strictObject({
        ...identity,
        method: z.enum(['rss', 'atom', 'api', 'official']),
        reviewedAt: stamp,
        reviewer: ref,
        enabledUses: permissions
      })
    )
    .min(1)
    .refine(unique)
});
export const sourceGrant = z.strictObject({
  ...identity,
  approvedUses: permissions,
  expiresAt: stamp,
  retentionDays: days,
  revocationTest: ref
});
export const retentionClasses = [
  'source',
  'accounts',
  'community',
  'moderation',
  'editorial',
  'ai',
  'telemetry',
  'backups'
] as const;
const rule = z.strictObject({
  owner: ref,
  purpose: ref,
  trigger: ref,
  days,
  disposition: z.enum(['delete', 'redact', 'anonymise', 'expire']),
  procedure: ref,
  testEvidence: ref
});
export const governanceSchema = z.strictObject({
  retention: z.strictObject({
    schedule: z.record(z.enum(retentionClasses), rule),
    holdProcedure: ref,
    restoreReconciliation: ref,
    exportTest: ref,
    deletionTest: ref
  }),
  grants: z.array(sourceGrant).min(1).refine(unique)
});

export const operationChecks = [
  'retention',
  'sourceRights',
  'moderationCoverage',
  'editorialCoverage',
  'operations'
] as const;
export const incidents = ['safety', 'withdrawal', 'source', 'ai', 'rollback', 'recovery'] as const;
const duty = z.strictObject({
  primary: ref,
  backup: ref,
  from: stamp,
  through: stamp,
  escalation: ref,
  handoff: ref
});
const exercise = z.strictObject({
  lead: ref,
  detected: stamp,
  acknowledged: stamp,
  contained: stamp,
  verified: stamp,
  evidence: ref,
  openBlockers: z.literal(0)
});
export const operationsSchema = z.strictObject({
  schema: z.literal('operations.v1'),
  commit: z.string().regex(/^[a-f0-9]{40}$/),
  digest: z.string().regex(/^sha256:[a-f0-9]{64}$/),
  registrySha256: z.string().regex(/^[a-f0-9]{64}$/),
  environment: z.literal('staging'),
  governance: governanceSchema,
  coverage: z.record(z.enum(['operations', 'moderationCoverage', 'editorialCoverage']), duty),
  moderation: z.strictObject({
    safetyEscalation: ref,
    appeals: ref,
    abuseControls: ref,
    privateReports: ref
  }),
  editorial: z.strictObject({
    publicationGate: ref,
    corrections: ref,
    withdrawals: ref,
    manualFallback: ref
  }),
  exercises: z.record(z.enum(incidents), exercise),
  recoveryPoint: stamp,
  approvals: z.record(
    z.enum(operationChecks),
    z.strictObject({
      owner: ref,
      at: stamp,
      approved: z.literal(true),
      evidence: z.url({ protocol: /^https$/ })
    })
  )
});
