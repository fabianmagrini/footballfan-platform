import { z } from 'zod';
export const surface = z.enum(['community', 'editorial']);
export type Surface = z.infer<typeof surface>;
export const auth0Settings = z
  .object({
    issuer: z.string().regex(/^https:\/\/[a-z0-9][a-z0-9-]*(?:\.[a-z0-9-]+)*\.auth0\.com\/$/),
    clientId: z.string().regex(/^[a-zA-Z0-9_-]{8,128}$/)
  })
  .strict();
export type Auth0Settings = z.infer<typeof auth0Settings>;
export const identityRole = z.enum(['contributor', 'moderator', 'editor', 'administrator']);
export const providerClaim = z
  .object({
    role: identityRole,
    verified: z.literal(true),
    mfa: z.boolean()
  })
  .strict();
export const mfaTime = z.number().int().positive();
export const mfaName = 'https://footballfan.com.au/mfa_at';
export const claimName = 'https://footballfan.com.au/identity';

export const signInConfig = z.discriminatedUnion('mode', [
  auth0Settings.extend({ mode: z.literal('auth0') }),
  z.object({ mode: z.literal('local') }).strict(),
  z.object({ mode: z.literal('disabled') }).strict()
]);
export type SignInConfig = z.infer<typeof signInConfig>;
export const sessionReceipt = z.object({ proof: z.string().regex(/^[A-Za-z0-9_-]{43}$/) }).strict();
