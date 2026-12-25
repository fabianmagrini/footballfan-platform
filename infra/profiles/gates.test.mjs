import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { plan } from './plan.mjs';
const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8');
test('forecast increases and budget changes require review', () => {
  for (const [name, target, baseline] of [
    ['local', 0, 0],
    ['personal', 30, 49.19],
    ['beta', 100, 191.18],
    ['production', 500, 942.92]
  ]) {
    const p = plan(name);
    assert.equal(p.forecast.target, target);
    assert(p.forecast.monthly <= baseline, name + ' forecast regression');
    assert.equal(p.gates.includes('over target'), p.forecast.monthly > target);
  }
});
test('profile commands and CI stay offline for infrastructure', () => {
  const scripts = JSON.parse(read('../../package.json')).scripts;
  for (const [key, value] of Object.entries(scripts)) {
    if (key.startsWith('profile:') || key === 'test:profiles')
      assert.match(
        value,
        /^node (?:infra\/profiles\/cli\.mjs (?:validate|compare|estimate|plan|transition|test)|--test infra\/profiles\/\*\.test\.mjs|infra\/profiles\/projection\.mjs && prettier --write infra\/hosting\/gcp\/profiles\.json)$/
      );
  }
  for (const name of readdirSync(new URL('.', import.meta.url)).filter(
    (n) => n.endsWith('.mjs') && !n.endsWith('.test.mjs')
  )) {
    assert.doesNotMatch(
      read(name),
      /child_process|node:(?:net|http|tls)|fetch\s*\(|process\.env|\b(?:gcloud|terraform|tofu)\s+(?:apply|destroy|import)\b/i
    );
  }
  const ci = read('../../.github/workflows/ci.yml');
  assert.match(ci, /run: pnpm test:profiles/);
  assert.doesNotMatch(
    ci + read('../hosting/check.sh'),
    /\b(?:terraform|tofu)\s+(?:apply|destroy|import)\b/
  );
});
