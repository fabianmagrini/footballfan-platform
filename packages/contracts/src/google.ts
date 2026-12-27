import { z } from 'zod';
const project = z.string().regex(/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/);
export const googleProjects = z
  .object({ community: project, editorial: project })
  .strict()
  .refine((p) => p.community !== p.editorial);
const epoch = z.number().int().positive();
export const googleToken = z.object({
  iss: z.string(),
  aud: project,
  sub: z.string().min(1).max(128).regex(/^\S+$/),
  uid: z.string(),
  iat: epoch,
  auth_time: epoch,
  exp: epoch,
  email_verified: z.boolean(),
  footballfan_role: z.string(),
  firebase: z.object({
    tenant: z.never().optional(),
    sign_in_provider: z.literal('google.com'),
    sign_in_second_factor: z.string().optional()
  })
});
