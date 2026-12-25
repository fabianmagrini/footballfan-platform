import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { projection, path } from './projection.mjs';
test('Terraform uses the exact cloud profiles from contracts', () => {
  const profiles = JSON.parse(readFileSync(path, 'utf8'));
  assert(!profiles.local);
  assert.deepEqual(profiles, projection());
});
