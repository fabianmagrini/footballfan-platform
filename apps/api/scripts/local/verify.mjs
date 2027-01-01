import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import assert from 'node:assert/strict';
import { localOnly } from './database.mjs';
localOnly();
const home = mkdtempSync(join(tmpdir(), 'ff-demo-'));
function child(args, env = {}) {
  return spawn(process.execPath, args, {
    stdio: 'inherit',
    env: { ...process.env, HOME: home, ...env }
  });
}
async function run(args, env) {
  const [code] = await once(child(args, env), 'exit');
  assert.equal(code, 0, args.join(' '));
}
async function ready(proc, url) {
  for (let n = 0; n < 100 && proc.exitCode === null; n++) {
    await delay(150);
    const res = await fetch(url, { signal: AbortSignal.timeout(800) }).catch(() => null);
    if (res?.ok) return;
  }
  throw Error('Local process did not start');
}
async function finish(proc) {
  if (proc.exitCode === null && proc.signalCode === null) {
    const done = once(proc, 'exit');
    proc.kill();
    await done;
  }
}
const local = 'apps/api/scripts/local/';
const watch = spawn(process.execPath, ['scripts/dev.mjs'], {
  cwd: 'apps/api',
  stdio: ['ignore', 'ignore', 'inherit'],
  env: { ...process.env, API_PORT: '13771' }
});
try {
  await ready(watch, 'http://127.0.0.1:13771/api/v1/health');
} finally {
  await finish(watch);
}
try {
  await run([
    '--test',
    '--test-concurrency=1',
    'apps/web/scripts/build-guard.test.mjs',
    ...['database', 'persistence', 'stories', 'roles'].map((n) => local + n + '.check.mjs')
  ]);
  const demo = child(['apps/web/scripts/local-demo.mjs']);
  try {
    await ready(
      demo,
      process.env.FF_DEMO_CERT ? 'https://localhost:3000/demo' : 'http://localhost:3000/demo'
    );
    await run(['apps/web/scripts/local-journey.mjs'], {
      PLAYWRIGHT_BROWSERS_PATH:
        process.env.PLAYWRIGHT_BROWSERS_PATH ||
        join(
          process.env.HOME,
          process.platform === 'darwin' ? 'Library/Caches/ms-playwright' : '.cache/ms-playwright'
        )
    });
  } finally {
    await finish(demo);
  }
} finally {
  await run([local + 'database.mjs', 'stop']);
  rmSync(home, { recursive: true, force: true });
}
