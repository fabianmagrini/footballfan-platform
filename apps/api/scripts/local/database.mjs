import { execFileSync } from 'node:child_process';
import { mkdirSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';
import { randomBytes } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import postgres from 'postgres';
import { migrate } from '../../dist/db/migrate.js';
import { stories } from './stories.mjs';
import { seed } from '../../dist/db/seed.js';

const root = join(homedir(), '.footballfan', 'local-17');
const cluster = join(root, 'data'),
  password = join(root, 'password');
export function demoSecret() {
  const key = join(root, 'demo-key');
  if (!existsSync(key))
    writeFileSync(key, randomBytes(48).toString('base64url'), { flag: 'wx', mode: 0o600 });
  return readFileSync(key, 'utf8');
}
export function localOnly(env = process.env) {
  if (
    (env.FF_PROFILE ?? 'local') !== 'local' ||
    env.NODE_ENV === 'production' ||
    Object.keys(env).some(
      (k) => k.endsWith('DATABASE_URL') || k.startsWith('FF_GOOGLE_') || k === 'FF_IDENTITY_SECRET'
    )
  )
    throw Error('Local only. Unset database and managed identity settings.');
}
function run(bin, ...args) {
  try {
    return execFileSync(join(process.env.PG_BIN || '', bin), args, {
      encoding: 'utf8',
      env: { PATH: process.env.PATH, HOME: homedir(), LC_ALL: 'C' }
    });
  } catch (error) {
    if (error.code === 'ENOENT')
      throw Error('PostgreSQL 17 binaries required. Set PG_BIN to their bin directory.');
    throw error;
  }
}
function control(...args) {
  return run('pg_ctl', '-D', cluster, ...args);
}
export function stop() {
  localOnly();
  control('stop', '-m', 'fast');
}
export async function prepare() {
  localOnly();
  if (!/PostgreSQL\) 17\./.test(run('pg_ctl', '--version')))
    throw Error('Use PostgreSQL 17 binaries via PG_BIN');
  mkdirSync(root, { recursive: true, mode: 0o700 });
  if (!existsSync(password))
    writeFileSync(password, randomBytes(32).toString('hex'), { flag: 'wx', mode: 0o600 });
  if (!existsSync(join(cluster, 'PG_VERSION')))
    run(
      'initdb',
      '-D',
      cluster,
      '-U',
      'footballfan',
      '--encoding=UTF8',
      '--auth=scram-sha-256',
      '--pwfile=' + password
    );
  try {
    control('status');
  } catch {
    control('start', '-w', '-l', join(root, 'postgres.log'), '-o', "-h 127.0.0.1 -p 55478 -k ''");
  }
  const url =
    'postgres://footballfan:' + readFileSync(password, 'utf8').trim() + '@127.0.0.1:55478/postgres';
  const db = postgres(url, { max: 1, onnotice: () => {} });
  try {
    const [row] = await db`select current_setting('data_directory') as path`;
    if (row.path !== cluster) throw Error('Unexpected PostgreSQL cluster');
    await migrate(db);
    await seed(db);
    await stories(db);
  } finally {
    await db.end();
  }
  return url;
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv[2] === 'stop') stop();
  else {
    await prepare();
    console.log('Local PostgreSQL ready on 127.0.0.1:55478');
  }
}
