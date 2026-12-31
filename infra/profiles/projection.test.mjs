import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { projection, path, budgetPath } from './projection.mjs';
test('Terraform uses the exact cloud profiles from contracts', () => {
  const profiles = JSON.parse(readFileSync(path, 'utf8'));
  assert(!profiles.local);
  assert.deepEqual(profiles, projection());
});

test('bootstrap carries only the Personal budget from the reviewed profile', () => {
  const { currency, target, alerts } = projection().personal;
  assert.deepEqual(JSON.parse(readFileSync(budgetPath, 'utf8')), { currency, target, alerts });
});
