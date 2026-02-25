// @ts-check
import { test, expect } from '@playwright/test';
import { HomePage } from '../../pages/HomePage.js';
import { PLPPage } from '../../pages/PLPPage.js';

/** Wait for PLP to be ready (product count or cards). Retries by re-navigating to PLP up to maxRetries times. */
async function waitForPlpReadyWithRetry(page, home, plp, maxRetries = 3) {
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    const ready = await Promise.race([
      plp.productCards.first().waitFor({ state: 'attached', timeout: 15000 }),
      plp.productCountLocator.waitFor({ state: 'visible', timeout: 15000 }),
    ]).then(() => true).catch(() => false);
    const cardCount = await plp.productCards.count();
    if (ready && cardCount > 0) return;
    if (attempt < maxRetries - 1) {
      await home.goto();
      await page.waitForLoadState('domcontentloaded');
      await home.scrollShopByCategoryIntoView();
      await expect(home.shopByCategoryHeading).toBeVisible({ timeout: 10000 });
      const links = home.getShopByCategoryCategoryLinks();
      await links.first().waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});
      await links.first().scrollIntoViewIfNeeded();
      await page.waitForTimeout(200);
      await links.first().click();
      await page.waitForLoadState('domcontentloaded');
    }
  }
  await Promise.race([
    plp.productCards.first().waitFor({ state: 'attached', timeout: 15000 }),
    plp.productCountLocator.waitFor({ state: 'visible', timeout: 15000 }),
  ]);
}

