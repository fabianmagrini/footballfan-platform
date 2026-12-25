import { profileName } from '@footballfan/contracts/profiles';
import type postgres from 'postgres';
import { z } from 'zod';

export const runtimeConfigSchema = z.object({
  FF_PROFILE: profileName.default('local'),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_PORT: z.coerce.number().int().positive().max(65535).default(3001),
  WEB_ORIGIN: z.string().url().default('http://localhost:3000'),
  DATABASE_URL: z.string().min(1).optional(),
  AUTOMATED_PUBLICATION_ENABLED: z
    .literal('false')
    .default('false')
    .transform(() => false)
});

export type RuntimeConfig = z.infer<typeof runtimeConfigSchema>;
export const loadRuntimeConfig = (environment: NodeJS.ProcessEnv): RuntimeConfig =>
  runtimeConfigSchema.parse(environment);

// Hold one connection for the shared slot. Work commits independently on a second connection.
export async function runBatch(
  db: postgres.Sql,
  policy: { parallel: number; batch: number; timeout: number },
  step: () => Promise<boolean>
) {
  const deadline = Date.now() + policy.timeout * 1000;
  return db.begin(async (tx) => {
    for (let i = 0; i < policy.parallel; i++) {
      const [lock] = await tx`select pg_try_advisory_xact_lock(5445220,${i}::int) as acquired`;
      if (!lock?.acquired) continue;
      for (let j = 0; j < policy.batch && Date.now() < deadline; j++) if (!(await step())) break;
      return true;
    }
    return false;
  });
}
