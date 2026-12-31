import { projection, path } from './projection.mjs';
import { readFileSync } from 'node:fs';
import { plan, transition } from './plan.mjs';
import { personalScenarios } from './personal.mjs';
import { estimate } from './cost.mjs';
import { operatingProfile, profileName } from '../../packages/contracts/dist/profiles.js';
import assert from 'node:assert/strict';
const [command, name, other, ...extra] = process.argv.slice(2);
assert(extra.length === 0 || (command === 'transition' && extra.length === 1));
const p = operatingProfile(name);
let output;
switch (command) {
  case 'test':
    assert(other === undefined);
    assert.deepEqual(JSON.parse(readFileSync(path, 'utf8')), projection());
    output = (name ? [name] : profileName.options).map((n) => {
      const report = plan(n);
      assert(!report.provision && !report.activation);
      const transitions = profileName.options
        .filter((to) => to !== n)
        .map((to) => transition(n, to));
      assert(transitions.every((t) => !t.provision && t.rollback.length > 0));
      return {
        name: n,
        offlineChecks: 'passed',
        transitions: transitions.length,
        forecastAUD: report.forecast.monthly,
        withoutAllowancesAUD: report.forecast.withoutAllowances,
        unresolved: report.gates
      };
    });
    break;
  case 'plan':
    assert(!other);
    output = plan(p.name);
    break;
  case 'transition':
    assert(name && other);
    output = transition(
      name,
      other,
      extra.length ? JSON.parse(readFileSync(extra[0], 'utf8')) : undefined
    );
    break;
  case 'estimate':
    assert(
      other === undefined ||
        (name === 'personal' && ['scenarios', 'scenarios-free'].includes(other))
    );
    output = other
      ? personalScenarios(undefined, undefined, other === 'scenarios-free' ? 0 : undefined)
      : estimate(p);
    break;
  case 'compare': {
    assert(other);
    const a = estimate(p),
      b = estimate(operatingProfile(other));
    output = {
      from: p.name,
      to: other,
      monthlyDeltaAUD: Math.round((b.monthly - a.monthly) * 100) / 100,
      before: a,
      after: b
    };
    break;
  }
  case 'validate':
    assert(other === undefined);
    output = (name ? [name] : profileName.options).map((n) => operatingProfile(n).name);
    break;
  default:
    throw Error('Unknown offline command');
}
console.log(JSON.stringify(output, null, 2));