test.describe('PLP', () => {
  test('navigate to PLP via Shop by Category and verify breadcrumb and product count', async ({ page }) => {
    const home = new HomePage(page);
    const plp = new PLPPage(page);
    await home.goto();
    await page.waitForLoadState('domcontentloaded');
    await home.scrollShopByCategoryIntoView();
    await expect(home.shopByCategoryHeading).toBeVisible({ timeout: 10000 });

    const links = home.getShopByCategoryCategoryLinks();
    await links.first().waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});
    const count = await links.count();
    if (count === 0) {
      test.skip(true, 'No category links in Shop by Category');
      return;
    }
    const randomIndex = Math.floor(Math.random() * count);
    await links.nth(randomIndex).scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
    await links.nth(randomIndex).click();
    await page.waitForLoadState('domcontentloaded');
    await waitForPlpReadyWithRetry(page, home, plp);

    const productCountLocator = plp.productCountLocator;
    const productCards = plp.productCards;

    const breadcrumbText = await plp.breadcrumbText.allTextContents().then((a) => a.join(' / ')).catch(() => '');
    const countText = await productCountLocator.isVisible().then((v) => v ? productCountLocator.textContent() : null).catch(() => null);
    const cardCount = await productCards.count();
    const productCount = countText || `${cardCount} products`;
    console.log('Breadcrumb:', breadcrumbText);
    console.log('Product count:', productCount);

    await expect(plp.breadcrumb).toBeVisible();
    expect(cardCount).toBeGreaterThan(0);
  });

  test('PLP products display name, price, image, and wishlist icon', async ({ page }) => {
    const home = new HomePage(page);
    const plp = new PLPPage(page);
    await home.goto();
    await page.waitForLoadState('domcontentloaded');
    await home.scrollShopByCategoryIntoView();
    await expect(home.shopByCategoryHeading).toBeVisible({ timeout: 10000 });
    const links = home.getShopByCategoryCategoryLinks();
    await links.first().waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});
    const count = await links.count();
    if (count === 0) {
      test.skip(true, 'No category links in Shop by Category');
      return;
    }
    await links.nth(0).scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
    await links.nth(0).click();
    await page.waitForLoadState('domcontentloaded');
    await waitForPlpReadyWithRetry(page, home, plp);

    const card = plp.productCards.first();
    const nameEl = plp.getProductName(card);
    const name = (await nameEl.getAttribute('aria-label')) || (await nameEl.textContent())?.trim() || (await card.locator('img').first().getAttribute('alt').catch(() => null)) || '';
    const priceEl = plp.getProductPrice(card);
    const imgEl = plp.getProductImage(card);
    const wishlistEl = plp.getProductWishlist(card);
    await expect(priceEl).toBeVisible({ timeout: 8000 });
    await expect(imgEl).toBeVisible({ timeout: 8000 });
    expect(name.length > 0 || (await imgEl.getAttribute('alt').catch(() => ''))).toBeTruthy();
    await expect(wishlistEl).toBeVisible({ timeout: 8000 });
  });

  test('Load more updates URL and loads more products', async ({ page }) => {
    const home = new HomePage(page);
    const plp = new PLPPage(page);
    await home.goto();
    await page.waitForLoadState('domcontentloaded');
    await home.scrollShopByCategoryIntoView();
    await expect(home.shopByCategoryHeading).toBeVisible({ timeout: 10000 });
    const links = home.getShopByCategoryCategoryLinks();
    await links.first().waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});
    const count = await links.count();
    if (count === 0) {
      test.skip(true, 'No category links in Shop by Category');
      return;
    }
    await links.nth(0).click();
    await page.waitForLoadState('domcontentloaded');
    await waitForPlpReadyWithRetry(page, home, plp);
    const initialCount = await plp.productCards.count();
    const loadMore = plp.loadMoreButton;
    await loadMore.scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await loadMore.waitFor({ state: 'visible', timeout: 10000 });
    const enabled = await loadMore.isEnabled().catch(() => false);
    if (!enabled) {
      test.skip(true, 'Load more not enabled or not found');
      return;
    }
    await loadMore.click({ force: true });
    await page.waitForLoadState('domcontentloaded').catch(() => {});
    await page.waitForTimeout(2000);
    await expect(async () => {
      const current = await plp.productCards.count();
      expect(current).toBeGreaterThan(initialCount);
    }).toPass({ timeout: 20000, intervals: [1000, 2000, 3000] });
    await expect(plp.page).toHaveURL(/\?page=/);
    console.log('URL after Load more:', plp.page.url());
  });

  test('Show Filters opens modal with breadcrumb and Filter heading', async ({ page }) => {
    const home = new HomePage(page);
    const plp = new PLPPage(page);
    await home.goto();
    await page.waitForLoadState('domcontentloaded');
    await home.scrollShopByCategoryIntoView();
    await expect(home.shopByCategoryHeading).toBeVisible({ timeout: 10000 });
    const links = home.getShopByCategoryCategoryLinks();
    await links.first().waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});
    const count = await links.count();
    if (count === 0) {
      test.skip(true, 'No category links in Shop by Category');
      return;
    }
    await links.nth(0).click();
    await page.waitForLoadState('domcontentloaded');
    await waitForPlpReadyWithRetry(page, home, plp);
    await expect(plp.showFiltersButton).toBeVisible({ timeout: 10000 });
    await plp.showFiltersButton.scrollIntoViewIfNeeded();
    await plp.showFiltersButton.click();
    await expect(plp.filterModal).toBeVisible({ timeout: 8000 });
    await expect(plp.filterModalHeading).toBeVisible({ timeout: 5000 });
    await expect(plp.filterModalBreadcrumb).toBeVisible({ timeout: 5000 });
  });

  test('Applying a filter updates URL with filter params', async ({ page }) => {
    const home = new HomePage(page);
    const plp = new PLPPage(page);
    await home.goto();
    await page.waitForLoadState('domcontentloaded');
    await home.scrollShopByCategoryIntoView();
    await expect(home.shopByCategoryHeading).toBeVisible({ timeout: 10000 });
    const links = home.getShopByCategoryCategoryLinks();
    await links.first().waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});
    const count = await links.count();
    if (count === 0) {
      test.skip(true, 'No category links in Shop by Category');
      return;
    }
    await links.nth(0).click();
    await page.waitForLoadState('domcontentloaded');
    await waitForPlpReadyWithRetry(page, home, plp);
    await expect(plp.showFiltersButton).toBeVisible({ timeout: 10000 });
    await plp.showFiltersButton.scrollIntoViewIfNeeded();
    await plp.showFiltersButton.click();
    await expect(plp.filterModal).toBeVisible({ timeout: 8000 });
    await plp.expandFilterBlock('Category');
    await page.waitForTimeout(300);
    const checkboxes = plp.filterCheckboxes;
    const n = await checkboxes.count();
    if (n === 0) {
      test.skip(true, 'No filter checkboxes');
      return;
    }
    await checkboxes.first().click();
    const applyBtn = plp.applyFiltersButton;
    const applyVisible = await applyBtn.isVisible().catch(() => false);
    if (applyVisible) {
      await applyBtn.click();
    } else {
      await page.keyboard.press('Escape');
    }
    await page.waitForTimeout(3000);
    await expect(plp.page).toHaveURL(/\?/);
    const is404 = await page.getByRole('heading', { name: '404' }).isVisible().catch(() => false)
      || await page.getByText(/we are sorry.*not the page you were looking for/i).isVisible().catch(() => false);
    expect(is404, 'Page must not show 404 after applying filter').toBe(false);
    console.log('URL after filter:', plp.page.url());
  });
});
