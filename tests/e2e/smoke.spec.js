// @ts-check
import { test, expect } from '@playwright/test';
import { HomePage } from '../../pages/HomePage.js';

test.describe('Smoke', () => {
  test('homepage loads', async ({ page }) => {
    const home = new HomePage(page);
    await home.goto();
    await page.waitForLoadState('domcontentloaded');
    await expect(home.heroHeading).toBeVisible({ timeout: 15000 });
  });
});
