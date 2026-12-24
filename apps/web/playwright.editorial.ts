import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './editorial-tests',
  workers: 1,
  forbidOnly: !!process.env.CI,
  timeout: 60000,
  use: { baseURL: 'http://127.0.0.1:4173', trace: 'off', screenshot: 'off' },
  webServer: { command: 'vite preview --host 127.0.0.1 --port 4173 --strictPort', port: 4173 }
});
