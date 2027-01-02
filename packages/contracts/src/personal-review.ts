import { executionReview } from './bootstrap.js';
import { z } from 'zod';

const time = z.iso.datetime({ precision: 3 });
const id = z.string().regex(/^[a-z0-9_-]{1,64}$/);
export const coverage = z
  .strictObject({
    open: z.int().min(4).max(20),
    close: z.int().max(23)
  })
  .refine((x) => x.close > x.open + 2);

export const incident = z.strictObject({
  schema: z.literal('personal-incident.v2'),
  id,
  related: id.optional(),
  category: z.enum([
    'availability',
    'performance',
    'security',
    'privacy',
    'safety',
    'data',
    'spend',
    'unknown'
  ]),
  severity: z.enum(['routine', 'critical']),
  detected: time,
  notifications: z
    .array(
      z.strictObject({ channel: z.enum(['mobile', 'email']), at: time, delivered: z.boolean() })
    )
    .max(100),
  acknowledged: time.optional(),
  action: z
    .strictObject({
      at: time,
      actor: z.enum(['owner', 'automation']),
      success: z.boolean(),
      evidence: id
    })
    .optional(),
  recovered: time.optional(),
  verification: z.strictObject({ at: time, evidence: id, ownerAt: time.optional() }).optional(),
  review: z.strictObject({ at: time, evidence: id }).optional(),
  closure: z
    .strictObject({
      at: time,
      method: z.enum(['owner', 'automatic']),
      reason: id,
      resolutionReceipt: id
    })
    .optional(),
  notesRef: id.optional()
});

export const incidentSnapshot = z.strictObject({
  schema: z.literal('personal-report.v1'),
  coverage,
  cutoff: time,
  historyFrom: time,
  incidents: z.array(incident).max(10000)
});

const project = z.string().regex(/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/);
const observation = z.iso.datetime();
export const foundationPrerequisites = z.strictObject({
  schema: z.literal('personal-prerequisites.v1'),
  commit: z.string().regex(/^[a-f0-9]{40}$/),
  suffix: z.string().regex(/^[0-9a-f]{8}$/),
  execution: executionReview,
  access: z.strictObject({
    readApprovedAt: observation,
    billingReadApprovedAt: observation,
    independentDirectory: z.literal(true),
    iamRestoration: z.literal(true),
    billingRecovery: z.literal(true),
    paymentsRecovery: z.literal(true),
    deviceFallback: z.literal(true),
    coverageVerified: z.literal(true)
  }),
  inventory: z.strictObject({
    observedAt: observation,
    adc: executionReview.shape.operator,
    parent: executionReview.shape.parent,
    complete: z.literal(true),
    existingProject: project,
    projects: z.array(z.strictObject({ id: project, name: z.string().trim().min(1) })).min(1),
    includesPendingDeletions: z.literal(true),
    capacity: z.int().min(2),
    existingExcluded: z.literal(true),
    policiesReviewed: z.literal(true),
    logging: z.strictObject({
      observedAt: observation,
      parent: executionReview.shape.parent,
      storageLocation: z.literal('australia-southeast1')
    })
  }),
  billing: z.strictObject({
    observedAt: observation,
    account: executionReview.shape.billing,
    open: z.literal(true),
    currency: z.literal('AUD'),
    completeInventory: z.literal(true),
    existingPersonalBudgets: z.literal(0),
    oneOwner: z.literal(true),
    recipientVerified: z.literal(true),
    linkAuthority: z.literal(true),
    budgetAuthority: z.literal(true),
    servicesReviewed: z.literal(true),
    serviceAddresses: z.array(z.string()).length(17),
    budget: z.strictObject({
      currency: z.literal('AUD'),
      target: z.int(),
      alerts: z.array(z.int()),
      forecast: z.int()
    })
  }),
  grant: z.strictObject({
    approvedAt: observation,
    grantedAt: observation,
    observedAt: observation,
    expires: observation,
    cleanupOwner: executionReview.shape.operator,
    domainCreationAbsent: z.literal(true),
    removalPlan: z.literal(true)
  })
});

export const removalReceipt = z.strictObject({
  operator: executionReview.shape.operator,
  parent: executionReview.shape.parent,
  role: z.literal('roles/resourcemanager.projectCreator'),
  grantStart: observation,
  checkedAt: observation,
  bindingAbsent: z.literal(true),
  effectiveCreationAbsent: z.literal(true),
  domainCreationAbsent: z.literal(true)
});
