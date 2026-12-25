import test from 'node:test';
import assert from 'node:assert/strict';
import { transition, plan } from './plan.mjs';
import { profileName } from '../../packages/contracts/dist/profiles.js';
for (const name of profileName.options)
  test(name + ' offline plan and transitions', () => {
    const p = plan(name);
    assert.equal(p.provision, false);
    assert.equal(p.activation, false);
    assert.equal(p.hosting === null, name === 'local');
    for (const to of profileName.options) {
      if (to === name) {
        assert.throws(() => transition(name, to));
        continue;
      }
      const move = transition(name, to);
      assert.equal(move.target.profile.name, to);
      assert.notEqual(move.direction, transition(to, name).direction);
      assert(move.rollback.length >= 3);
      assert(move.risks.some((s) => s.includes('inventory')));
    }
  });
test('downgrade cannot silently lose capacity', () => {
  const move = transition('production', 'personal', { members: 26, sources: 16, usedGiB: 10 });
  assert.equal(move.risks.filter((s) => s.includes('capacity')).length, 3);
  assert(move.risks.some((s) => s.includes('shrink')));
  assert.throws(() => transition('beta', 'personal', {}));
});
