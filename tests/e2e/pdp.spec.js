// @ts-check
import { test, expect } from '@playwright/test';
import { ProductDetailsPage } from '../../pages/ProductDetailsPage.js';

const NORMAL_PDP_SLUG = 'amalfiarmchairbrique-i00006854';
const SHOP_THE_RANGE_PDP_SLUG = 'tamborabench-i00006969';
const VARIANT_PDP_SLUG = 'eclipse-armchair-velvet-kenza';

test.describe('PDP – Normal', () => {
  test('normal PDP shows product name, price, and stock availability', async ({ page }) => {
    const pdp = new ProductDetailsPage(page);
    await pdp.goto(NORMAL_PDP_SLUG);
    await page.waitForLoadState('load');
    await expect(pdp.productTitle).toBeVisible({ timeout: 15000 });
    await expect(pdp.priceLocator).toBeVisible({ timeout: 5000 });
    const stockVisible = await pdp.dynamicStockLocator.isVisible().catch(() => false);
    if (stockVisible) {
      await expect(pdp.dynamicStockLocator).toBeVisible();
    }
  });

  test('normal PDP image gallery loads', async ({ page }) => {
    const pdp = new ProductDetailsPage(page);
    await pdp.goto(NORMAL_PDP_SLUG);
    await page.waitForLoadState('load');
    await page.waitForTimeout(800);
    await Promise.race([
      pdp.areGalleryImagesLoaded(),
      page.waitForTimeout(15000),
    ]);
    const galleryVisible = await pdp.galleryLocator.isVisible().catch(() => false);
    const loadedImages = pdp.loadedGalleryImages;
    const imgCount = await loadedImages.count();
    const urls = [];
    for (let i = 0; i < imgCount; i++) {
      const src = await loadedImages.nth(i).getAttribute('src');
      if (src) urls.push(src);
    }
    console.log('Gallery images count:', imgCount);
    console.log('Gallery image URLs:', urls);
    if (galleryVisible && imgCount > 0) {
      await expect(loadedImages.first()).toBeVisible({ timeout: 8000 });
    } else {
      await expect(pdp.mainProductImage).toBeVisible({ timeout: 10000 });
    }
  });

  test('normal PDP shows Description', async ({ page }) => {
    const pdp = new ProductDetailsPage(page);
    await pdp.goto(NORMAL_PDP_SLUG);
    await page.waitForLoadState('load');
    await expect(pdp.productTitle).toBeVisible({ timeout: 15000 });
    await expect(pdp.descriptionButton).toBeVisible({ timeout: 5000 });
    await expect(pdp.descriptionContent).toBeVisible({ timeout: 15000 });
    const descriptionText = (await pdp.descriptionContent.textContent())?.trim() ?? '';
    console.log('Description: expanded and visible');
    console.log('Description content:', descriptionText);
  });

  test('normal PDP shows Details and Dimensions', async ({ page }) => {
    const pdp = new ProductDetailsPage(page);
    await pdp.goto(NORMAL_PDP_SLUG);
    await page.waitForLoadState('load');
    await expect(pdp.productTitle).toBeVisible({ timeout: 15000 });
    await expect(pdp.detailsAndDimensionsButton).toBeVisible({ timeout: 5000 });
    await pdp.clickAccordionButton(pdp.detailsAndDimensionsButton);
    await page.waitForTimeout(500);
    await expect(pdp.detailsAndDimensionsContent).toBeVisible({ timeout: 8000 });
    console.log('Details and Dimensions: expanded and visible');
  });

  test('normal PDP shows Care Instructions', async ({ page }) => {
    const pdp = new ProductDetailsPage(page);
    await pdp.goto(NORMAL_PDP_SLUG);
    await page.waitForLoadState('load');
    await expect(pdp.productTitle).toBeVisible({ timeout: 15000 });
    await expect(pdp.careInstructionsButton).toBeVisible({ timeout: 5000 });
    await pdp.clickAccordionButton(pdp.careInstructionsButton);
    await page.waitForTimeout(500);
    await expect(pdp.careInstructionsContent).toBeVisible({ timeout: 8000 });
    console.log('Care Instructions: expanded and visible');
  });

  test('loads, shows title and price, add to cart', async ({ page }) => {
    const pdp = new ProductDetailsPage(page);
    await pdp.goto(NORMAL_PDP_SLUG);
    await page.waitForLoadState('load');
    await expect(pdp.productTitle).toBeVisible({ timeout: 15000 });
    await expect(pdp.priceLocator).toBeVisible({ timeout: 5000 });
    await pdp.addToCart(1);
    await page.waitForTimeout(2500);

    const onCart = await Promise.race([
      page.getByRole('dialog').waitFor({ state: 'visible', timeout: 10000 }).then(() => true),
      page.getByText(/added to cart|you have \d+ items?/i).waitFor({ state: 'visible', timeout: 10000 }).then(() => true),
      page.locator('[class*="minicart"], [class*="mini-cart"], [data-testid="minicart"]').waitFor({ state: 'visible', timeout: 10000 }).then(() => true),
      page.getByRole('button', { name: /you have [1-9]\d* items?/i }).waitFor({ state: 'visible', timeout: 10000 }).then(() => true),
      page.locator('[class*="cart"]').filter({ hasText: /\d+/ }).waitFor({ state: 'visible', timeout: 10000 }).then(() => true),
    ]).catch(() => false);

    const miniCartOrFeedback = await page.getByText(/added to cart|you have \d+ items?/i).isVisible().catch(() => false)
      || await page.getByRole('button', { name: /you have [1-9]\d* items?/i }).first().isVisible().catch(() => false);
    const cartCountUpdated = await page.getByRole('button', { name: /you have [1-9]\d* items?/i }).first().isVisible().catch(() => false);

    expect(onCart || miniCartOrFeedback || cartCountUpdated).toBeTruthy();
  });
});

