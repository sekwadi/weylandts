// @ts-check
import { test, expect } from '@playwright/test';
import { ProductDetailsPage } from '../pages/ProductDetailsPage.js';

const NORMAL_PDP_SLUG = 'amalfiarmchairbrique-i00006854';
const SHOP_THE_RANGE_PDP_SLUG = 'tamborabench-i00006969';

test.describe('PDP Visual', () => {
  test('normal PDP – full page with price/gallery/stock masked', async ({ page }) => {
    const pdp = new ProductDetailsPage(page);
    await pdp.goto(NORMAL_PDP_SLUG);
    await page.waitForLoadState('load');
    await expect(pdp.productTitle).toBeVisible({ timeout: 15000 });
    await page.waitForLoadState('networkidle').catch(() => { });

    const mask = [
      pdp.getPriceLocator(),
      pdp.getGalleryLocator(),
      pdp.getDynamicStockLocator(),
    ].filter(Boolean);
    await expect(page).toHaveScreenshot('pdp-normal-fullpage.png', {
      fullPage: true,
      mask,
    });
  });

  test('PDP with Shop the Range – full page with masking', async ({ page }) => {
    const pdp = new ProductDetailsPage(page);
    await pdp.goto(SHOP_THE_RANGE_PDP_SLUG);
    await page.waitForLoadState('load');
    await expect(pdp.productTitle).toBeVisible({ timeout: 15000 });
    await expect(pdp.page.getByRole('heading', { name: /shop the range/i })).toBeVisible({ timeout: 10000 });
    await page.waitForLoadState('networkidle').catch(() => { });

    const mask = [
      pdp.getPriceLocator(),
      pdp.getGalleryLocator(),
      pdp.getDynamicStockLocator(),
    ].filter(Boolean);
    await expect(page).toHaveScreenshot('pdp-shop-the-range-fullpage.png', {
      fullPage: true,
      mask,
    });
  });

  test('PDP Shop the Range – section only', async ({ page }) => {
    const pdp = new ProductDetailsPage(page);
    await pdp.goto(SHOP_THE_RANGE_PDP_SLUG);
    await page.waitForLoadState('load');
    await expect(pdp.page.getByRole('heading', { name: /shop the range/i })).toBeVisible({ timeout: 10000 });
    await page.waitForLoadState('networkidle').catch(() => { });

    const section = pdp.getShopTheRangeSectionLocator();
    await expect(section).toHaveScreenshot('pdp-shop-the-range-section.png', {
      maxDiffPixelRatio: 0.15,
    });
  });
});
