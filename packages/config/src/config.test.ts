import { it, expect } from 'vitest';
import { databaseTransport, loadRuntimeConfig } from './index.js';
it('defaults automation off', () =>
  expect(loadRuntimeConfig({}).AUTOMATED_PUBLICATION_ENABLED).toBe(false));
it('rejects invalid ports', () => expect(() => loadRuntimeConfig({ API_PORT: '65536' })).toThrow());

it('validates the selected profile before service startup', () => {
  expect(loadRuntimeConfig({}).FF_PROFILE).toBe('local');
  expect(loadRuntimeConfig({ FF_PROFILE: 'personal' }).FF_PROFILE).toBe('personal');
  expect(() => loadRuntimeConfig({ FF_PROFILE: 'prod' })).toThrow();
  expect(() =>
    loadRuntimeConfig({ FF_PROFILE: 'production', AUTOMATED_PUBLICATION_ENABLED: 'true' })
  ).toThrow();
});

it('pins private SQL address, CA and certificate identity and rejects overrides', () => {
  const env = {
    FF_PROFILE: 'personal',
    FF_SQL_IP: '10.12.0.2',
    FF_SQL_CA: '-----BEGIN CERTIFICATE-----',
    FF_SQL_NAME: 'test.australia-southeast1.sql.goog'
  };
  const url = 'postgres://fixture:synthetic@10.12.0.2/football';
  expect(databaseTransport(url, env)).toEqual({
    host: env.FF_SQL_IP,
    port: 5432,
    ssl: { ca: env.FF_SQL_CA, servername: env.FF_SQL_NAME, rejectUnauthorized: true }
  });
  for (const bad of [
    url + '?sslmode=disable',
    url.replace('0.2', '0.3'),
    url.replace('0.2', '0.2:5444'),
    'not-a-url'
  ])
    expect(() => databaseTransport(bad, env)).toThrow('Invalid private');
  for (const patch of [{ FF_SQL_IP: '8.8.8.8' }, { FF_SQL_NAME: 'example.org' }, { FF_SQL_CA: '' }])
    expect(() => databaseTransport(url, { ...env, ...patch })).toThrow('Invalid private');
  expect(databaseTransport(url, {})).toEqual({});
});
