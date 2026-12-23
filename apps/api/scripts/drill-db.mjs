import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import postgres from 'postgres';
import { migrate } from '../dist/db/migrate.js';
import { seed } from '../dist/db/seed.js';

function docker(args, input) {
  return execFileSync('docker', args, {
    input,
    timeout: 120000,
    maxBuffer: 32 * 1024 * 1024,
    stdio: ['pipe', 'pipe', 'pipe']
  });
}

// Always create a new disposable cluster. Never use a caller's database URL.
export async function drill(task, { empty = false } = {}) {
  const password = randomBytes(24).toString('hex');
  const id = docker([
    'run',
    '--pull=never',
    '--rm',
    '-d',
    '-p',
    '127.0.0.1::5432',
    '-e',
    'POSTGRES_PASSWORD=' + password,
    'footballfan-postgres:17-vector1'
  ])
    .toString()
    .trim();
  const pools = [];
  try {
    const port = docker(['port', id, '5432/tcp'])
      .toString()
      .trim()
      .match(/^127\.0\.0\.1:(\d+)$/)?.[1];
    if (!port) throw Error('Missing loopback mapping');
    const exec = (args, input) => docker(['exec', '-i', id, ...args], input);
    for (let i = 0; ; i++) {
      try {
        exec(['pg_isready', '-h', '127.0.0.1', '-U', 'postgres']);
        break;
      } catch {
        if (i >= 60) throw Error('PostgreSQL unavailable');
        await delay(500);
      }
    }
    function connect(database) {
      const db = postgres({
        host: '127.0.0.1',
        port: Number(port),
        user: 'postgres',
        password,
        database,
        connect_timeout: 5,
        max: 12,
        onnotice: () => {}
      });
      pools.push(db);
      return db;
    }
    const db = connect('postgres');
    if (!empty) {
      await migrate(db);
      await seed(db);
    }
    await task({ db, exec });
  } finally {
    try {
      await Promise.all(pools.map((db) => db.end({ timeout: 3 })));
    } finally {
      docker(['stop', '--time', '3', id]);
    }
  }
}
