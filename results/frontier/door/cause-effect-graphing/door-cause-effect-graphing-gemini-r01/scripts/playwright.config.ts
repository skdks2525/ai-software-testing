import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  workers: 1,
  retries: 0,
  timeout: 10 * 60 * 1000,
  use: {
    baseURL: 'https://door.deu.ac.kr',
    headless: false,
    screenshot: 'off',
    video: 'off',
    trace: 'off',
    actionTimeout: 10000,
    navigationTimeout: 20000,
  },
  reporter: [
    ['list'],
    ['json', { outputFile: `local-evidence/playwright-report-attempt${process.env.CEG_ATTEMPT_NO ?? '2'}.json` }],
  ],
});
