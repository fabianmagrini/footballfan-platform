import { test, expect } from '@playwright/test';
const detail = '/stories/matildas-announce-sydney-window-squad';
test('deep link, refresh, back and forward preserve story and feed context', async ({ page }) => {
  await page.goto('/latest');
  await page
    .getByRole('article')
    .getByRole('link', { name: /Matildas/ })
    .click();
  await expect(page).toHaveURL(detail);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
    'href',
    'https://footballfan.com.au' + detail
  );
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Timeline' })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Latest stories' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Matildas/ })).toBeFocused();
  await page.goForward();
  await expect(page.getByRole('heading', { name: 'Sources' })).toBeVisible();
});
test('missing story returns HTTP 404 and a keyboard route home', async ({ page }) => {
  const response = await page.goto('/stories/missing');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  await page.getByRole('link', { name: 'Top stories', exact: true }).press('Enter');
  await expect(page.getByRole('article')).toBeVisible();
});
test('empty feed announces its state and allows returning to Top', async ({ page }) => {
  await page.route('**/api/v1/feed?view=latest', (route) =>
    route.fulfill({ json: { snapshotId: 'empty', stories: [], nextCursor: null } })
  );
  await page.goto('/');
  await page.getByRole('link', { name: 'Latest' }).click();
  await expect(page.getByRole('status')).toHaveText('No stories yet.');
  await page.getByRole('link', { name: 'Top', exact: true }).click();
  await expect(page.getByRole('article')).toBeVisible();
});
test('temporary outage shows an alert and reload recovers', async ({ page }) => {
  await page.route('**/api/v1/feed?view=discussed', (route) => route.fulfill({ status: 503 }));
  await page.goto('/');
  await page.getByRole('link', { name: 'Discussed' }).click();
  await expect(page.getByRole('alert')).toContainText('Unable to load');
  await page.unrouteAll();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Most discussed' })).toBeVisible();
  await expect(page.getByRole('article')).toBeVisible();
});
test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('follows server-rendered links to evidence', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: /Matildas/ }).click();
    await expect(page.getByRole('link', { name: /^Football Australia/ })).toHaveAttribute(
      'href',
      'https://example.org/football-australia/squad'
    );
  });
});
