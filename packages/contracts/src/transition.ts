import { z } from 'zod';
const digest = z.string().regex(/^sha256:[a-f0-9]{64}$/);
const ref = z.string().trim().min(1).max(180);
const common = {
  changeId: z.string().uuid(),
  environment: z.literal('production'),
  activeDigest: digest,
  observedAt: z.string().datetime(),
  schemaCompatible: z.literal(true),
  backupVerified: z.literal(true),
  destinationHealthy: z.literal(true),
  workersPaused: z.literal(true),
  changeRecord: ref
};
export const transitionSchema = z.discriminatedUnion('action', [
  z.strictObject({
    ...common,
    action: z.literal('promote'),
    canaryPercent: z.number().int().min(1).max(10),
    rollbackReady: z.literal(true)
  }),
  z.strictObject({
    ...common,
    action: z.literal('rollback'),
    incident: ref,
    writesReconciled: z.literal(true)
  })
]);
