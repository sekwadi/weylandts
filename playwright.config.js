// @ts-check
import { defineConfig, devices } from '@playwright/test';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '.env') });

const authStatePath = path.resolve(__dirname, '.auth', 'user.json');
const hasAuthState = fs.existsSync(authStatePath);

/**
 * @see https://playwright.dev/docs/test-configuration
 */
export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : 4,
  timeout: 60_000,

  reporter: [
    ['html', { open: 'never', outputFolder: 'playwright-report' }],
    ['list'],
  ],

  expect: {
    timeout: 10_000,
    toHaveScreenshot: {
      maxDiffPixels: 1500,
      maxDiffPixelRatio: 0.02,
      threshold: 0.2,
    },
  },

  use: {
    baseURL: process.env.BASE_URL || 'https://www.weylandts.co.za/',
    trace: 'on-first-retry',
    video: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },

  snapshotPathTemplate: '{testDir}/{testFileDir}/__snapshots__/{testFileName}-{projectName}/{arg}{ext}',

  projects: [
   { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    ...(hasAuthState
      ? [{
          name: 'chromium-authenticated',
          use: {
            ...devices['Desktop Chrome'],
            storageState: authStatePath,
          },
        }]
      : []),
   { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] }, retries: process.env.CI ? 3 : 1 },
   /* { name: 'Mobile Chrome', use: { ...devices['Pixel 5'] } },
    { name: 'Mobile Safari', use: { ...devices['iPhone 12'] } }, */
  ],
});
