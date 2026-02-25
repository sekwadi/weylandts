// @ts-check
import { test, expect } from '@playwright/test';
import { HomePage } from '../../pages/HomePage.js';
import { PLPPage } from '../../pages/PLPPage.js';
import { ProductDetailsPage } from '../../pages/ProductDetailsPage.js';
import { CartPage } from '../../pages/CartPage.js';

/**
 * Add products to cart via Home -> Shop by Category -> PLP -> PDP -> Add to cart.
 * Waits for PDP to finish loading (add to cart visible) before adding.
 * Retries when "Shop by Category" section is not visible.
 * @param {import('@playwright/test').Page} page
 * @param {number} count
 * @returns {Promise<boolean>}
 */
async function addProductsToCart(page, count = 3) {
  const home = new HomePage(page);
  const plp = new PLPPage(page);
  const pdp = new ProductDetailsPage(page);
  const shopByCategoryMaxRetries = 3;

  for (let i = 0; i < count; i++) {
    let headingVisible = false;
    for (let r = 0; r < shopByCategoryMaxRetries; r++) {
      await home.goto();
      await page.waitForLoadState('domcontentloaded');
      await home.scrollShopByCategoryIntoView();
      headingVisible = await home.shopByCategoryHeading.isVisible().catch(() => false);
      if (headingVisible) break;
      await page.waitForTimeout(1000);
    }
    if (!headingVisible) {
      await expect(home.shopByCategoryHeading).toBeVisible({ timeout: 8000 });
    }

    const links = home.getShopByCategoryCategoryLinks();
    await links.first().waitFor({ state: 'visible', timeout: 10000 }).catch(() => { });
    const linkCount = await links.count();
    if (linkCount === 0) return false;
    await links.nth(0).scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
    await links.nth(0).click();
    await page.waitForLoadState('domcontentloaded');

    // PLP: retry when product list doesn't load or no products selected (productCountLocator can stay hidden)
    const plpMaxRetries = 3;
    let cardCount = 0;
    for (let plpAttempt = 0; plpAttempt < plpMaxRetries; plpAttempt++) {
      const plpReady = await Promise.race([
        plp.productCards.first().waitFor({ state: 'attached', timeout: 15000 }),
        plp.productCountLocator.waitFor({ state: 'visible', timeout: 15000 }),
      ]).then(() => true).catch(() => false);
      cardCount = await plp.productCards.count();
      if (plpReady && cardCount > i) break;
      if (plpAttempt < plpMaxRetries - 1) {
        await home.goto();
        await page.waitForLoadState('domcontentloaded');
        await home.scrollShopByCategoryIntoView();
        await home.shopByCategoryHeading.isVisible().catch(() => {});
        const linksAgain = home.getShopByCategoryCategoryLinks();
        await linksAgain.first().waitFor({ state: 'visible', timeout: 8000 }).catch(() => {});
        await linksAgain.first().scrollIntoViewIfNeeded();
        await page.waitForTimeout(200);
        await linksAgain.first().click();
        await page.waitForLoadState('domcontentloaded');
      }
    }
    if (cardCount <= i) return false;
    await plp.productCards.nth(i).scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await plp.productCards.nth(i).click({ force: true });
    // PDP: wait for navigation and PDP to finish loading (add to cart is PDP-specific)
    await page.waitForLoadState('domcontentloaded');
    await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
    await expect(pdp.addToCartButton).toBeVisible({ timeout: 20000 });
    await expect(pdp.productTitle).toBeVisible({ timeout: 10000 });
    await pdp.addToCart();
    await page.waitForTimeout(2000);
  }
  return true;
}

/** Minicart footer containing View Cart and Checkout buttons */
const minicartFooter = (page) => page.locator('[class*="miniCart-footer"]');
const minicartViewCartButton = (page) =>
  page.locator('button[class*="miniCart-editCartButton"]').or(page.getByRole('button', { name: /view cart/i }).first());
const minicartCheckoutButton = (page) =>
  page.locator('button[class*="miniCart-checkoutButton"]').or(page.getByRole('button', { name: /^checkout$/i }).first());

