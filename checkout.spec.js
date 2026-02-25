// @ts-check
import { test, expect } from '@playwright/test';
import { ProductDetailsPage } from './pages/ProductDetailsPage.js';
import { CartPage } from './pages/CartPage.js';
import { CheckoutPage } from './pages/CheckoutPage.js';

const PDP_SLUG = 'amalfiarmchairbrique-i00006854';

test.describe('Checkout flow', () => {
  test('PDP → Add to cart → Cart → Proceed to checkout', async ({ page }) => {
    const pdp = new ProductDetailsPage(page);
    const cartPage = new CartPage(page);
    const checkoutPage = new CheckoutPage(page);

    await test.step('Open product and add to cart', async () => {
      await pdp.goto(PDP_SLUG);
      await page.waitForLoadState('load');
      await pdp.addToCart(1);
    });
    await test.step('Go to cart', async () => {
      await page.waitForLoadState('networkidle').catch(() => {});
      if (!page.url().includes('/cart')) {
        await cartPage.goto();
      }
      await expect(page).toHaveURL(/cart/);
    });
    await test.step('Proceed to checkout', async () => {
      await cartPage.clickProceedToCheckout();
    });
    await test.step('Reach checkout or sign-in', async () => {
      await expect(page).toHaveURL(/\/(checkout|sign-in|shipping|payment)/, { timeout: 15000 });
    });
  });

  test('Cart page – line items and proceed button', async ({ page }) => {
    const pdp = new ProductDetailsPage(page);
    const cartPage = new CartPage(page);
    await pdp.goto(PDP_SLUG);
    await page.waitForLoadState('load');
    await pdp.addToCart(1);
    await page.waitForLoadState('networkidle').catch(() => {});
    await cartPage.goto();
    await test.step('Cart heading visible', async () => {
      await expect(cartPage.pageHeading).toBeVisible();
    });
    await test.step('Proceed to checkout visible', async () => {
      await expect(cartPage.proceedToCheckoutButton).toBeVisible();
    });
  });
});
