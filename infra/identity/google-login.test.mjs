import test from 'node:test';
import assert from 'node:assert/strict';
import { googleLogin } from './google-login.mjs';
for (const mode of ['plain', 'totp', 'sms', 'cancel', 'wrong', 'failure']) {
  test('ephemeral Google login ' + mode, async () => {
    const calls = [];
    const result = { user: { getIdToken: async () => 'fixture' } };
    const auth = { app: { options: { projectId: 'fixture' } } };
    const sdk = {
      GoogleAuthProvider: class {},
      inMemoryPersistence: 'memory',
      setPersistence: async (a, p) => calls.push(p),
      signInWithPopup: async () => {
        if (mode === 'plain') return result;
        throw Object.assign(Error(), { code: 'auth/multi-factor-auth-required' });
      },
      getMultiFactorResolver: () => ({
        hints: [{ factorId: mode === 'sms' ? 'phone' : 'totp', uid: 'id' }],
        resolveSignIn: async (assertion) => {
          assert.deepEqual(assertion, ['id', '123456']);
          return result;
        }
      }),
      TotpMultiFactorGenerator: { assertionForSignIn: (...args) => args },
      signOut: async () => calls.push('out')
    };
    const login = googleLogin(
      sdk,
      auth,
      mode === 'wrong' ? 'other' : 'fixture',
      async () => (mode === 'cancel' ? '' : '123456'),
      async (token) => {
        calls.push(token);
        if (mode === 'failure') throw Error('denied');
        return 'receipt';
      }
    );
    if (['plain', 'totp'].includes(mode)) assert.equal(await login, 'receipt');
    else await assert.rejects(login);
    assert.deepEqual(
      calls,
      mode === 'wrong'
        ? []
        : ['memory', ...(['sms', 'cancel'].includes(mode) ? [] : ['fixture']), 'out']
    );
  });
}
