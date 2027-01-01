import { test, expect } from '@playwright/test';
for (const width of [320, 360, 390, 430, 1440])
  test('D layout and discussion at ' + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/');
    const lead = page.locator('.lead');
    await expect(page.locator('.masthead')).toHaveCSS('background-color', 'rgb(7, 59, 44)');
    await expect(lead.locator('h2')).toHaveCSS('font-family', /Georgia/);
    const art = await lead.locator('.ground').boundingBox();
    const title = await lead.locator('h2').boundingBox();
    expect(width < 500 ? art!.y < title!.y : art!.x > title!.x).toBeTruthy();
    await info.attach('Direction D ' + width, {
      body: await page.screenshot(),
      contentType: 'image/png'
    });
    await lead.getByRole('link', { name: /comments/ }).click();
    await expect(page.locator('#discussion')).toBeInViewport();
    await page.getByRole('link', { name: 'Search', exact: true }).click();
    await page.locator('html').evaluate((el) => (el.style.fontSize = '200%'));
    await page.route('**/api/v1/search?*', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 300));
      await route.continue();
    });
    await page.getByRole('searchbox').fill('Austrlia');
    await page.getByRole('searchbox').press('Enter');
    await expect(page.getByRole('link', { name: 'Did you mean Australia?' })).toBeVisible();
    await expect(page.getByRole('searchbox')).toHaveValue('Austrlia');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width
    );
    await page.getByRole('link', { name: 'Did you mean Australia?' }).click();
    await expect(page.getByRole('article')).toContainText('Matildas');
  });

test('browser follow and last visit recognise a correction, then clear it on read', async ({
  page
}) => {
  await page.goto('/');
  await page.waitForFunction(() => !!localStorage.getItem('ff.reader.visits.v1'));
  await expect(page.getByText('Since your last visit')).toHaveCount(0);
  await page.evaluate(() =>
    localStorage.setItem('ff.reader.visits.v1', JSON.stringify({ 'story-matildas-window': 'old' }))
  );
  await page.reload();
  await page.getByRole('link', { name: /Correction · Matildas/ }).click();
  await page.getByRole('button', { name: 'Follow Australia on this browser' }).click();
  await page.getByRole('link', { name: 'Australia · Following' }).click();
  await expect(page.getByRole('article')).toContainText('Matildas');
  await page.getByRole('link', { name: 'Top', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Australia · Following' })).toBeVisible();
  await expect(page.getByText('Since your last visit')).toHaveCount(0);
});
