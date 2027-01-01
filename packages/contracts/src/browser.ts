import { z } from 'zod';
export const authorizationTarget = z
  .object({ url: z.url().refine((s) => new URL(s).origin === 'https://accounts.google.com') })
  .strict();
export const enrolledSeed = z
  .object({ expiresAt: z.string().datetime(), uri: z.string().startsWith('otpauth://totp/') })
  .strict();
export const accountStatus = z
  .object({
    moderator: z.boolean(),
    participate: z.boolean(),
    editorial: z.boolean(),
    enrolled: z.boolean()
  })
  .strict();
