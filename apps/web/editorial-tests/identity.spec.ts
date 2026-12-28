import { test, expect } from '@playwright/test';
for (const view of ['following', 'editorial', 'story', 'sign-in'])
  test(
    'Better Auth uses same-origin exchange and scoped proof for ' + view,
    async ({ page, context }) => {
      const area = view === 'editorial' ? 'editorial' : 'community';
      const proof = 'a'.repeat(43);
      let closed = false,
        account = false;
      await context.route('**/api/v1/auth/config', (r) =>
        r.fulfill({ json: { mode: 'better-auth' } })
      );
      await context.route('**/api/v1/identity/status', (r) =>
        r.fulfill({ json: { moderator: false, enrolled: true } })
      );
      if (view === 'sign-in') {
        let denied = false;
        await context.route('**/api/v1/auth/reader', async (route) => {
          const req = route.request();
          expect(req.headers()['x-ff-session']).toBeUndefined();
          if (req.method() === 'POST') {
            expect(req.headers().authorization).toBeUndefined();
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
        await page.goto('/sign-in?complete=1');
        await expect(page.getByRole('alert')).toContainText('Access unavailable');
        await expect(page).toHaveURL(/\/sign-in/);
        await page.goto('/sign-in?complete=1');
        await page.waitForURL('/');
        await page.getByRole('button', { name: 'Leave private site' }).click();
        await page.waitForURL('/sign-in');
        expect(closed).toBe(true);
        await context.route('**/api/v1/reader/version', (r) =>
          r.fulfill({ status: 401, headers: { 'x-ff-private': 'denied' } })
        );
        await page.goto('/');
        await expect(page).toHaveURL(/\/sign-in/);
        return;
      }
      await context.route('**/api/v1/auth/' + area, async (route) => {
        const req = route.request();
        if (req.method() === 'POST') {
          expect(req.headers().authorization).toBeUndefined();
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
      if (view === 'editorial') {
        await page.getByLabel('Enter a new authenticator code').fill('123456');
        await page.getByRole('button', { name: 'Verify', exact: true }).click();
      }
      const logout = page.getByRole('button', { name: 'Sign out', exact: true });
      await expect(logout).toBeVisible({ timeout: 15000 });
      expect(account).toBe(true);
      const storage = await page.evaluate(() => JSON.stringify([localStorage, sessionStorage]));
      expect(storage).not.toContain(proof);
      expect(storage).not.toContain('synthetic-access');
      await logout.click();
      if (view === 'story') await expect(logout).toHaveCount(0);
      else await expect(login).toBeVisible();
      expect(closed).toBe(true);
    }
  );
