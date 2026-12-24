import { defineConfig } from '@playwright/test';
import reader from './playwright.config.ts';

export default defineConfig({
  testDir: './performance',
  workers: 1,
  retries: 0,
  timeout: 90000,
  use: { browserName: 'chromium', baseURL: reader.use.baseURL },
  webServer: reader.webServer
});
