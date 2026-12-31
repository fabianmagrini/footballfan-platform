import { z } from 'zod';
export const profileName = z.enum(['local', 'personal', 'beta', 'production']);
export type ProfileName = z.infer<typeof profileName>;
const common = {
  currency: 'AUD',
  postgres: 17,
  region: 'australia-southeast1',
  backupDays: 14,
  pitr: true,
  automaticPublication: false,
  aiEnabled: false,
  ingestionEnabled: false,
  publicAccess: false,
  cpu: 1,
  webMiB: 512,
  timeout: 120,
  retries: 3,
  slots: 1,
  min: 0,
  ha: false,
  provider: 'gcp'
};
const personal = {
  ...common,
  name: 'personal',
  tier: 'db-f1-micro',
  storage: 10,
  max: 2,
  concurrency: 20,
  apiMiB: 512,
  pool: 2,
  poll: 30,
  delivery: 15,
  rank: 30,
  deliveryBatch: 90,
  rankBatches: 2,
  batch: 15,
  sources: 15,
  requests: 750,
  parallel: 1,
  registration: 'invite',
  members: 25,
  trace: 0.01,
  retention: 14,
  target: 50,
  alerts: [15, 30, 40, 50],
  staging: 'local'
};
const beta = {
  ...personal,
  name: 'beta',
  tier: 'db-g1-small',
  storage: 20,
  max: 5,
  apiMiB: 1024,
  pool: 3,
  concurrency: 30,
  poll: 10,
  delivery: 1,
  deliveryBatch: 30,
  rankBatches: 1,
  rank: 5,
  batch: 30,
  sources: 75,
  requests: 11000,
  parallel: 2,
  registration: 'approved',
  members: 1000,
  trace: 0.05,
  retention: 30,
  target: 100,
  alerts: [50, 90, 120],
  staging: 'temporary'
};
const production = {
  ...beta,
  name: 'production',
  tier: 'db-custom-2-7680',
  storage: 50,
  ha: true,
  slots: 2,
  min: 1,
  max: 10,
  concurrency: 40,
  pool: 4,
  poll: 5,
  rank: 0,
  batch: 100,
  deliveryBatch: 100,
  sources: 500,
  requests: 150000,
  parallel: 3,
  registration: 'verified',
  members: 10000,
  trace: 0.1,
  retention: 90,
  target: 500,
  alerts: [250, 450, 500],
  staging: 'dedicated'
};
const local = {
  ...personal,
  name: 'local',
  delivery: 5,
  deliveryBatch: 100,
  rankBatches: 1,
  provider: 'local',
  region: 'loopback',
  tier: 'docker',
  max: 1,
  pool: 4,
  rank: 0,
  registration: 'fixture',
  members: 0,
  trace: 1,
  retention: 1,
  target: 0,
  alerts: [],
  backupDays: 0,
  pitr: false
};
const definitions = { local, personal, beta, production };
const count = z.number().int().positive();
const minutes = z
  .number()
  .int()
  .min(1)
  .max(60)
  .refine((n) => 60 % n === 0);
export const profileSchema = z
  .object({
    name: profileName,
    currency: z.literal('AUD'),
    postgres: z.literal(17),
    region: z.enum(['loopback', 'australia-southeast1']),
    provider: z.enum(['gcp', 'local']),
    backupDays: z.number().int().nonnegative(),
    pitr: z.boolean(),
    automaticPublication: z.literal(false),
    aiEnabled: z.literal(false),
    ingestionEnabled: z.literal(false),
    publicAccess: z.literal(false),
    cpu: z.literal(1),
    webMiB: count,
    apiMiB: count,
    timeout: count.max(300),
    retries: count.max(3),
    slots: count.max(2),
    min: z.number().int().nonnegative(),
    max: count.max(20),
    ha: z.boolean(),
    tier: z.enum(['docker', 'db-f1-micro', 'db-g1-small', 'db-custom-2-7680']),
    storage: count.min(10),
    pool: count.min(2).max(10),
    concurrency: count.max(80),
    poll: minutes,
    delivery: minutes,
    deliveryBatch: count.max(100),
    rankBatches: count.max(2),
    rank: z.union([z.literal(0), minutes]),
    batch: count.max(100),
    sources: count,
    requests: count,
    parallel: count.max(4),
    registration: z.enum(['fixture', 'invite', 'approved', 'verified']),
    members: z.number().int().nonnegative(),
    trace: z.number().min(0).max(1),
    retention: count,
    target: z.number().int().nonnegative(),
    alerts: z.array(count),
    staging: z.enum(['local', 'temporary', 'dedicated'])
  })
  .strict()
  .refine(
    (p) =>
      p.min <= p.max &&
      p.batch <= p.sources &&
      p.alerts.every((a, i) => a > (p.alerts[i - 1] ?? 0)),
    'Invalid capacity or alerts'
  )
  .refine(
    (p) =>
      p.name === 'local'
        ? p.provider === 'local' &&
          p.tier === 'docker' &&
          p.region === 'loopback' &&
          p.target === 0 &&
          p.alerts.length === 0 &&
          p.registration === 'fixture' &&
          p.members === 0 &&
          p.staging === 'local'
        : p.provider === 'gcp' &&
          p.region === 'australia-southeast1' &&
          p.pitr &&
          p.backupDays >= 14 &&
          p.target > 0 &&
          (p.name === 'personal'
            ? p.alerts.length === 4 && p.alerts[3] === p.target
            : p.alerts.length === 3) &&
          p.members > 0,
    'Invalid hosting policy'
  )
  .refine(
    (p) =>
      p.name === 'local' ||
      (p.name === 'personal'
        ? p.registration === 'invite' &&
          p.poll === 30 &&
          p.delivery === 15 &&
          p.rank === 30 &&
          p.deliveryBatch === 90 &&
          p.rankBatches === 2 &&
          p.staging === 'local' &&
          p.members <= 25 &&
          p.max <= 2 &&
          p.tier === 'db-f1-micro' &&
          p.sources <= 15 &&
          p.requests <= 750 &&
          p.parallel === 1 &&
          p.timeout <= 120
        : p.name === 'beta'
          ? p.registration === 'approved' &&
            p.staging === 'temporary' &&
            p.members <= 1000 &&
            p.tier === 'db-g1-small' &&
            p.max <= 5
          : p.registration === 'verified' &&
            p.tier === 'db-custom-2-7680' &&
            p.staging === 'dedicated'),
    'Profile policy mismatch'
  )
  .refine(
    (p) =>
      p.name === 'production'
        ? p.ha && p.slots === 2 && p.rank === 0 && p.min >= 1
        : p.min === 0 && !p.ha && p.slots === 1 && (p.name === 'local' || p.rank > 0),
    'Invalid topology'
  );
export function operatingProfile(input: unknown = 'local') {
  const name = profileName.parse(input);
  return profileSchema.parse(definitions[name]);
}
export type OperatingProfile = ReturnType<typeof operatingProfile>;
