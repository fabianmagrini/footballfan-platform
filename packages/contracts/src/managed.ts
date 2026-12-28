import { z } from 'zod';
const connection = z
  .string()
  .regex(/^postgres(ql)?:\/\//)
  .url();
export const managedSettings = z.object({
  FF_PROFILE: z.enum(['personal', 'beta', 'production']),
  WEB_ORIGIN: z.url().refine((s) => s.startsWith('https://') && new URL(s).origin === s),
  FF_IDENTITY_SECRET: z.string().min(32),
  FF_GOOGLE_CLIENT_ID: z.string().min(8),
  FF_GOOGLE_CLIENT_SECRET: z.string().min(16),
  IDENTITY_DATABASE_URL: connection,
  SESSION_DATABASE_URL: connection,
  COMMUNITY_DATABASE_URL: connection,
  EDITOR_DATABASE_URL: connection
});
export type ManagedSettings = z.infer<typeof managedSettings>;
export const startInput = z
  .object({
    invitation: z
      .string()
      .regex(/^[\w-]{43}$/)
      .optional()
  })
  .strict();
export const setupInput = z.object({ ticket: z.string().regex(/^[\w-]{43}$/) }).strict();
export const challengeInput = z.object({ code: z.string().regex(/^\d{6}$/) }).strict();
