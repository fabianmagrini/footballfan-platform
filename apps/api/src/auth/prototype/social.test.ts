import { expect, it, vi } from 'vitest';
import { createOTP } from '@better-auth/utils/otp';
import { base32 } from '@better-auth/utils/base32';
import { betterFixture, origin } from './better.js';

export function cookies(res: Response) {
  return res.headers
    .getSetCookie()
    .map((x) => x.split(';')[0])
    .join('; ');
}
it('binds social callback state and rotates on TOTP enrollment', async () => {
  const auth = betterFixture();
  const google = (await auth.$context).socialProviders[0]!;
  const exchange = vi
    .spyOn(google, 'validateAuthorizationCode')
    .mockResolvedValue({ accessToken: 'fixture' });
  vi.spyOn(google, 'getUserInfo').mockResolvedValue({
    user: { name: 'Member', email: 'member@example.org', emailVerified: true },
    data: { sub: 'google-1' }
  });
  const start = await auth.api.signInSocial({
    headers: new Headers({ origin }),
    body: { provider: 'google', callbackURL: origin + '/sign-in', disableRedirect: true },
    asResponse: true
  });
  const state = new URL(((await start.json()) as { url: string }).url).searchParams.get('state')!;
  const callback = (value: string) =>
    auth.handler(
      new Request(
        origin + '/api/auth/callback/google?code=fixture&state=' + encodeURIComponent(value),
        { headers: { cookie: cookies(start) } }
      )
    );
  const denied = await callback('wrong');
  expect(denied.headers.get('location')).toContain('error');
  expect(exchange).not.toHaveBeenCalled();
  const response = await callback(state);
  expect(response.headers.get('location')).toBe(origin + '/sign-in');
  const headers = new Headers({ origin, cookie: cookies(response) });
  const before = await auth.api.getSession({ headers });
  expect(before?.user.emailVerified).toBe(true);
  expect(before?.user.twoFactorEnabled).toBeFalsy();
  const enrollment = await auth.api.enableTwoFactor({ headers, body: {} });
  if (enrollment.method !== 'totp') throw Error('Expected TOTP');
  const otp = createOTP(base32.decode(new URL(enrollment.totpURI).searchParams.get('secret')!));
  const rotated = await auth.api.verifyTOTP({
    headers,
    body: { code: await otp.totp() },
    asResponse: true
  });
  expect(rotated.ok).toBe(true);
  expect(await auth.api.getSession({ headers })).toBeNull();
  const active = new Headers({ origin, cookie: cookies(rotated) });
  const after = await auth.api.getSession({ headers: active });
  expect(after?.user.twoFactorEnabled).toBe(true);
  expect(after?.session.id).not.toBe(before?.session.id);
  await expect(auth.api.verifyTOTP({ headers: active, body: { code: 'bad' } })).rejects.toThrow();
  expect((await callback(state)).headers.get('location')).toContain('error');
});
