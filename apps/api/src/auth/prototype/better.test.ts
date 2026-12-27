import { it, expect } from 'vitest';
import { betterFixture, origin } from './better.js';
it('creates and revokes a real local Better Auth session and prepares Google OAuth', async () => {
  const auth = betterFixture();
  const signup = await auth.api.signUpEmail({
    body: { email: 'fixture@example.org', name: 'Fixture', password: crypto.randomUUID() },
    asResponse: true
  });
  expect(signup.ok).toBe(true);
  const headers = new Headers({
    cookie: signup.headers
      .getSetCookie()
      .map((c) => c.split(';')[0])
      .join('; '),
    origin
  });
  const session = await auth.api.getSession({ headers });
  expect(session?.user.emailVerified).toBe(false);
  await auth.api.signOut({ headers });
  expect(await auth.api.getSession({ headers })).toBeNull();
  const redirect = await auth.api.signInSocial({
    body: { provider: 'google', callbackURL: origin + '/sign-in', disableRedirect: true },
    headers: new Headers({ origin })
  });
  const url = new URL(redirect.url!);
  expect(url.hostname).toBe('accounts.google.com');
  expect(url.searchParams.get('state')).toBeTruthy();
  expect(url.searchParams.get('redirect_uri')).toBe(origin + '/api/auth/callback/google');
});

it('revokes old sessions and refuses recovery token reuse without sending mail', async () => {
  let token = '';
  const auth = betterFixture((value) => {
    token = value;
  });
  const email = 'recover@example.org';
  const response = await auth.api.signUpEmail({
    body: { name: 'Recover', email, password: crypto.randomUUID() },
    asResponse: true
  });
  const headers = new Headers({
    origin,
    cookie: response.headers
      .getSetCookie()
      .map((c) => c.split(';')[0])
      .join('; ')
  });
  expect(await auth.api.getSession({ headers })).toBeTruthy();
  await auth.api.requestPasswordReset({ body: { email, redirectTo: origin + '/reset' } });
  expect(token).toBeTruthy();
  const reset = () => auth.api.resetPassword({ body: { token, newPassword: crypto.randomUUID() } });
  await reset();
  expect(await auth.api.getSession({ headers })).toBeNull();
  await expect(reset()).rejects.toThrow();
});
