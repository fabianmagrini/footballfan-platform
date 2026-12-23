import { z } from 'zod';

export const runtimeConfigSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_PORT: z.coerce.number().int().positive().max(65535).default(3001),
  WEB_ORIGIN: z.string().url().default('http://localhost:3000'),
  DATABASE_URL: z.string().min(1).optional(),
  AUTOMATED_PUBLICATION_ENABLED: z
    .string()
    .default('false')
    .transform((value) => value === 'true')
});

export type RuntimeConfig = z.infer<typeof runtimeConfigSchema>;
export const loadRuntimeConfig = (environment: NodeJS.ProcessEnv): RuntimeConfig =>
  runtimeConfigSchema.parse(environment);
