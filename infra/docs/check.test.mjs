import test from 'node:test';
import assert from 'node:assert/strict';
import { architecture, checkFile, decisions, trace } from './check.mjs';
import { normalize } from './references.mjs';
import { api, database, environment } from './inventory.mjs';
const check = (s) => checkFile('README.md', s);
test('checks local links and anchors including repeated headings', () => {
  check('# A\n# A\n[repeat](#a-1)\n[guide](docs/STATUS.md#next-decision)');
  for (const url of ['docs/not-a-guide.md', 'docs/STATUS.md#nonexistent', '../README.md'])
    assert.throws(() => check('[link](' + url + ')'));
  check('[external](https://example.invalid)');
});
test('checks root and filtered package scripts', () => {
  check('pnpm --filter @footballfan/api test');
  for (const cmd of [
    'pnpm missing-task',
    'pnpm run missing-task',
    'pnpm --filter @footballfan/web missing-task',
    'pnpm --filter fake test'
  ])
    assert.throws(() => check(cmd));
});
test('requires consecutive indexed ADRs and valid amendment numbers', () => {
  const names = ['0001-one.md'];
  decisions(names, '[0001](./0001-one.md)');
  assert.throws(() => decisions(names, ''));
  assert.throws(() => decisions(names, '[0001](./0001-one.md) superseded by 0002'));
  assert.throws(() => decisions(['0002-two.md'], '[0002](./0002-two.md)'));
});
test('requires complete section and launch numbering', () => {
  const spec = '## 19. Launch\n- Given story\n## 20. End';
  const map = '| 19 |\n| 20 |\n## Launch scenarios\n| 1 |';
  trace(spec, map);
  assert.throws(() => trace(spec, map.replace('20', '21')));
  assert.throws(() => trace(spec, map.replace('| 1 |', '')));
});
test('formatting is insignificant but contract changes are visible', () => {
  assert.equal(normalize('|  x | --- |'), normalize('| x | ----- |'));
  assert.notEqual(normalize('| PUT |'), normalize('| GET |'));
  assert.match(api(), /\/api\/v1\/feed/);
  assert.match(database(), /identity_grants/);
  assert(environment().includes('FF_GOOGLE_CLIENT_ID'));
});

test('workspace boundaries have a matching architecture entry', () => {
  const manifests = [
    { name: '@footballfan/api', dependencies: { '@footballfan/domain': 'workspace:*' } }
  ];
  architecture(manifests, '`api` → domain.');
  assert.throws(() => architecture(manifests, '`api` → none.'));
});
