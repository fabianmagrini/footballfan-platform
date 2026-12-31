import { z } from 'zod';
import { profileName } from './profiles.js';

export const stateTarget = z.tuple([
  profileName.exclude(['local']),
  z.string().regex(/^[a-z0-9]{6,8}$/),
  z.enum(['bootstrap', 'hosting'])
]);
export const backendMetadata = z.object({
  backend: z.object({
    type: z.literal('gcs'),
    config: z.record(z.string(), z.unknown())
  })
});

export const planIdentity = z.object({
  variables: z.object({
    profile: z.object({ value: z.string() }),
    suffix: z.object({ value: z.string() }).optional(),
    project: z.object({ value: z.string() }).optional()
  })
});
const lineageId = z.string().regex(/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i);
export const snapshot = z.object({
  version: z.literal(4),
  lineage: lineageId,
  serial: z.number().int().nonnegative(),
  resources: z.array(
    z.object({
      module: z.string().optional(),
      mode: z.string(),
      type: z.string(),
      name: z.string(),
      instances: z.array(
        z.object({
          attributes: z.object({
            project: z.string().nullish(),
            project_id: z.string().nullish(),
            name: z.string().nullish()
          })
        })
      )
    })
  )
});
export const recoveryEvidence = z.tuple([
  lineageId,
  z.string().regex(/^(0|[1-9][0-9]*)$/),
  z.string().regex(/^[0-9a-f]{64}$/)
]);

export const prerequisiteIds = [
  'PRE-01',
  'PRE-02',
  'PRE-03',
  'PRE-04',
  'PRE-05',
  'PRE-06',
  'PRE-07',
  'PRE-08',
  'PRE-09',
  'PRE-10',
  'PRE-11',
  'PRE-12'
] as const;
export const preflightEvidence = z.strictObject({
  profile: profileName.exclude(['local']),
  project: z.string().regex(/^ff-staging-(personal|beta|production)-[a-z0-9]{6,8}$/),
  commit: z.string().regex(/^[0-9a-f]{40}$/),
  digest: z.string().regex(/^sha256:[0-9a-f]{64}$/),
  personalPlan: z
    .strictObject({
      binary: z.string().regex(/^[0-9a-f]{64}$/),
      rendering: z.string().regex(/^[0-9a-f]{64}$/),
      backend: z.string().regex(/^[0-9a-f]{64}$/)
    })
    .optional(),
  reviews: z.partialRecord(
    z.enum(prerequisiteIds),
    z.strictObject({
      approved: z.boolean(),
      owner: z.string().trim().min(1),
      at: z.iso.datetime(),
      evidence: z.url({ protocol: /^https$/ })
    })
  )
});

// Protected local evidence. Never accept this record as cloud authorization.
const sha256 = z.string().regex(/^[0-9a-f]{64}$/);
const operator = z.string().regex(/^user:[a-z0-9._+-]+@footballfan\.com\.au$/);
const binding = z.strictObject({
  principal: z.string().min(1),
  role: z.string().min(1),
  resource: z.string().min(1)
});
export const executionReview = z.strictObject({
  operator,
  observedOperator: operator,
  parent: z.string().regex(/^organizations\/[1-9]\d*$/),
  billing: z.string().regex(/^[0-9A-F]{6}-[0-9A-F]{6}-[0-9A-F]{6}$/),
  workspace: z.literal('default'),
  workspaceEncrypted: z.literal(true),
  recoveryAccessVerified: z.literal(true),
  inheritedAccessReviewed: z.literal(true),
  keysAbsent: z.literal(true),
  providerLock: sha256,
  bindings: z.array(binding),
  expires: z.iso.datetime(),
  reviewed: z.iso.datetime()
});

export const reviewedSeed = z.strictObject({
  execution: executionReview,
  inputs: sha256,
  binary: sha256,
  plan: sha256,
  prior: z.literal('never-started'),
  budgetOwnerConfirmed: z.literal(true),
  source: sha256
});
export const seedInputs = z.strictObject({
  profile: z.literal('personal'),
  suffix: z.string().regex(/^[a-f0-9]{8}$/),
  parent: z.string(),
  billing_account: z.string(),
  personal_alert_email: z.email()
});
const change = z.object({
  address: z.string(),
  mode: z.enum(['managed', 'data']),
  previous_address: z.never().optional(),
  deposed: z.never().optional(),
  change: z.object({
    actions: z.array(z.string()),
    after: z.unknown(),
    importing: z.never().optional()
  })
});
export const reviewedPlan = z.object({
  format_version: z.string().regex(/^1\.\d+$/),
  complete: z.literal(true),
  errored: z.literal(false),
  applyable: z.boolean(),
  resource_changes: z.array(change),
  resource_drift: z.array(z.unknown()).max(0).optional(),
  action_invocations: z.array(z.unknown()).max(0).optional(),
  deferred_changes: z.array(z.unknown()).max(0).optional(),
  output_changes: z.record(z.string(), z.object({ actions: z.array(z.string()) })).optional(),
  variables: z.record(z.string(), z.object({ value: z.unknown() }))
});

