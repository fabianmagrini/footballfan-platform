import test from 'node:test';
import assert from 'node:assert/strict';
import { localOnly } from './database.mjs';
test('reject external configuration before any cluster operations', () => {
  localOnly({});
  for (const env of [
    { FF_PROFILE: 'personal' },
    { NODE_ENV: 'production' },
    { DATABASE_URL: 'postgres://localhost/db' },
    { FF_GOOGLE_CLIENT_ID: 'client' }
  ])
    assert.throws(() => localOnly(env));
});
