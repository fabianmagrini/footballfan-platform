import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { plan, reviewedCeilings } from './plan.mjs';
const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8');
test('forecast increases and budget changes require review', () => {
  for (const [name, target, baseline] of [
    ['local', 0, 0],
    ['personal', 50, 49.19],
    ['beta', 100, 191.18],
    ['production', 500, 942.92]
  ]) {
    const p = plan(name);
    assert.equal(p.forecast.target, target);
    assert.equal(reviewedCeilings[name], baseline);
    assert.equal(
      p.gates.includes('exceeds reviewed OP forecast ceiling'),
      p.forecast.monthly > baseline
    );
    // Freeze the OP workload comparison so repricing cannot hide a capacity increase.
    const q = p.profile;
    const legacy = { personal: [0.022, 5, 2], beta: [0.075, 35, 8], production: [0.55, 100, 45] };
    if (name !== 'local') {
      const [db, active, network] = legacy[name];
      const components = [
        db * 730,
        q.storage * 0.32 * (q.ha ? 2 : 1),
        (q.min * q.slots * 730 + active) * 0.19,
        q.rank ? 0 : 730 * 0.08,
        p.forecast.runs * 0.002,
        q.retention * 0.05,
        network
      ];
      assert(
        components.reduce((sum, c) => sum + Math.round(c * 100), 0) <= Math.round(baseline * 100),
        name + ' OP workload regression'
      );
    }
    assert.equal(p.gates.includes('over target'), p.forecast.monthly > target);
  }
});
test('profile commands and CI stay offline for infrastructure', () => {
  const scripts = JSON.parse(read('../../package.json')).scripts;
  for (const [key, value] of Object.entries(scripts)) {
    if (key.startsWith('profile:') || key === 'test:profiles')
      assert.match(
        value,
        /^node (?:infra\/profiles\/cli\.mjs (?:validate|compare|estimate|plan|transition|test)|--test infra\/profiles\/\*\.test\.mjs|infra\/profiles\/projection\.mjs && prettier --write infra\/hosting\/gcp\/profiles\.json infra\/hosting\/bootstrap\/personal-budget\.json)$/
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
