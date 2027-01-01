import { accessible, reach } from './accessible';
import { test, expect } from '@playwright/test';
test('contributor and moderator complete a report on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto('/editorial');
  await page.getByLabel('Editor access token').fill(process.env.EDITOR_TEST_TOKEN!);
  await page.getByRole('button', { name: 'Open workspace' }).click();
  await page.getByRole('button', { name: /Duplicate window/ }).click();
  await page.getByRole('combobox', { name: 'Decision' }).selectOption('merge');
  await page.getByLabel('Canonical story for merge').selectOption('story-matildas-window');
  await page.getByLabel('Private reason').fill('Same verified announcement');
  await page.getByRole('checkbox').check();
  await accessible(page);
  await page.getByRole('button', { name: 'Record decision' }).click();
  await expect(page.getByText('Decision recorded.')).toBeVisible();
  const alias = await page.request.get('/stories/former-window', { maxRedirects: 0 });
  expect(alias.status()).toBe(307);
  expect(alias.headers()['cache-control']).toContain('no-store');
  await page.goto('/stories/former-window');
  await expect(page).toHaveURL('/stories/matildas-announce-sydney-window-squad');
  const region = page.getByRole('region', { name: 'Community' });
  async function activate(target: import('@playwright/test').Locator) {
    await reach(page, target, (await target.textContent()) === 'Sign out');
    await page.keyboard.press('Enter');
  }
  const click = async (name: string) => {
    await activate(region.getByRole('button', { name, exact: true }));
    if (name === 'Sign out') {
      const entry = region.getByText('Participate', { exact: true });
      await expect(entry).toBeFocused();
      await expect(entry).toBeInViewport();
    }
  };
  const open = (text: string) => activate(region.getByText(text, { exact: true }));
  async function login(token: string) {
    await open('Participate');
    await region.getByLabel('Community access token').fill(token);
    await click('Connect');
    await expect(region.getByRole('button', { name: 'Sign out', exact: true })).toBeVisible();
  }
  await login(process.env.MEMBER_TOKEN!);
  await click('Read discussion');
  await click('Upvote');
  await expect(region.getByText('Remove upvote')).toBeVisible();
  await expect(region.getByRole('button', { name: 'Remove upvote' })).toBeFocused();
  await open('Suggest a link');
  await region.getByLabel('Article URL').fill('https://example.org/football-australia/squad');
  await click('Submit link');
  await expect(region.getByText('Read existing story')).toBeVisible();
  // Let the first write commit, then lose only its response at the browser.
  const attempts: string[] = [];
  await page.route('**/api/v1/stories/*/comments', async (route) => {
    if (route.request().method() !== 'POST') return route.continue();
    attempts.push(route.request().headers()['idempotency-key'] ?? '');
    if (attempts.length > 1) return route.continue();
    const committed = await route.fetch();
    expect(committed.status()).toBe(201);
    await route.fulfill({ status: 503, body: '' });
  });
  await region.getByLabel('Your comment').fill('Check the venue');
  await click('Post comment');
  await expect(region.getByText(/result is uncertain/)).toBeVisible();
  await expect(region.getByLabel('Your comment')).toHaveValue('Check the venue');
  await page.reload();
  await login(process.env.MEMBER_TOKEN!);
  await click('Read discussion');
  await expect(region.locator('article > p').filter({ hasText: /^Check the venue$/ })).toHaveCount(
    1
  );
  await reach(page, region.getByLabel('Your comment'));
  await page.keyboard.type('Check the venue');
  await click('Post comment');
  await expect(region.getByText('Comment saved.')).toBeVisible();
  expect(attempts).toHaveLength(2);
  expect(attempts[0]).toBeTruthy();
  expect(attempts[1]).toBe(attempts[0]);
  await expect(region.locator('article > p').filter({ hasText: /^Check the venue$/ })).toHaveCount(
    1
  );
  await open('Report comment');
  await accessible(page);
  await reach(page, region.locator('textarea[name="detail"]:visible'));
  await page.keyboard.type('Private context');
  await click('Send private report');
  await expect(region.getByText('Report received.')).toBeVisible();
  await click('Sign out');
  await login(process.env.MOD_TOKEN!);
  await open('Moderator workspace');
  await click('Load reports');
  await expect(region.getByLabel('Decision reason')).toBeVisible();
  await accessible(page);
  await open('Account action');
  await region.getByLabel(/Restriction hours/).fill('1');
  await region.getByLabel('Reason for member').fill('Review the rules');
  await click('Issue notice');
  await expect(region.getByText('Notice issued.')).toBeVisible();
  await region.getByLabel('Decision reason').fill('Private moderator reason');
  const decision = region.getByRole('combobox', { name: 'Action', exact: true });
  await expect(decision).toHaveValue('');
  await decision.selectOption({ label: 'hide' });
  await click('Record action');
  await expect(region.getByText('Action recorded.')).toBeVisible();
  await click('Sign out');
  await click('Read discussion');
  await expect(region.getByText('Hidden by moderation')).toBeVisible();
  await expect(region).not.toContainText('Private moderator reason');
  await expect(region).not.toContainText('Check the venue');
  await login(process.env.MEMBER_TOKEN!);
  await open('Account notices');
  await click('Check notices');
  await expect(region.getByText(/Review the rules/)).toBeVisible();
  await region.getByLabel('Appeal details').fill('Please reconsider');
  await click('Appeal');
  await expect(region.getByText('Appeal pending')).toBeVisible();
  await click('Sign out');
  await login(process.env.MOD_TOKEN!);
  await open('Moderator workspace');
  await click('Load appeals');
  await expect(region.getByText(/Please reconsider/)).toBeVisible();
  await region.getByLabel('Response', { exact: true }).fill('Restriction removed');
  await region.getByRole('combobox', { name: 'Outcome' }).selectOption({ label: 'Lift' });
  await click('Resolve appeal');
  await expect(region.getByText('Appeal resolved.')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
