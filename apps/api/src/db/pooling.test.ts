import { databaseTransport } from '@footballfan/config';
import postgres from 'postgres';
import { expect, it } from 'vitest';
import { identityPool } from '../auth/pool.js';

// Inspect lazy clients only. No SQL, sockets or external credentials required.
const url = 'postgres://fixture:fixture@127.0.0.1:5432/fixture';

it('exposes Postgres.js preparation defaults and a per-client opt-out', async () => {
  const direct = postgres(url);
  const candidate = postgres(url, { prepare: false });
  try {
    expect(direct.options.prepare).toBe(true);
    expect(candidate.options.prepare).toBe(false);
    expect(direct.options.prepare).toBe(true);
  } finally {
    await Promise.all([direct.end(), candidate.end()]);
  }
});

it('retains the identity schema startup option and isolated pool size', async () => {
  const pool = identityPool(url);
  try {
    expect(pool.options.options).toBe('-c search_path=ff_identity');
    expect(pool.options.max).toBe(1);
    expect(pool.totalCount).toBe(0);
  } finally {
    await pool.end();
  }
});

it('does not silently redirect the hosted Cloud SQL transport to a pooler', () => {
  const env = {
    FF_PROFILE: 'personal',
    FF_SQL_IP: '10.0.0.1',
    FF_SQL_NAME: 'fixture.sql.goog',
    FF_SQL_CA: '-----BEGIN CERTIFICATE-----'
  };
  const host = 'postgres://fixture:fixture@10.0.0.1';
  const direct = host + ':5432/fixture';
  expect(databaseTransport(direct, env)).toMatchObject({
    ssl: { ca: env.FF_SQL_CA, servername: env.FF_SQL_NAME, rejectUnauthorized: true }
  });
  expect(() => databaseTransport(direct, { ...env, FF_SQL_CA: '' })).toThrow('Invalid private');
  expect(() => databaseTransport(direct + '?sslmode=disable', env)).toThrow('Invalid private');
  expect(() => databaseTransport(direct.replace('10.0.0.1', '10.0.0.2'), env)).toThrow(
    'Invalid private'
  );
  expect(() => databaseTransport(host + ':6432/fixture', env)).toThrow('Invalid private');
  expect(() =>
    databaseTransport(host + ':5432/fixture', { ...env, FF_SQL_NAME: 'pool.internal' })
  ).toThrow('Invalid private');
});

it('keeps production and isolated fixture schema options separate across lazy pools', async () => {
  const primary = identityPool(url);
  const isolated = identityPool(url, 'fixture_42_identity');
  try {
    expect(isolated.options.options).toBe('-c search_path=fixture_42_identity');
    expect(primary.options.options).toBe('-c search_path=ff_identity');
    expect(primary.totalCount + isolated.totalCount).toBe(0);
  } finally {
    await Promise.all([primary.end(), isolated.end()]);
  }
});

it('rejects multiple paths and extra startup settings in the identity schema', () => {
  for (const schema of [
    'ff_identity,public',
    'ff_identity -c statement_timeout=0',
    'a'.repeat(64),
    ''
  ]) {
    expect(() => identityPool(url, schema)).toThrow('Invalid schema');
  }
});

it('rejects identity URL overrides before opening a client', () => {
  for (const suffix of ['?options=-c%20search_path%3Dpublic', '?search_path=public', '#public']) {
    expect(() => identityPool(url + suffix)).toThrow('Unsupported identity URL options');
  }
});

it('keeps the monitor startup timeout when disabling preparation for qualification', async () => {
  const candidate = postgres(url, {
    max: 1,
    connect_timeout: 3,
    connection: { statement_timeout: 5000 },
    prepare: false
  });
  try {
    expect(candidate.options).toMatchObject({
      max: 1,
      connect_timeout: 3,
      connection: { statement_timeout: 5000 },
      prepare: false
    });
  } finally {
    await candidate.end();
  }
});
