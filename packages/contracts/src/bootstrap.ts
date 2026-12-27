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
