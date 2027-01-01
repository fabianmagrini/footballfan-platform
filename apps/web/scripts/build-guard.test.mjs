import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { buildGuard } from './build-guard.mjs';
test('interrupted build stays blocked until restart', async (t) => {
  const root = pathToFileURL(mkdtempSync(tmpdir() + '/ff-guard-') + '/');
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(new URL('client/assets', root), { recursive: true });
  mkdirSync(new URL('server', root));
  const file = new URL('server/server.js', root);
  writeFileSync(file, 'one');
  const handle = buildGuard(root),
    next = () => 200;
  assert.equal(handle(null, next), 200);
  rmSync(file);
  assert.equal(handle(null, next).status, 503);
  writeFileSync(file, 'two');
  assert.match(await handle(null, next).text(), /restart/);
  assert.equal(buildGuard(root)(null, next), 200);
});
