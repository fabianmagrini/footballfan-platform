import pg from 'pg';
import { databaseTransport } from '@footballfan/config';

// Reuse hosted endpoint, CA and DNS verification. Never accept URL SSL overrides.
export function identityPool(value: string, schema = 'ff_identity') {
  if (!/^[a-z][a-z0-9_]{0,50}$/.test(schema)) throw Error('Invalid schema');
  const url = new URL(value);
  if (url.search || url.hash) throw Error('Unsupported identity URL options');
  const transport = databaseTransport(value);
  return new pg.Pool({
    host: url.hostname,
    port: Number(url.port || 5432),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: decodeURIComponent(url.pathname.slice(1)),
    ...transport,
    options: '-c search_path=' + schema,
    max: 1,
    connectionTimeoutMillis: 5000,
    idleTimeoutMillis: 10000
  });
}
