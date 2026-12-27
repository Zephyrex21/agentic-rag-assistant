import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './e2e', testMatch: '**/*.pw.mjs', timeout: 45000, retries: 0, workers: 1,
  use: { baseURL:'http://127.0.0.1:4173', browserName:'chromium', reducedMotion:'reduce', trace:'retain-on-failure' },
  webServer: { command:'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',url:'http://127.0.0.1:4173',reuseExistingServer:false,timeout:30000 },
});
