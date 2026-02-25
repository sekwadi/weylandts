// @ts-check
import { test, expect } from '@playwright/test';
import { HomePage } from '../pages/HomePage.js';

test.describe('Homepage Visual', () => {
  test('above-the-fold', async ({ page }) => {
    const home = new HomePage(page);
    await home.goto();
    await page.waitForLoadState('load');
    await expect(home.heroHeading).toBeVisible({ timeout: 10000 });

    await expect(page).toHaveScreenshot('homepage-above-fold.png', {
      fullPage: false,
      mask: [home.getAnnouncementBarLocator()],
    });
  });

  test('full page', async ({ page }) => {
    const home = new HomePage(page);
    await home.goto();
    await page.waitForLoadState('load');
    await expect(home.heroHeading).toBeVisible({ timeout: 10000 });
    await home.getFooterLocator().scrollIntoViewIfNeeded();
    await page.waitForLoadState('networkidle').catch(() => { });

    await expect(page).toHaveScreenshot('homepage-full.png', {
      fullPage: true,
      maxDiffPixels: 1000,
      mask: [
        home.getAnnouncementBarLocator(),
        home.getCollectionSpotlightLocators(),
      ],
    });
  });
});
