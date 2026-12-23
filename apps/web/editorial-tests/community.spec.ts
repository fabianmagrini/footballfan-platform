import { AxeBuilder } from '@axe-core/playwright';
import { test, expect } from '@playwright/test';
test('contributor and moderator complete a report on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/stories/matildas-announce-sydney-window-squad');
  const region = page.getByRole('region', { name: 'Community' });
  const click = (name: string) => region.getByRole('button', { name, exact: true }).click();
  const open = (text: string) => region.getByText(text, { exact: true }).click();
  async function login(token: string) {
    await open('Participate');
    await region.getByLabel('Community access token').fill(token);
    await click('Connect');
    await expect(region.getByText('Sign out')).toBeVisible();
  }
  await login(process.env.MEMBER_TOKEN!);
  await click('Read discussion');
  await click('Upvote');
  await expect(region.getByText('Remove upvote')).toBeVisible();
  await open('Suggest a link');
  await region.getByLabel('Article URL').fill('https://example.org/football-australia/squad');
  await click('Submit link');
  await expect(region.getByText('Read existing story')).toBeVisible();
  await region.getByLabel('Your comment').fill('Check the venue');
  await click('Post comment');
  await open('Report comment');
  await region.locator('textarea[name="detail"]:visible').fill('Private context');
  await click('Send private report');
  await expect(region.getByText('Report received.')).toBeVisible();
  await click('Sign out');
  await login(process.env.MOD_TOKEN!);
  await open('Moderator workspace');
  await click('Load reports');
  await expect(region.getByLabel('Decision reason')).toBeVisible();
  const scan = await new AxeBuilder({ page })
    .include('.community')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  expect(scan.violations.map((v) => v.id)).toEqual([]);
  await region.getByLabel('Decision reason').fill('Private moderator reason');
  await click('Record action');
  await expect(region.getByText('Action recorded.')).toBeVisible();
  await click('Sign out');
  await click('Read discussion');
  await expect(region.getByText('Hidden by moderation')).toBeVisible();
  await expect(region).not.toContainText('Private moderator reason');
  await expect(region).not.toContainText('Check the venue');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
