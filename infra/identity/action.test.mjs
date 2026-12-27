import { test } from 'node:test';
import assert from 'node:assert/strict';
import { onExecutePostLogin } from './post-login.cjs';
import { claimName, providerClaim } from '../../packages/contracts/dist/identity.js';
test('post-login Action uses verified email, RBAC assignments and MFA evidence only', async () => {
  async function run(roles, mfa = false, verified = true, area = 'community') {
    let result;
    await onExecutePostLogin(
      {
        user: { email_verified: verified, user_metadata: { role: 'administrator' } },
        authorization: { roles },
        authentication: { methods: [{ name: mfa ? 'mfa' : 'pwd' }] },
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
  assert.equal(await run(['contributor', 'moderator'], true), 'denied');
  assert.equal(await run(['contributor'], false, false), 'denied');
  assert.equal(await run([]), 'denied');
  assert.equal(await run(['editor'], true, true, 'other'), undefined);
});
