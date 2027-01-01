import { accessible } from './accessible';
import { test, expect } from '@playwright/test';
test('an editor reviews, approves, corrects, withdraws and checks history', async ({
  page,
  browser,
  request
}) => {
  const story = '/api/v1/stories/story-matildas-window';
  expect((await request.get(story)).status()).toBe(404);
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto('/editorial');
  await accessible(page);
  await page.getByLabel('Editor access token').fill(process.env.EDITOR_TEST_TOKEN!);
  await page.getByRole('button', { name: 'Open workspace' }).click();
  await page.getByRole('button', { name: /REVIEW_REQUIRED/ }).click();
  await expect(page.getByRole('button', { name: 'Refresh', exact: true })).toBeEnabled();
  await expect(page.getByText('AI proposal review')).toHaveCount(1);
  await page.getByText('AI proposal review').click();
  await page.getByRole('button', { name: 'Generate proposal' }).click();
  await expect(page.getByText(/Supported claims 1\/1/)).toBeVisible();
  await page.getByLabel('Assessment feedback').selectOption('reject');
  await page.getByLabel('Feedback reason').fill('Private proposal feedback');
  await page.getByRole('button', { name: 'Record feedback' }).click();
  await expect(page.getByText(/Feedback · reject/)).toBeVisible();
  await page.getByRole('button', { name: 'Load latest assessment' }).click();
  await expect(page.getByText(/Private proposal feedback/)).toBeVisible();
  await accessible(page);
  expect((await request.get(story)).status()).toBe(404);
  async function decide(action: string) {
    await page.getByRole('combobox', { name: 'Decision' }).selectOption(action);
    await page.getByLabel('Private reason').fill('Internal ' + action);
    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: 'Record decision' }).click();
    await expect(page.getByText('Internal ' + action, { exact: false })).toBeVisible();
  }
  const feed = await browser.newPage();
  const detail = await browser.newPage();
  const versionPath = '**/api/v1/reader/version';
  const slug = '/stories/matildas-announce-sydney-window-squad';
  try {
    const response = await feed.goto('/latest');
    expect(response?.headers()['cache-control']).toContain('no-store');
    await expect(feed.getByText('No stories yet.')).toBeVisible();
    await decide('approve');
    await expect(feed.getByRole('article')).toHaveCount(1);
    await detail.goto('/');
    await detail
      .getByRole('article')
      .getByRole('link', { name: /Matildas/ })
      .click();
    await expect(detail).toHaveURL(slug);
    await expect(detail.getByRole('heading', { level: 1 })).toContainText('Matildas');
    expect((await request.get(story)).status()).toBe(200);
    await page.getByRole('combobox', { name: 'Decision' }).selectOption('correct');
    await page.getByLabel('Headline').fill('New headline');
    await page.getByLabel('Public correction note').fill('Updated location');
    // Miss a version change on an independent client until it reconnects.
    let interrupted = false;
    await feed.route(versionPath, (route) => {
      interrupted = true;
      return route.abort();
    });
    await expect(page.getByText(/New headline · .*Updated location/)).toBeVisible();
    await decide('correct');
    await expect(detail).toHaveTitle(/New headline/);
    await expect.poll(() => interrupted).toBe(true);
    await feed.unroute(versionPath);
    await feed.evaluate(() => window.dispatchEvent(new Event('online')));
    await Promise.all([
      expect(feed.getByRole('article')).toContainText('New headline'),
      expect(detail.getByRole('heading', { level: 1 })).toHaveText('New headline'),
      expect(detail).toHaveTitle(/New headline/)
    ]);
    const text = await (await request.get(story)).text();
    expect(text).toContain('New headline');
    expect(text).toContain('Updated location');
    expect(text).not.toContain('Internal');
    expect(text).not.toContain('Private proposal feedback');
    const start = Date.now();
    await decide('withdraw');
    expect((await request.get(story)).status()).toBe(404);
    await Promise.all([
      expect(feed.getByText('No stories yet.')).toBeVisible(),
      expect(detail.getByRole('heading', { level: 1 })).toHaveText('Page not found')
    ]);
    expect(Date.now() - start).toBeLessThan(5000);
    const removed = await request.get(slug);
    expect(removed.status()).toBe(404);
    expect(removed.headers()['cache-control']).toContain('no-store');
    expect(await removed.text()).not.toContain('New headline');
    await expect(detail).not.toHaveTitle(/New headline/);
    await expect(detail.locator('link[rel=canonical]')).toHaveCount(0);
    await detail.goBack();
    await expect(detail.getByText('No stories yet.')).toBeVisible();
    await detail.goForward();
    await expect(detail.getByRole('heading', { level: 1 })).toHaveText('Page not found');
  } finally {
    await feed.close();
    await detail.close();
  }
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByLabel('Editor access token')).toHaveValue('');
  await expect(page.getByText('Internal withdraw', { exact: false })).toHaveCount(0);
});
