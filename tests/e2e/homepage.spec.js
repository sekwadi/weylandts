// @ts-check
import { test, expect } from '@playwright/test';
import { HomePage } from '../../pages/HomePage.js';

test.describe('Homepage', () => {
  test.beforeEach(({}, testInfo) => {
    if (testInfo.project.name === 'webkit') testInfo.setTimeout(120_000);
  });

  test('loads and key sections visible', async ({ page }) => {
    const home = new HomePage(page);
    await home.goto();
    await page.waitForLoadState('domcontentloaded');
    await expect(home.heroHeading).toBeVisible({ timeout: 10000 });
    await expect(home.header).toBeVisible({ timeout: 5000 });
  });

  test('stores link navigates', async ({ page }) => {
    const home = new HomePage(page);
    await home.goto();
    await page.waitForLoadState('domcontentloaded');
    const storesLink = page.getByRole('link', { name: /stores|store locator|find a store/i }).first();
    await expect(storesLink).toBeVisible({ timeout: 10000 });
    await storesLink.click();
    await page.waitForLoadState('domcontentloaded');
    await expect(page).not.toHaveURL(/\/$/);
  });

  const mainCategories = [
    { name: 'Furniture', path: /\/furniture/ },
    { name: 'Homeware', path: /\/homeware/ },
    { name: 'Outdoor', path: /\/outdoor/ },
    { name: 'Sale', path: /\/sale/ },
  ];

  for (const category of mainCategories) {
    test(`main category ${category.name} navigates to PLP`, async ({ page }) => {
      const home = new HomePage(page);
      await home.goto();
      await page.waitForLoadState('domcontentloaded');
      await home.hoverMegaMenuCategory(category.name);
      const categoryLink = home.getMegaMenuCategoryLink(category.name);
      await expect(categoryLink).toBeVisible({ timeout: 10000 });
      await categoryLink.click();
      await page.waitForLoadState('domcontentloaded');
      await expect(page).toHaveURL(category.path);
      await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 });
    });
  }

  for (const category of mainCategories) {
    test(`mega menu hover ${category.name} shows sub-categories and logs them`, async ({ page }) => {
      const home = new HomePage(page);
      await home.goto();
      await page.waitForLoadState('domcontentloaded');
      await home.hoverMegaMenuCategory(category.name);
      await page.waitForTimeout(400);
      let subcategories = await home.getVisibleSubcategoryLinksAfterHover();
      if (subcategories.length === 0) {
        await page.waitForTimeout(500);
        subcategories = await home.getVisibleSubcategoryLinksAfterHover();
      }
      console.log(`${category.name} subcategories:`, subcategories.map((s) => s.text));
      expect(subcategories.length, `At least one subcategory link should be visible after hovering ${category.name}`).toBeGreaterThan(0);
    });
  }

  test('Contact link navigates to contact page', async ({ page }) => {
    const home = new HomePage(page);
    await home.goto();
    await page.waitForLoadState('domcontentloaded');
    await expect(home.contactLink).toBeVisible({ timeout: 10000 });
    await home.contactLink.click();
    await page.waitForLoadState('domcontentloaded');
    await expect(page).toHaveURL(/contact/);
  });

  test('Search opens', async ({ page }) => {
    const home = new HomePage(page);
    await home.goto();
    await page.waitForLoadState('domcontentloaded');
    await expect(home.searchTrigger).toBeVisible({ timeout: 10000 });

    const maxRetries = 3;
    let klevuVisible = false;
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      await home.openSearch();
      await page.waitForTimeout(attempt === 1 ? 2000 : 3000);
      const klevuContent = home.klevuSearchContent;
      await klevuContent.waitFor({ state: 'visible', timeout: 15000 }).catch(() => null);
      klevuVisible = await klevuContent.isVisible().catch(() => false);
      if (klevuVisible) break;
      await page.keyboard.press('Escape');
      await page.waitForTimeout(800);
    }

    if (klevuVisible) {
      await expect(home.klevuSearchContent).toBeVisible();
      const hasPopularSearches = await home.klevuPopularSearches.isVisible().catch(() => false);
      const hasRecommended = await home.klevuRecommendedProducts.isVisible().catch(() => false);
      expect(hasPopularSearches || hasRecommended, 'Klevu should show Popular Searches or RECOMMENDED PRODUCTS').toBe(true);
      return;
    }

    const searchbox = page.getByRole('searchbox').or(page.getByPlaceholder(/search/i)).first();
    await searchbox.waitFor({ state: 'visible', timeout: 8000 }).catch(() => null);
    await expect(searchbox).toBeVisible({ timeout: 5000 });
  });

  test('Account icon – hover and click Login', async ({ page }) => {
    const home = new HomePage(page);
    await home.goto();
    await page.waitForLoadState('domcontentloaded');
    await expect(home.accountTrigger).toBeVisible({ timeout: 10000 });
    await home.hoverAccountMenu();
    await home.clickAccountMenuOption('Login');
    await page.waitForLoadState('domcontentloaded');
    await expect(page).toHaveURL(/sign-in/);
  });

  test('Account icon – hover and click Sign up', async ({ page }) => {
    const home = new HomePage(page);
    await home.goto();
    await page.waitForLoadState('domcontentloaded');
    await expect(home.accountTrigger).toBeVisible({ timeout: 10000 });
    await home.hoverAccountMenu();
    await home.clickAccountMenuOption('Sign up');
    await page.waitForLoadState('domcontentloaded');
    await expect(page).toHaveURL(/create-account/);
  });

  test('Collection spotlights and View Collection links', async ({ page }) => {
    const home = new HomePage(page);
    await home.goto();
    await page.waitForLoadState('domcontentloaded');
    await expect(home.heroHeading).toBeVisible({ timeout: 10000 });
    const viewLinks = home.viewCollectionLinks;
    await expect(viewLinks.first()).toBeVisible({ timeout: 10000 });
    const count = await viewLinks.count();
    expect(count).toBeGreaterThan(0);
  });

  test('Shop by Category heading and tiles', async ({ page }) => {
    const home = new HomePage(page);
    await home.goto();
    await page.waitForLoadState('domcontentloaded');
    await home.scrollShopByCategoryIntoView();
    await expect(home.shopByCategoryHeading).toBeVisible({ timeout: 10000 });
    const tiles = home.getShopByCategoryCategoryLinks();
    await tiles.first().waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});
    const count = await tiles.count();
    expect(count).toBeGreaterThan(0);
  });

  test('Weylandtstudio and Learn More', async ({ page }) => {
    const home = new HomePage(page);
    await home.goto();
    await page.waitForLoadState('domcontentloaded');
    await expect(home.weylandtstudioSection).toBeVisible({ timeout: 10000 });
    await expect(home.weylandtstudioLearnMoreLink).toBeVisible({ timeout: 5000 });
  });

  test('Footer – newsletter, links, copyright', async ({ page }) => {
    const home = new HomePage(page);
    await home.goto();
    await page.waitForLoadState('domcontentloaded');
    await home.getFooterLocator().scrollIntoViewIfNeeded();
    await expect(home.getNewsletterInput()).toBeVisible({ timeout: 10000 });
    await expect(home.footerCompanyLinks.first()).toBeVisible({ timeout: 5000 });
    await expect(home.copyrightText).toBeVisible({ timeout: 5000 });
  });
});
