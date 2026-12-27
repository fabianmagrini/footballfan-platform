import { test, expect } from '@playwright/test';
import { createHash } from 'node:crypto';

for (const view of ['following', 'editorial', 'story', 'sign-in'])
  test('mock Auth0 popup uses PKCE and scoped proof for ' + view, async ({ page, context }) => {
    const area = view === 'editorial' ? 'editorial' : 'community';
    const issuer = 'https://fixture.au.auth0.com/';
    const clientId = 'test-reader';
    const proof = 'a'.repeat(43);
    const cors = {
      'access-control-allow-origin': 'http://127.0.0.1:4173',
      'access-control-allow-credentials': 'true'
    };
    let challenge = '',
      closed = false,
      account = false;
    await context.route('**/api/v1/auth/config', (r) =>
      r.fulfill({ json: { issuer, clientId, mode: 'auth0' } })
    );
    await context.route(issuer + '**', async (route) => {
      const url = new URL(route.request().url());
      if (url.pathname === '/.well-known/openid-configuration')
        return route.fulfill({
          headers: cors,
          json: {
            issuer,
            authorization_endpoint: issuer + 'authorize',
            token_endpoint: issuer + 'oauth/token'
          }
        });
      if (url.pathname === '/authorize') {
        const query = url.searchParams;
        expect(query.get('client_id')).toBe(clientId);
        expect(query.get('audience')).toBe('footballfan-' + area);
        expect(query.get('code_challenge_method')).toBe('S256');
        challenge = query.get('code_challenge')!;
        const callback = new URL(query.get('redirect_uri')!);
        expect(callback.href).toBe('http://127.0.0.1:4173/sign-in');
        callback.searchParams.set('state', query.get('state')!);
        callback.searchParams.set('code', 'fixture-code');
        return route.fulfill({
          contentType: 'text/html',
          body: '<script>location.replace(' + JSON.stringify(callback.href) + ')</script>'
        });
      }
      if (url.pathname === '/oauth/token') {
        const form = new URLSearchParams(route.request().postData()!);
        expect(form.get('code')).toBe('fixture-code');
        expect(createHash('sha256').update(form.get('code_verifier')!).digest('base64url')).toBe(
          challenge
        );
        return route.fulfill({
          headers: cors,
          json: {
            access_token: 'synthetic-access',
            id_token: process.env.MEMBER_TOKEN,
            token_type: 'Bearer',
            expires_in: 300
          }
        });
      }
      return route.abort();
    });
    if (view === 'sign-in') {
      let denied = false;
      await context.route('**/api/v1/auth/reader', async (route) => {
        const req = route.request();
        expect(req.headers()['x-ff-session']).toBeUndefined();
        if (req.method() === 'POST') {
          expect(req.headers().authorization).toBe('Bearer synthetic-access');
          if (!denied) {
            denied = true;
            return route.fulfill({ status: 403 });
          }
          return route.fulfill({ status: 201, json: {} });
        }
        expect(req.method()).toBe('DELETE');
        closed = true;
        return route.fulfill({ json: { signedOut: true } });
      });
      await page.goto('/sign-in');
      await page.getByRole('button', { name: 'Sign in to read' }).click();
      await expect(page.getByRole('alert')).toContainText('Access unavailable');
      await expect(page).toHaveURL(/\/sign-in$/);
      await page.getByRole('button', { name: 'Sign in to read' }).click();
      await page.waitForURL('/');
      await page.getByRole('button', { name: 'Leave private site' }).click();
      await page.waitForURL('/sign-in');
      expect(closed).toBe(true);
      await context.route('**/api/v1/reader/version', (r) =>
        r.fulfill({ status: 401, headers: { 'x-ff-private': 'denied' } })
      );
      await page.goto('/');
      await expect(page).toHaveURL(/\/sign-in$/);
      return;
    }
    await context.route('**/api/v1/auth/' + area, async (route) => {
      const req = route.request();
      if (req.method() === 'POST') {
        expect(req.headers().authorization).toBe('Bearer synthetic-access');
        return route.fulfill({ status: 201, json: { proof } });
      }
      expect(req.method()).toBe('DELETE');
      expect(req.headers()['x-ff-session']).toBe(proof);
      closed = true;
      return route.fulfill({ json: { signedOut: true } });
    });
    await context.route(
      view === 'following'
        ? '**/api/v1/me/follows'
        : view === 'story'
          ? '**/api/v1/stories/*/vote'
          : '**/api/v1/admin/editorial/queue',
      (route) => {
        expect(route.request().headers()['x-ff-session']).toBe(proof);
        expect(route.request().headers().authorization).toBeUndefined();
        account = true;
        return route.fulfill({ json: view === 'story' ? { voted: false } : [] });
      }
    );
    await page.goto(
      view === 'story' ? '/stories/matildas-announce-sydney-window-squad' : '/' + view
    );
    if (view === 'story') await page.getByText('Participate', { exact: true }).click();
    const login = page.getByRole('button', {
      name:
        view === 'story'
          ? 'Sign in'
          : view === 'editorial'
            ? 'Sign in to editorial review'
            : 'Sign in for account preferences',
      exact: true
    });
    await login.click();
    const logout = page.getByRole('button', { name: 'Sign out' });
    await expect(logout).toBeVisible({ timeout: 15000 });
    expect(account).toBe(true);
    const storage = await page.evaluate(() => JSON.stringify([localStorage, sessionStorage]));
    expect(storage).not.toContain(proof);
    expect(storage).not.toContain('synthetic-access');
    await logout.click();
    if (view === 'story') await expect(logout).toHaveCount(0);
    else await expect(login).toBeVisible();
    expect(closed).toBe(true);
  });
