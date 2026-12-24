import { test, expect } from '@playwright/test';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';

const library = readFileSync('node_modules/web-vitals/dist/web-vitals.iife.js', 'utf8');
const output = '../../performance-results';
const profiles = {
  desktop: { width: 1440, height: 900, cpu: 1, latency: 10, mbps: 20 },
  mobile: { width: 390, height: 844, cpu: 4, latency: 80, mbps: 4 }
};
const paths = { feed: '/', story: '/stories/matildas-announce-sydney-window-squad' };

for (const [device, profile] of Object.entries(profiles)) {
  for (const [route, path] of Object.entries(paths)) {
    test(device + ' ' + route, async ({ browser, baseURL }) => {
      const samples = [];
      for (let i = 0; i < 5; i++) {
        const page = await browser.newPage({
          baseURL,
          viewport: { width: profile.width, height: profile.height },
          isMobile: device === 'mobile',
          hasTouch: device === 'mobile'
        });
        try {
          const session = await page.context().newCDPSession(page);
          await session.send('Emulation.setCPUThrottlingRate', { rate: profile.cpu });
          await session.send('Network.enable');
          await session.send('Network.emulateNetworkConditions', {
            offline: false,
            latency: profile.latency,
            downloadThroughput: profile.mbps * 125000,
            uploadThroughput: profile.mbps * 62500
          });
          await page.addInitScript({
            content:
              library +
              `
 window.metrics = {};
 const record = ({name,value}) => { window.metrics[name]=value; };
 for (const listen of [webVitals.onLCP,webVitals.onINP,webVitals.onCLS]) listen(record,{reportAllChanges:true,durationThreshold:16});
 `
          });
          await page.goto(path);
          await expect(page.locator('main h1')).toContainText(
            route === 'feed' ? 'Top stories' : 'Matildas'
          );
          await page.waitForFunction(() => window.metrics?.LCP > 0);
          const link =
            route === 'feed'
              ? page.getByRole('navigation').getByRole('link', { name: 'Latest' })
              : page.getByRole('link', { name: 'Read the latest correction' });
          if (device === 'mobile') await link.tap();
          else await link.click();
          if (route === 'feed') await expect(page.locator('main h1')).toHaveText('Latest stories');
          else await expect(page.locator('#event-1')).toBeInViewport();
          await page.waitForFunction(
            () => Number.isFinite(window.metrics.INP) && Number.isFinite(window.metrics.CLS)
          );
          await page.waitForTimeout(500);
          samples.push(await page.evaluate(() => window.metrics));
        } finally {
          await page.context().close();
        }
      }
      mkdirSync(output, { recursive: true });
      writeFileSync(output + '/' + device + '-' + route + '.json', JSON.stringify(samples));
      console.log(device, route, samples);
    });
  }
}