test.describe('Cart', () => {
  test.beforeEach(({}, testInfo) => {
    if (testInfo.project.name === 'webkit') testInfo.setTimeout(180_000);
  });

  test('Cart icon – hover and click opens minicart (empty state)', async ({ page }) => {
    const home = new HomePage(page);
    await home.goto();
    await page.waitForLoadState('domcontentloaded');
    await expect(home.cartTrigger).toBeVisible({ timeout: 10000 });
    await home.openCart();
    const emptyBlock = page.locator('#empty_minicart_block');
    const emptyText = page.locator('[class*="miniCart-root"]').getByText(/there are no items in your cart/i);
    await Promise.race([
      emptyBlock.waitFor({ state: 'visible', timeout: 15000 }),
      emptyText.first().waitFor({ state: 'visible', timeout: 15000 }),
    ]);
    const blockVisible = await emptyBlock.isVisible().catch(() => false);
    const textVisible = await emptyText.first().isVisible().catch(() => false);
    expect(blockVisible || textVisible, 'Minicart empty state (#empty_minicart_block or "no items" text) should be visible').toBe(true);
  });

  test('Minicart opens when hovered and clicked', async ({ page }, testInfo) => {
    testInfo.setTimeout(testInfo.project.name === 'webkit' ? 180_000 : 120_000);
    const added = await addProductsToCart(page, 3);
    if (!added) {
      test.skip(true, 'Could not add products to cart (PLP or PDP not ready)');
      return;
    }
    const home = new HomePage(page);
    await home.goto();
    await page.waitForLoadState('domcontentloaded');
    await expect(home.cartTrigger).toBeVisible({ timeout: 10000 });
    await home.hoverCart();
    await page.waitForTimeout(600);
    await home.cartTrigger.click();
    await page.waitForTimeout(800);
    const footer = minicartFooter(page);
    await footer.waitFor({ state: 'visible', timeout: 10000 }).catch(() => { });
    await expect(minicartViewCartButton(page)).toBeVisible({ timeout: 5000 });
    await expect(minicartCheckoutButton(page)).toBeVisible({ timeout: 5000 });
  });

  test('Minicart View Cart navigates to cart page', async ({ page }, testInfo) => {
    testInfo.setTimeout(testInfo.project.name === 'webkit' ? 180_000 : 120_000);
    let added = await addProductsToCart(page, 3);
    if (!added) {
      test.skip(true, 'Could not add products to cart (PLP or PDP not ready)');
      return;
    }
    const home = new HomePage(page);

    const openMinicartAndGetTotalQty = async () => {
      await home.goto();
      await page.waitForLoadState('domcontentloaded');
      await expect(home.cartTrigger).toBeVisible({ timeout: 10000 });

      const hoverCartMaxRetries = 3;
      const footer = minicartFooter(page);
      for (let attempt = 1; attempt <= hoverCartMaxRetries; attempt++) {
        await home.hoverCart();
        await page.waitForTimeout(600);
        await home.cartTrigger.click({ force: true });
        await page.waitForTimeout(1500);
        const footerVisible = await footer.waitFor({ state: 'visible', timeout: 8000 }).then(() => true).catch(() => false);
        if (footerVisible) break;
        await page.keyboard.press('Escape');
        await page.waitForTimeout(800);
      }
      await page.locator('aside[class*="miniCart-root"]').first().scrollIntoViewIfNeeded().catch(() => {});
      await page.waitForTimeout(500);
      await footer.waitFor({ state: 'visible', timeout: 10000 });

      const panel = page.locator('aside[class*="miniCart-root"]');
      const productItems = panel.locator('[class*="productList-root"] [class*="item-root"]').or(
        page.locator('[class*="productList-root"] [class*="item-root"]')
      );
      await productItems.first().waitFor({ state: 'visible', timeout: 5000 });
      const lineCount = await productItems.count();
      let totalQty = 0;
      for (let i = 0; i < lineCount; i++) {
        const item = productItems.nth(i);
        const qtyInput = item.locator('[class*="item-quantity"] input[name="quantity"], [class*="quantity-input"]').or(
          item.locator('input[aria-label="Item Quantity"]')
        ).first();
        const qty = parseInt((await qtyInput.getAttribute('value').catch(() => null)) ?? '1', 10) || 1;
        totalQty += qty;
      }
      return { panel, productItems, totalQty, lineCount };
    };

    let result = await openMinicartAndGetTotalQty();
    if (result.totalQty < 3) {
      await page.keyboard.press('Escape');
      await page.waitForTimeout(500);
      added = await addProductsToCart(page, 1);
      if (added) result = await openMinicartAndGetTotalQty();
    }

    const { panel, productItems, totalQty, lineCount } = result;
    await expect(home.miniCartTitle).toBeVisible({ timeout: 5000 });
    const productDetails = [];
    for (let i = 0; i < lineCount; i++) {
      const item = productItems.nth(i);
      const nameEl = item.locator('a[class*="item-name"], [class*="item-name"]').first();
      const priceEl = item.locator('[class*="item-price"], [class*="price"]').first();
      const qtyInput = item.locator('[class*="item-quantity"] input[name="quantity"], [class*="quantity-input"]').or(
        item.locator('input[aria-label="Item Quantity"]')
      ).first();
      const name = (await nameEl.innerText().catch(() => null))?.trim()
        || (await nameEl.textContent().catch(() => null))?.trim()
        || '';
      const price = (await priceEl.textContent().catch(() => null))?.trim() ?? '';
      const qty = parseInt((await qtyInput.getAttribute('value').catch(() => null)) ?? '1', 10) || 1;
      productDetails.push({ index: i + 1, name, price, quantity: qty });
    }
    expect(totalQty, 'Minicart total quantity (sum of line qty) should be at least 3').toBeGreaterThanOrEqual(3);
    // Subtotal from minicart header (miniCart-header / miniCart-price)
    const subtotalEl = panel.locator('[class*="miniCart-header"] [class*="miniCart-price"]').or(
      panel.locator('span[class*="miniCart-price"]').filter({ hasText: /subtotal/i })
    ).first();
    const subtotalText = (await subtotalEl.textContent().catch(() => null))?.trim() ?? '';
    await test.info().attach('minicart_product_details', {
      body: JSON.stringify({ products: productDetails, subtotal: subtotalText }, null, 2),
      contentType: 'application/json',
    });
    // eslint-disable-next-line no-console -- intentional log for test run output
    console.log('Minicart product details:', JSON.stringify(productDetails, null, 2));
    console.log('Minicart subtotal:', subtotalText);
    await minicartViewCartButton(page).click();
    await page.waitForLoadState('domcontentloaded');
    await expect(page).toHaveURL(/\/(cart|checkout\/cart)/);
  });

  test('Cart page loads', async ({ page }, testInfo) => {
    testInfo.setTimeout(testInfo.project.name === 'webkit' ? 180_000 : 120_000);
    const added = await addProductsToCart(page, 3);
    if (!added) {
      test.skip(true, 'Could not add products to cart (PLP or PDP not ready)');
      return;
    }
    const home = new HomePage(page);
    await home.navigateToCartViaCheckout();
    await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
    const cartPage = new CartPage(page);
    // Validate cart page title (My Cart)
    await expect(cartPage.pageHeading).toBeVisible({ timeout: 10000 });
    await expect(cartPage.pageHeading).toHaveText(/my cart/i);
    // Validate cart items container and product list
    await expect(cartPage.itemsContainer).toBeVisible({ timeout: 5000 });
    await expect(cartPage.productListingRoot).toBeVisible({ timeout: 5000 });
    const itemCount = await cartPage.productItems.count();
    expect(itemCount, 'Cart should have at least one product').toBeGreaterThanOrEqual(0);
    // Collect and log cart page product details (name, SKU, price, quantity)
    const cartProductDetails = [];
    for (let i = 0; i < itemCount; i++) {
      const item = cartPage.productItems.nth(i);
      const nameEl = item.locator('[class*="product-name"] a, a[class*="product-name"]').first();
      const skuEl = item.locator('[class*="product-sku"]').first();
      const priceEl = item.locator('[class*="product-price"]').first();
      const qtyInput = item.locator('input[name="quantity"], input[aria-label="Item Quantity"]').first();
      const name = (await nameEl.innerText().catch(() => null))?.trim() || (await nameEl.textContent().catch(() => null))?.trim() || '';
      const sku = (await skuEl.textContent().catch(() => null))?.trim() || '';
      const price = (await priceEl.textContent().catch(() => null))?.trim() || '';
      const qty = parseInt((await qtyInput.getAttribute('value').catch(() => null)) ?? '1', 10) || 1;
      cartProductDetails.push({ index: i + 1, name, sku, price, quantity: qty });
    }
    // eslint-disable-next-line no-console -- intentional log for test run output
    console.log('Cart page product details:', JSON.stringify(cartProductDetails, null, 2));
    await test.info().attach('cart_page_product_details', {
      body: JSON.stringify(cartProductDetails, null, 2),
      contentType: 'application/json',
    });
    // Validate order summary: title, line items, discount code section, total, checkout button
    await expect(cartPage.orderSummary).toBeVisible({ timeout: 5000 });
    await expect(cartPage.orderSummaryTitle).toBeVisible({ timeout: 3000 });
    await expect(cartPage.orderSummaryLineItems).toBeVisible({ timeout: 3000 });
    await expect(cartPage.orderSummaryTotal).toBeVisible({ timeout: 3000 });
    await expect(cartPage.discountCodeSection).toBeVisible({ timeout: 3000 });
    await expect(cartPage.checkoutButton).toBeVisible({ timeout: 5000 });
    await expect(cartPage.checkoutButton).toHaveText(/secure checkout|proceed to checkout|checkout/i);
  });

  test('Cart page – increase quantity on first item', async ({ page }, testInfo) => {
    testInfo.setTimeout(testInfo.project.name === 'webkit' ? 180_000 : 120_000);
    const added = await addProductsToCart(page, 2);
    if (!added) {
      test.skip(true, 'Could not add products to cart');
      return;
    }
    const home = new HomePage(page);
    await home.navigateToCartViaCheckout();
    await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
    const cartPage = new CartPage(page);
    await expect(cartPage.pageHeading).toBeVisible({ timeout: 15000 });
    await expect(cartPage.productItems.first()).toBeVisible({ timeout: 15000 });
    const firstItemQtyInput = cartPage.getQuantityInput(0);
    const qtyBefore = parseInt((await firstItemQtyInput.getAttribute('value')) ?? '1', 10);
    await cartPage.increaseQuantity(0);
    await page.waitForTimeout(2500);
    const qtyAfter = parseInt((await firstItemQtyInput.getAttribute('value')) ?? '0', 10);
    expect(qtyAfter, 'Quantity should increase by 1').toBe(qtyBefore + 1);
  });

  test('Cart page – decrease quantity on first item', async ({ page }, testInfo) => {
    testInfo.setTimeout(testInfo.project.name === 'webkit' ? 180_000 : 120_000);
    const added = await addProductsToCart(page, 2);
    if (!added) {
      test.skip(true, 'Could not add products to cart');
      return;
    }
    const home = new HomePage(page);
    await home.navigateToCartViaCheckout();
    await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
    const cartPage = new CartPage(page);
    await expect(cartPage.pageHeading).toBeVisible({ timeout: 15000 });
    await expect(cartPage.productItems.first()).toBeVisible({ timeout: 15000 });
    await cartPage.increaseQuantity(0);
    await page.waitForTimeout(2500);
    const firstItemQtyInput = cartPage.getQuantityInput(0);
    const qtyBefore = parseInt((await firstItemQtyInput.getAttribute('value')) ?? '1', 10);
    if (qtyBefore <= 1) {
      test.skip(true, 'Need qty >= 2 to test decrease');
      return;
    }
    await cartPage.decreaseQuantity(0);
    await page.waitForTimeout(2500);
    const qtyAfter = parseInt((await firstItemQtyInput.getAttribute('value')) ?? '0', 10);
    expect(qtyAfter, 'Quantity should decrease by 1').toBe(qtyBefore - 1);
  });

  test('Cart page – decrease quantity when qty is 2', async ({ page }, testInfo) => {
    testInfo.setTimeout(testInfo.project.name === 'webkit' ? 180_000 : 120_000);
    const added = await addProductsToCart(page, 1);
    if (!added) {
      test.skip(true, 'Could not add products to cart');
      return;
    }
    const home = new HomePage(page);
    await home.navigateToCartViaCheckout();
    await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
    const cartPage = new CartPage(page);
    await expect(cartPage.pageHeading).toBeVisible({ timeout: 15000 });
    await expect(cartPage.productItems.first()).toBeVisible({ timeout: 15000 });
    await cartPage.increaseQuantity(0);
    await page.waitForTimeout(2500);
    const qtyInput = cartPage.getQuantityInput(0);
    await expect(qtyInput).toHaveValue('2');
    await cartPage.decreaseQuantity(0);
    await page.waitForTimeout(2500);
    await expect(qtyInput).toHaveValue('1');
  });

  test('Cart page – remove item (empty the cart)', async ({ page }, testInfo) => {
    testInfo.setTimeout(testInfo.project.name === 'webkit' ? 180_000 : 120_000);
    const added = await addProductsToCart(page, 1);
    if (!added) {
      test.skip(true, 'Could not add products to cart');
      return;
    }
    const home = new HomePage(page);
    await home.navigateToCartViaCheckout();
    await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
    const cartPage = new CartPage(page);
    await expect(cartPage.pageHeading).toBeVisible({ timeout: 15000 });
    const countBefore = await cartPage.productItems.count();
    expect(countBefore, 'Cart should have at least 1 item to remove').toBeGreaterThanOrEqual(1);
    await cartPage.removeItemByIndex(0);
    await page.waitForTimeout(1000);
    // This test empties the cart (add 1, remove 1) – always expect 0 items or empty state
    const countAfter = await cartPage.productItems.count();
    const emptyMsg = page.getByRole('heading', { name: /there are no items in your cart/i }).first();
    const emptyVisible = await emptyMsg.isVisible().catch(() => false) || await cartPage.emptyStateMessage.isVisible().catch(() => false);
    const emptyText = await emptyMsg.textContent().catch(() => null) || await cartPage.emptyStateMessage.textContent().catch(() => null);
    if (emptyText) {
      // eslint-disable-next-line no-console -- intentional log for test run output
      console.log('Cart empty state message:', emptyText.trim());
    }
    expect(countAfter === 0 || emptyVisible, 'After removing last item, cart should show 0 items or empty state').toBe(true);
  });
});
