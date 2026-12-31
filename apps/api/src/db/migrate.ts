import { readFileSync } from 'node:fs';
import type postgres from 'postgres';
export const migrations = [
  [1, '001_reader.sql'],
  [2, '002_editorial.sql'],
  [3, '003_ingestion.sql'],
  [4, '004_community.sql'],
  [5, '005_proposals.sql'],
  [6, '006_reader_version.sql'],
  [7, '007_merges.sql'],
  [8, '008_accounts.sql'],
  [9, '009_safety.sql'],
  [10, '010_triage.sql'],
  [11, '011_discussion.sql'],
  [12, '012_discovery.sql'],
  [13, '013_poll_usage.sql'],
  [14, '014_membership.sql'],
  [15, '015_browser_sessions.sql'],
  [16, '016_mail.sql'],
  [17, '017_poll_rights.sql'],
  [18, '018_identity_grants.sql'],
  [19, '019_identity.sql'],
  [20, '020_factor_policy.sql'],
  [21, '021_member_receipts.sql']
] as const;
export async function requireSchema(db: postgres.ISql) {
  const rows = await db<{ version: number }[]>`select version from reader_migrations`;
  const applied = new Set(rows.map((row) => row.version));
  if (migrations.some(([version]) => !applied.has(version))) throw Error('Missing migration');
}
export async function migrate(db: postgres.Sql) {
  await db.begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(5445219)`;
    await tx`create table if not exists reader_migrations(version integer primary key, applied_at timestamptz default now())`;
    for (const [version, file] of migrations) {
      if ((await tx`select version from reader_migrations where version=${version}`).length)
        continue;
      await tx.unsafe(readFileSync(new URL('../../migrations/' + file, import.meta.url), 'utf8'));
      await tx`insert into reader_migrations(version) values(${version})`;
    }
  });
}
