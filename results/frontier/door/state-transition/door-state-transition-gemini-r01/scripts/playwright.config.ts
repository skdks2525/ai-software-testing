import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  workers: 1,
  retries: 0,
  fullyParallel: false,
  timeout: 15 * 60 * 1000,
  reporter: [
    ['list'],
    ['json', { outputFile: '../../../../../../private/r5-exec/playwright-report.json' }],
  ],
  use: {
    browserName: 'chromium',
    headless: false,
    viewport: { width: 1440, height: 900 },
    actionTimeout: 10000,
    navigationTimeout: 15000,
    trace: 'off',
    screenshot: 'off',
    video: 'off',
  },
});