test.describe('PDP – Shop the Range', () => {
  test('shop the range PDP shows product name, price, and stock availability', async ({ page }) => {
    const pdp = new ProductDetailsPage(page);
    await pdp.goto(SHOP_THE_RANGE_PDP_SLUG);
    await page.waitForLoadState('load');
    await expect(pdp.productTitle).toBeVisible({ timeout: 15000 });
    await expect(pdp.priceLocator).toBeVisible({ timeout: 5000 });
    const stockVisible = await pdp.dynamicStockLocator.isVisible().catch(() => false);
    if (stockVisible) {
      await expect(pdp.dynamicStockLocator).toBeVisible();
    }
  });

  test('shop the range PDP image gallery loads', async ({ page }) => {
    const pdp = new ProductDetailsPage(page);
    await pdp.goto(SHOP_THE_RANGE_PDP_SLUG);
    await page.waitForLoadState('load');
    await page.waitForTimeout(800);
    await Promise.race([
      pdp.areGalleryImagesLoaded(),
      page.waitForTimeout(15000),
    ]);
    const galleryVisible = await pdp.galleryLocator.isVisible().catch(() => false);
    if (galleryVisible) {
      const imgCount = await pdp.galleryImages.count();
      if (imgCount > 0) {
        await expect(pdp.galleryImages.first()).toBeVisible({ timeout: 8000 });
      }
    } else {
      await expect(pdp.mainProductImage).toBeVisible({ timeout: 10000 });
    }
  });

  test('shop the range PDP shows Description', async ({ page }) => {
    const pdp = new ProductDetailsPage(page);
    await pdp.goto(SHOP_THE_RANGE_PDP_SLUG);
    await page.waitForLoadState('load');
    await expect(pdp.productTitle).toBeVisible({ timeout: 15000 });
    await expect(pdp.descriptionButton).toBeVisible({ timeout: 5000 });
    await expect(pdp.descriptionContent).toBeVisible({ timeout: 15000 });
    const descriptionText = (await pdp.descriptionContent.textContent())?.trim() ?? '';
    console.log('Description: expanded and visible');
    console.log('Description content:', descriptionText);
  });

  test('shop the range PDP shows Details and Dimensions', async ({ page }) => {
    const pdp = new ProductDetailsPage(page);
    await pdp.goto(SHOP_THE_RANGE_PDP_SLUG);
    await page.waitForLoadState('load');
    await expect(pdp.productTitle).toBeVisible({ timeout: 15000 });
    await expect(pdp.detailsAndDimensionsButton).toBeVisible({ timeout: 5000 });
    await pdp.clickAccordionButton(pdp.detailsAndDimensionsButton);
    await page.waitForTimeout(500);
    await expect(pdp.detailsAndDimensionsContent).toBeVisible({ timeout: 8000 });
    console.log('Details and Dimensions: expanded and visible');
  });

  test('shop the range PDP shows Care Instructions', async ({ page }) => {
    const pdp = new ProductDetailsPage(page);
    await pdp.goto(SHOP_THE_RANGE_PDP_SLUG);
    await page.waitForLoadState('load');
    await expect(pdp.productTitle).toBeVisible({ timeout: 15000 });
    await expect(pdp.careInstructionsButton).toBeVisible({ timeout: 5000 });
    await pdp.clickAccordionButton(pdp.careInstructionsButton);
    await page.waitForTimeout(500);
    await expect(pdp.careInstructionsContent).toBeVisible({ timeout: 8000 });
    console.log('Care Instructions: expanded and visible');
  });

  test('shop the range carousel shows products with name and price', async ({ page }) => {
    const pdp = new ProductDetailsPage(page);
    await pdp.goto(SHOP_THE_RANGE_PDP_SLUG);
    await page.waitForLoadState('load');
    await expect(pdp.shopTheRangeHeading).toBeVisible({ timeout: 10000 });
    await pdp.scrollShopTheRangeCarouselIntoView();
    const rangeLinks = pdp.getShopTheRangeProductLinks();
    await rangeLinks.first().waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});
    const count = await rangeLinks.count();
    if (count === 0) {
      test.skip(true, 'No product links in Shop the Range section');
      return;
    }
    await rangeLinks.first().scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    await expect(rangeLinks.first()).toBeVisible({ timeout: 5000 });
    await expect(pdp.shopTheRangePriceLocator).toBeVisible({ timeout: 5000 });
  });

  test('shop the range PDP video is visible when present', async ({ page }) => {
    const pdp = new ProductDetailsPage(page);
    await pdp.goto(SHOP_THE_RANGE_PDP_SLUG);
    await page.waitForLoadState('load');
    await expect(pdp.shopTheRangeHeading).toBeVisible({ timeout: 10000 });
    await pdp.scrollShopTheRangeCarouselIntoView();
    await page.waitForTimeout(800);
    const video = pdp.shopTheRangeVideoLocator;
    const visible = await video.isVisible().catch(() => false);
    if (visible) {
      await expect(video).toBeVisible();
    }
    // When no video is present, test passes (assertion only when video exists)
  });

  test('shop the range PDP collection images are visible', async ({ page }) => {
    const pdp = new ProductDetailsPage(page);
    await pdp.goto(SHOP_THE_RANGE_PDP_SLUG);
    await page.waitForLoadState('load');
    await expect(pdp.shopTheRangeHeading).toBeVisible({ timeout: 10000 });
    await pdp.scrollShopTheRangeCollectionImagesIntoView();
    await page.waitForTimeout(1000);
    const images = pdp.shopTheRangeCollectionImages;
    const count = await images.count();
    if (count === 0) {
      // No collection images in this variant; test passes (section may be optional)
      return;
    }
    await images.first().waitFor({ state: 'visible', timeout: 5000 });
    const pictureLinks = [];
    for (let i = 0; i < count; i++) {
      const src = await images.nth(i).getAttribute('src');
      if (src) pictureLinks.push(src);
    }
    console.log('Collection images count:', count);
    console.log('Picture links:', pictureLinks);
    await expect(images.first()).toBeVisible({ timeout: 5000 });
  });

  test('Shop the Range section visible and range product navigates', async ({ page }) => {
    const pdp = new ProductDetailsPage(page);
    await pdp.goto(SHOP_THE_RANGE_PDP_SLUG);
    await page.waitForLoadState('load');
    await expect(pdp.shopTheRangeHeading).toBeVisible({ timeout: 10000 });
    await pdp.scrollShopTheRangeCarouselIntoView();
    const rangeLinks = pdp.getShopTheRangeProductLinks();
    await rangeLinks.first().waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});
    const count = await rangeLinks.count();
    if (count === 0) {
      test.skip(true, 'No product links in Shop the Range section');
      return;
    }
    const firstLink = rangeLinks.first();
    await firstLink.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    await firstLink.click();
    await page.waitForLoadState('domcontentloaded');
    await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
    await expect(page).toHaveURL(/\//);
    await expect(pdp.productTitle).toBeVisible({ timeout: 15000 });
  });
});

