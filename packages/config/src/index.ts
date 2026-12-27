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

// Named hosted profiles connect only to the provisioned address. SNI and
// certificate identity use the instance DNS SAN, even when dialing by IP.
export function databaseTransport(value: string, env: NodeJS.ProcessEnv = process.env) {
  if (profileName.parse(env.FF_PROFILE ?? 'local') === 'local') return {};
  try {
    const url = new URL(value);
    if (env.NODE_ENV === 'test' && ['127.0.0.1', 'localhost'].includes(url.hostname)) return {};
    const { FF_SQL_IP: host, FF_SQL_NAME: servername, FF_SQL_CA: ca } = env;
    if (
      !host ||
      !z.ipv4().safeParse(host).success ||
      !/^(10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.)/.test(host) ||
      url.hostname !== host ||
      !['postgres:', 'postgresql:'].includes(url.protocol) ||
      (url.port && url.port !== '5432') ||
      url.search ||
      url.hash ||
      !url.username ||
      !url.password ||
      url.pathname.length < 2 ||
      !servername ||
      !/^[a-z0-9-]+(?:\.[a-z0-9-]+)*\.sql\.goog$/.test(servername) ||
      !ca?.includes('-----BEGIN CERTIFICATE-----')
    )
      throw Error();
    return { host, port: 5432, ssl: { ca, servername, rejectUnauthorized: true } };
  } catch {
    throw Error('Invalid private PostgreSQL endpoint or trust settings');
  }
}