const generation = z.string().regex(/^[1-9][0-9]*$/);
const objectReceipt = z.strictObject({
  copy: recoveryEvidence,
  bucket: z.string(),
  object: z.string(),
  generation,
  keyVersion: z.string(),
  keyEnabled: z.literal(true)
});
const remoteReview = z.strictObject({
  execution: executionReview,
  writersFrozen: z.literal(true),
  lockAbsent: z.literal(true),
  auditPreserved: z.literal(true),
  recoveryCopyVerified: z.literal(true),
  crossRootDenied: z.literal(true),
  keyInventoryVerified: z.literal(true),
  bucketControlsVerified: z.literal(true)
});
export const migrationReview = remoteReview.extend({
  source: recoveryEvidence,
  destination: z.literal('empty-no-history'),
  seed: z.literal('complete'),
  hosting: z.literal('empty-no-history')
});
export const recoveryReview = remoteReview.extend({
  source: objectReceipt,
  current: objectReceipt,
  ifGenerationMatch: generation,
  displacedCopy: sha256,
  isolatedRehearsal: z.literal(true),
  inventoryReconciled: z.literal(true),
  generationHistoryVerified: z.literal(true),
  approvedRestore: z.literal(true)
});
export const handoff = z.strictObject({
  remote: objectReceipt,
  lockContentionDenied: z.literal(true),
  plan: sha256,
  metadata: sha256
});
export const stateInventory = z.object({
  resources: z.array(
    z.object({
      mode: z.enum(['managed', 'data']),
      type: z.string(),
      name: z.string(),
      module: z.string().optional(),
      instances: z.array(
        z.object({
          index_key: z.union([z.string(), z.int()]).optional(),
          deposed: z.never().optional(),
          status: z.literal('ready').optional()
        })
      )
    })
  )
});

export const stateReview = z.discriminatedUnion('phase', [
  z.strictObject({ phase: z.literal('seed'), review: reviewedSeed }),
  z.strictObject({ phase: z.literal('migration'), review: migrationReview }),
  z.strictObject({ phase: z.literal('migrated'), review: migrationReview, result: handoff }),
  z.strictObject({ phase: z.literal('recovery'), review: recoveryReview }),
  z.strictObject({
    phase: z.literal('recovered'),
    review: recoveryReview,
    result: handoff.extend({ matchedGeneration: generation })
  })
]);

const pinnedVersion = z.string().regex(/^[1-9]\d*$/);
export const personalLaunchInputs = z.strictObject({
  project: z.string().regex(/^ff-staging-personal-[0-9a-f]{8}$/),
  profile: z.literal('personal'),
  active_slot: z.literal('blue'),
  images: z.strictObject({
    blue: z.strictObject({ web: z.string(), api: z.string(), worker: z.string() })
  }),
  db_secret_version: pinnedVersion,
  job_slot: z.null().optional(),
  billing: z.null().optional(),
  expires_at: z.null().optional(),
  private_https: z.null().optional(),
  personal_maintenance: z.literal(true),
  spend_hold: z.literal(false),
  personal_budget_delivery: z.strictObject({
    project: z.string(),
    role_email_received: z.literal(true),
    channel_email_received: z.literal(true),
    rules_restored: z.literal(true)
  }),
  rotation: z.strictObject({
    oldest_issued_at: z.iso.datetime({ offset: true }),
    job_versions: z.strictObject({})
  }),
  identity: z.strictObject({
    client_id: z.string().regex(/^[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/),
    identity_version: pinnedVersion,
    secret_version: pinnedVersion,
    google_version: pinnedVersion,
    session_version: pinnedVersion,
    community_version: pinnedVersion,
    editor_version: pinnedVersion
  }),
  private_sql: z.strictObject({
    connection_limit: z.int().min(54).max(600),
    ca_pem: z
      .string()
      .regex(/^-----BEGIN CERTIFICATE-----[\s\S]+-----END CERTIFICATE-----\s*$/)
      .refine((v) => !v.includes('PRIVATE KEY'))
  })
});

export const foundationReview = z.strictObject({
  seed: reviewedSeed,
  billingAuthorityVerified: z.literal(true),
  regionalDefaultsVerified: z.literal(true),
  loggingDefault: z.strictObject({
    parent: executionReview.shape.parent,
    storageLocation: z.literal('australia-southeast1'),
    observedAt: z.iso.datetime()
  }),
  temporaryAccessVerified: z.literal(true),
  existingProjectExcluded: z.literal(true),
  owner: operator
});

export const foundationDecision = z.strictObject({
  scope: z.literal('personal-gcp-05-06-first-seed-only'),
  request: sha256,
  owner: operator,
  decided: z.iso.datetime(),
  decision: z.enum(['approve', 'decline'])
});
