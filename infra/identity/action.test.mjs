import { test } from 'node:test';
import assert from 'node:assert/strict';
import { onExecutePostLogin } from './post-login.cjs';
import { claimName, providerClaim } from '../../packages/contracts/dist/identity.js';
test('post-login Action uses verified email, RBAC assignments and MFA evidence only', async () => {
  async function run(
    roles,
    mfa = false,
    verified = true,
    area = 'community',
    method = 'pwd',
    timestamp = new Date().toISOString()
  ) {
    let result;
    await onExecutePostLogin(
      {
        user: { email_verified: verified, user_metadata: { role: 'administrator' } },
        authorization: { roles },
        authentication: {
          methods: [{ name: method }, ...(mfa ? [{ name: 'mfa', timestamp }] : [])]
        },
        resource_server: { identifier: 'footballfan-' + area }
      },
      {
        access: {
          deny() {
            result = 'denied';
          }
        },
        accessToken: {
          setCustomClaim(name, value) {
            if (name === 'https://footballfan.com.au/mfa_at') {
              assert.equal(value, Math.floor(Date.parse(timestamp) / 1000));
              return;
            }
            assert.equal(name, claimName);
            result = providerClaim.parse(value);
          }
        }
      }
    );
    return result;
  }
  assert.equal((await run(['contributor'])).role, 'contributor');
  assert.equal((await run(['editor', 'moderator'], true, true, 'editorial')).role, 'editor');
  assert.equal(await run(['moderator']), 'denied');
  for (const timestamp of [
    null,
    'bad',
    new Date(Date.now() - 901000).toISOString(),
    new Date(Date.now() + 120000).toISOString()
  ]) {
    assert.equal(
      await run(['moderator'], true, true, 'community', 'federated', timestamp),
      'denied'
    );
  }
  for (const method of ['federated', 'recovery-code']) {
    assert.equal(await run(['editor'], false, true, 'editorial', method), 'denied');
  }
  assert.equal((await run(['editor'], true, true, 'editorial', 'federated')).role, 'editor');
  assert.equal(await run(['contributor', 'moderator'], true), 'denied');
  assert.equal(await run(['contributor'], false, false), 'denied');
  assert.equal(await run([]), 'denied');
  assert.equal(await run(['editor'], true, true, 'other'), undefined);
});
