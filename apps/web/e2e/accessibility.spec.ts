import { AxeBuilder } from '@axe-core/playwright';
import { test, expect, type Page } from '@playwright/test';
async function scan(page: Page) {
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  const findings = result.violations.map((v) => ({
    rule: v.id,
    help: v.helpUrl,
    nodes: v.nodes.map((n) => ({ target: n.target, reason: n.failureSummary }))
  }));
  if (findings.length || result.incomplete.length)
    await test.info().attach('axe-results', {
      body: JSON.stringify({ findings, incomplete: result.incomplete }, null, 2),
      contentType: 'application/json'
    });
  expect(findings).toEqual([]);
}
for (const width of [390, 1440]) {
  test.describe('accessibility at ' + width, () => {
    test.use({ viewport: { width, height: 844 }, reducedMotion: 'reduce' });
    for (const [url, heading] of [
      ['/', 'Top stories'],
      ['/following', 'Following'],
      ['/search?q=Australia', 'Search'],
      ['/latest', 'Latest stories'],
      ['/discussed', 'Most discussed'],
      [
        '/stories/matildas-announce-sydney-window-squad',
        'Matildas name squad for the Sydney international window'
      ],
      ['/stories/missing', 'Page not found']
    ] as const) {
      test('scans ' + url, async ({ page }) => {
        await page.goto(url);
        await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toHaveText(heading);
        await scan(page);
      });
    }
    test('tab order reaches the feed links and story', async ({ page }) => {
      await page.goto('/');
      for (const name of [
        'Skip to content',
        'Football Fan home',
        'Top',
        'Latest',
        'Discussed',
        'Following',
        'Search',
        'Manage interests',
        'Matildas name squad for the Sydney international window'
      ]) {
        await page.keyboard.press(
          process.platform === 'darwin' && test.info().project.name === 'webkit' ? 'Alt+Tab' : 'Tab'
        );
        const link = page.getByRole('link', { name, exact: true });
        await expect(link).toBeFocused();
        await expect(link).toBeInViewport();
        await expect(link).toHaveCSS('outline-style', 'solid');
      }
      await page.keyboard.press('Enter');
      await expect(page.getByRole('heading', { name: 'Timeline' })).toBeVisible();
    });
  });
}
