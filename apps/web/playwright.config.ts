import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './e2e',
  workers: 3,
  forbidOnly: !!process.env.CI,
  reporter: [['list'], ['html', { open: 'never' }]],
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'firefox', use: { browserName: 'firefox' } },
    { name: 'webkit', use: { browserName: 'webkit' } }
  ],
  use: {
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    baseURL: 'http://127.0.0.1:4173'
  },
  webServer: [
    {
      command: 'env -u DATABASE_URL node ../api/dist/main.js',
      env: { NODE_ENV: 'test' },
      url: 'http://127.0.0.1:3001/api/v1/health'
    },
    { command: 'vite preview --host 127.0.0.1 --port 4173 --strictPort', port: 4173 }
  ]
});
