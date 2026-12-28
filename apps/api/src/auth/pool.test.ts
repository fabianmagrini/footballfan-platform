import { it, expect } from 'vitest';
import { identityPool } from './pool.js';
import { getMigrations } from 'better-auth/db/migration';
import { twoFactor } from 'better-auth/plugins';
const url = process.env.TEST_DATABASE_URL;
it('refuses connection overrides', () => {
  expect(() => identityPool('postgres://db/app?sslmode=disable')).toThrow();
  expect(() => identityPool('postgres://db/app', 'public,other')).toThrow();
});
it.skipIf(!url)('isolates auth tables and bounds concurrent connections', async () => {
  const schema = 'auth_' + crypto.randomUUID().replaceAll('-', '');
  const pool = identityPool(url!, schema);
  try {
    await pool.query('create schema ' + schema);
    const config = { database: pool, plugins: [twoFactor({ allowPasswordless: true })] };
    await (await getMigrations(config)).runMigrations();
    expect((await getMigrations(config)).toBeCreated).toHaveLength(0);
    const results = await Promise.all(
      Array.from({ length: 4 }, () =>
        pool.query<{ name: string }>('select current_schema() as name, count(*) from "user"')
      )
    );
    expect(results.every((r) => r.rows[0]?.name === schema)).toBe(true);
    expect(pool.totalCount).toBe(1);
  } finally {
    await pool.query('drop schema if exists ' + schema + ' cascade');
    await pool.end();
  }
});
