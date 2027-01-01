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
        r.fulfill({
          json: { moderator: false, participate: true, editorial: true, enrolled: true }
        })
      );
      if (view === 'sign-in') {
        let attempts = 0;
        await context.route('**/api/v1/auth/reader', async (route) => {
          const req = route.request();
          expect(req.headers()['x-ff-session']).toBeUndefined();
          if (req.method() === 'POST') {
            expect(req.headers().authorization).toBeUndefined();
            attempts++;
            if (attempts <= 2) {
              return route.fulfill({ status: attempts === 1 ? 503 : 403 });
            }
            return route.fulfill({ status: 201, json: {} });
          }
          expect(req.method()).toBe('DELETE');
          closed = true;
          return route.fulfill({ json: { signedOut: true } });
        });
        await page.goto('/sign-in?failed=1');
        await expect(page.getByRole('alert')).toContainText('Start a new Google sign-in');
        await expect(page).toHaveURL(/\/sign-in$/);
        expect(attempts).toBe(0);
        await page.goto('/sign-in?complete=1');
        await expect(page.getByRole('alert')).toContainText('Access unavailable');
        await expect(page).toHaveURL(/\/sign-in$/);
        await page.reload();
        await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeEnabled();
        expect(attempts).toBe(1);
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
      if (view === 'story') await page.getByText('Participate', { exact: true }).waitFor();
      const login = page.getByRole('button', {
        name:
          view === 'story'
            ? 'Start participating'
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

test('uncertain account changes survive reload without replay or stored secrets', async ({
  page,
  context
}) => {
  await context.route('**/api/v1/auth/config', (r) => r.fulfill({ json: { mode: 'better-auth' } }));
  const calls: string[] = [];
  await context.route('**/api/v1/identity/*', (r) => {
    const action = r.request().url().split('/').pop()!;
    calls.push(action);
    if (action === 'status')
      return r.fulfill({
        json: { moderator: false, participate: true, editorial: true, enrolled: true }
      });
    if (action === 'enroll' && calls.filter((c) => c === 'enroll').length > 1)
      return r.fulfill({
        json: {
          expiresAt: new Date(Date.now() + 300000).toISOString(),
          uri: 'otpauth://totp/FootballFan?secret=SYNTHETICKEY'
        }
      });
    return r.fulfill({ status: 503 });
  });
  await page.goto('/');
  const open = page.getByText(/^Account security/);
  await open.click();
  await page.getByLabel('Staff setup ticket').fill('synthetic-ticket');
  await page.getByRole('button', { name: 'Set up authenticator' }).click();
  await expect(page.getByText(/A security change is unconfirmed/)).toBeVisible();
  await page.reload();
  await open.click();
  await page.getByRole('button', { name: 'Dismiss after operator review' }).click();
  expect(calls.filter((c) => c !== 'status')).toEqual(['enroll']);
  await page.getByLabel('Staff setup ticket').fill('replacement-ticket');
  await page.getByRole('button', { name: 'Set up authenticator' }).click();
  await page.getByLabel('Authenticator code').fill('987654');
  await page.getByRole('button', { name: 'Confirm setup' }).click();
  await expect(page.getByText(/A security change is unconfirmed/)).toBeVisible();
  await expect(page.getByText('SYNTHETICKEY')).toHaveCount(0);
  expect(await page.evaluate(() => JSON.stringify([localStorage, sessionStorage]))).not.toMatch(
    /synthetic-ticket|replacement-ticket|SYNTHETICKEY|987654/
  );
  await page.reload();
  await open.click();
  await page.getByRole('button', { name: 'Check authenticator status' }).click();
  await expect(page.getByText(/Account reports an enabled/)).toBeVisible();
  await page.getByRole('button', { name: 'Sign out all devices' }).click();
  await expect(page.getByRole('button', { name: 'Sign out all devices' })).toBeEnabled();
  await page.reload();
  await expect(open).toContainText('Review needed');
  expect(calls.filter((c) => c !== 'status')).toEqual(['enroll', 'enroll', 'confirm', 'revoke']);
});

test('a read-only visitor cannot see editorial or participation controls', async ({ page }) => {
  await page.route('**/api/v1/auth/config', (r) => r.fulfill({ json: { mode: 'better-auth' } }));
  await page.route('**/api/v1/identity/status', (r) =>
    r.fulfill({ json: { moderator: false, enrolled: false, participate: false, editorial: false } })
  );
  await page.goto('/stories/matildas-announce-sydney-window-squad');
  await expect(page.getByText(/Read-only access/)).toBeVisible();
  await expect(page.getByText('Participate')).toHaveCount(0);
  await expect(page.getByText('Editorial workspace')).toHaveCount(0);
  await page.goto('/editorial');
  await expect(page.getByText(/Read-only access/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sign in to editorial review' })).toHaveCount(0);
});

test('copy a browser choice only after selecting it explicitly', async ({ page }) => {
  const proof = 'c'.repeat(43);
  await page.route('**/api/v1/auth/config', (r) => r.fulfill({ json: { mode: 'better-auth' } }));
  await page.route('**/api/v1/identity/status', (r) =>
    r.fulfill({ json: { moderator: false, participate: true, editorial: false, enrolled: false } })
  );
  await page.route('**/api/v1/auth/community', (r) => r.fulfill({ json: { proof } }));
  await page.route('**/api/v1/me/follows', (r) => r.fulfill({ json: [] }));
  let updates = 0;
  await page.route('**/api/v1/me/follows/australia-women', (r) => {
    expect(r.request().headers()['x-ff-session']).toBe(proof);
    expect(r.request().postDataJSON()).toEqual({ frequency: 'major' });
    updates++;
    return r.fulfill({ json: [{ interest: 'australia-women', frequency: 'major' }] });
  });
  await page.goto('/following');
  const team = page.getByLabel('Australia · national team');
  await team.selectOption('major');
  await page.getByRole('button', { name: 'Sign in for account preferences' }).click();
  await expect(team).toHaveValue('');
  expect(updates).toBe(0);
  await page.getByRole('button', { name: /Copy Australia/ }).click();
  await expect(team).toHaveValue('major');
  expect(updates).toBe(1);
});