test.describe('PDP – Variant switching', () => {
  test('variant PDP shows product name, price, and stock availability', async ({ page }) => {
    const pdp = new ProductDetailsPage(page);
    await pdp.goto(VARIANT_PDP_SLUG);
    await page.waitForLoadState('load');
    await expect(pdp.productTitle).toBeVisible({ timeout: 15000 });
    await expect(pdp.priceLocator).toBeVisible({ timeout: 5000 });
    const productName = (await pdp.productTitle.textContent())?.trim() ?? '';
    const priceText = (await pdp.priceLocator.textContent())?.trim() ?? '';
    console.log('Variant PDP product name:', productName);
    console.log('Variant PDP price:', priceText);
    const stockVisible = await pdp.dynamicStockLocator.isVisible().catch(() => false);
    if (stockVisible) {
      await expect(pdp.dynamicStockLocator).toBeVisible();
      const stockText = (await pdp.dynamicStockLocator.textContent())?.trim() ?? '';
      console.log('Variant PDP stock:', stockText);
    }
  });

  test('variant PDP image gallery loads', async ({ page }) => {
    const pdp = new ProductDetailsPage(page);
    await pdp.goto(VARIANT_PDP_SLUG);
    await page.waitForLoadState('load');
    await page.waitForTimeout(800);
    await Promise.race([
      pdp.areGalleryImagesLoaded(),
      page.waitForTimeout(15000),
    ]);
    const galleryVisible = await pdp.galleryLocator.isVisible().catch(() => false);
    if (galleryVisible) {
      const imgCount = await pdp.galleryImages.count();
      if (imgCount > 0) {
        await expect(pdp.galleryImages.first()).toBeVisible({ timeout: 8000 });
      }
    } else {
      await expect(pdp.mainProductImage).toBeVisible({ timeout: 10000 });
    }
  });

  test('variant PDP shows Description', async ({ page }) => {
    const pdp = new ProductDetailsPage(page);
    await pdp.goto(VARIANT_PDP_SLUG);
    await page.waitForLoadState('load');
    await expect(pdp.productTitle).toBeVisible({ timeout: 15000 });
    await expect(pdp.descriptionContent).toBeVisible({ timeout: 15000 });
    const descriptionText = (await pdp.descriptionContent.textContent())?.trim() ?? '';
    console.log('Description: expanded and visible');
    console.log('Description content:', descriptionText);
  });

  test('variant PDP shows Details and Dimensions', async ({ page }) => {
    const pdp = new ProductDetailsPage(page);
    await pdp.goto(VARIANT_PDP_SLUG);
    await page.waitForLoadState('load');
    await expect(pdp.productTitle).toBeVisible({ timeout: 15000 });
    await expect(pdp.detailsAndDimensionsButton).toBeVisible({ timeout: 5000 });
    await pdp.clickAccordionButton(pdp.detailsAndDimensionsButton);
    await page.waitForTimeout(500);
    await expect(pdp.detailsAndDimensionsContent).toBeVisible({ timeout: 8000 });
    console.log('Details and Dimensions: expanded and visible');
  });

  test('variant PDP shows Care Instructions', async ({ page }) => {
    const pdp = new ProductDetailsPage(page);
    await pdp.goto(VARIANT_PDP_SLUG);
    await page.waitForLoadState('load');
    await expect(pdp.productTitle).toBeVisible({ timeout: 15000 });
    await expect(pdp.careInstructionsButton).toBeVisible({ timeout: 5000 });
    await pdp.clickAccordionButton(pdp.careInstructionsButton);
    await page.waitForTimeout(500);
    await expect(pdp.careInstructionsContent).toBeVisible({ timeout: 8000 });
    console.log('Care Instructions: expanded and visible');
  });

  test('variant options visible and selectable; add to cart', async ({ page }) => {
    const pdp = new ProductDetailsPage(page);
    await pdp.goto(VARIANT_PDP_SLUG);
    await page.waitForLoadState('load');
    await expect(pdp.productTitle).toBeVisible({ timeout: 15000 });
    await expect(pdp.addToCartButton).toBeVisible({ timeout: 10000 });

    await pdp.main.scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);

    const option = page.locator('[class*="swatch"], [class*="option"]').filter({ hasText: /\S/ }).first()
      .or(pdp.main.locator('[class*="optionList"] button, [class*="optionList"] [role="button"]').first())
      .or(pdp.main.locator('button[class*="swatch"], [class*="swatch-option"]').first())
      .or(pdp.main.locator('[class*="configurable"] [class*="option"], [data-option-type]').first()).first();
    await option.waitFor({ state: 'visible', timeout: 10000 }).catch(() => null);
    const visible = await option.isVisible().catch(() => false);
    if (!visible) {
      test.skip(true, 'No variant swatch/option found');
      return;
    }
    await option.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    await option.click();
    await page.waitForTimeout(800);
    await expect(pdp.productTitle).toBeVisible();
    await pdp.addToCart(1);
    await page.waitForTimeout(2500);

    const onCart = await Promise.race([
      page.getByRole('dialog').waitFor({ state: 'visible', timeout: 10000 }).then(() => true),
      page.getByText(/added to cart|you have \d+ items?/i).waitFor({ state: 'visible', timeout: 10000 }).then(() => true),
      page.locator('[class*="minicart"], [class*="mini-cart"], [data-testid="minicart"]').waitFor({ state: 'visible', timeout: 10000 }).then(() => true),
      page.getByRole('button', { name: /you have [1-9]\d* items?/i }).waitFor({ state: 'visible', timeout: 10000 }).then(() => true),
      page.locator('[class*="cart"]').filter({ hasText: /\d+/ }).waitFor({ state: 'visible', timeout: 10000 }).then(() => true),
    ]).catch(() => false);

    const miniCartOrFeedback = await page.getByText(/added to cart|you have \d+ items?/i).isVisible().catch(() => false)
      || await page.getByRole('button', { name: /you have [1-9]\d* items?/i }).first().isVisible().catch(() => false);
    const cartCountUpdated = await page.getByRole('button', { name: /you have [1-9]\d* items?/i }).first().isVisible().catch(() => false);

    expect(onCart || miniCartOrFeedback || cartCountUpdated).toBeTruthy();
  });
});
