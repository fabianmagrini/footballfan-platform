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
