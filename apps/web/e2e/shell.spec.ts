import { test, expect } from '@playwright/test';
for (const width of [320, 360, 390, 430, 768, 1440]) {
  test('reader shell at ' + width, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: 'Top stories' })).toBeVisible();
    const article = page.getByRole('article');
    await expect(article.getByRole('link', { name: /Matildas/ })).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width
    );
    const guide = await page.getByRole('complementary').boundingBox();
    const card = await article.boundingBox();
    if (width <= 760) expect(guide!.y).toBeGreaterThanOrEqual(card!.y + card!.height - 1);
    else expect(guide!.x).toBeGreaterThan(card!.x + card!.width);
    await page.keyboard.press(
      process.platform === 'darwin' && test.info().project.name === 'webkit' ? 'Alt+Tab' : 'Tab'
    );
    await expect(page.getByText('Skip to content')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(main).toBeFocused();
    for (const label of ['Latest', 'Discussed', 'Top']) {
      const link = page.getByRole('navigation').getByRole('link', { name: label });
      expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      await link.press('Enter');
      await expect(link).toHaveAttribute('aria-current', 'page');
      await expect(main.locator('h1')).toHaveText(
        label === 'Discussed' ? 'Most discussed' : label + ' stories'
      );
    }
    await expect(article.getByText('Corrected')).toBeVisible();
    await article.getByRole('link', { name: /Matildas/ }).click();
    await expect(main.locator('h1')).toContainText('Matildas');
    await expect(main.getByText('Sources')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width
    );
    await main.getByRole('link', { name: 'Read the latest correction' }).click();
    await expect(page.locator('#event-1')).toBeInViewport();
    await expect(page.locator('#event-1')).toContainText('Melbourne to Sydney');
    await page
      .locator('#event-1')
      .getByRole('link', { name: /Source 1/ })
      .press('Enter');
    await expect(page).toHaveURL(/#source-1$/);
    await expect(page.locator('#source-1')).toBeInViewport();
    await expect(page.locator('#source-1')).toContainText('Lead · Original source');
    expect(errors).toEqual([]);
  });
}
