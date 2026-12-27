import { z } from 'zod';
const id = z.string().regex(/^\S{1,180}$/);
const epoch = z.number().int().positive();
const common = z.object({
  sub: id,
  sid: id,
  iat: epoch,
  exp: epoch,
  act: z.never().optional(),
  impersonator: z.never().optional()
});
export const workosClaims = common.extend({ client_id: id, auth_time: epoch });
export const clerkClaims = common.extend({
  azp: z.string().url(),
  sts: z.literal('active'),
  fva: z.tuple([z.number().int().nonnegative(), z.number().int().min(-1)])
});
