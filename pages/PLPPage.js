// @ts-check
import { BasePage } from './BasePage.js';

/**
 * Product Listing Page (PLP) – category page with products, filters, pagination.
 */
export class PLPPage extends BasePage {
  constructor(page) {
    super(page);
  }

  /** Breadcrumb / product count area (category-breadcrumbs or breadcrumbs-root). */
  get breadcrumb() {
    return this.page.locator('[class*="breadcrumbs-root"], [class*="category-breadcrumbs"]').first();
  }

  get breadcrumbText() {
    return this.breadcrumb.locator('a, span').filter({ hasText: /.+/ });
  }

  /** Product count text (e.g. "64 products") – same area as breadcrumb or dedicated. */
  get productCountLocator() {
    return this.page.locator('[class*="category-breadcrumbs"], [class*="breadcrumbs-root"]').filter({ hasText: /\d+\s*products?/i }).first()
      .or(this.page.getByText(/\d+\s*products?|showing\s+\d+|results?/i).first());
  }

  /** Gallery container (gallery-root-PGI). */
  get galleryRoot() {
    return this.main.locator('[class*="gallery-root"]').first();
  }

  /** Product card containers (item-root--sp). */
  get productCardItems() {
    return this.main.locator('[class*="item-root"]').filter({ has: this.page.locator('a[href^="/"]') });
  }

  /** Product cards: one product link per card (item-name link only; avoid image link which shares same href). */
  get productCards() {
    return this.main.locator('[class*="gallery-root"] a[class*="item-name"]')
      .or(this.main.locator('[class*="item-root"] a[class*="item-name"]'));
  }

  /** First product card (product link). */
  get firstProductCard() {
    return this.productCards.first();
  }

  /** Ancestor item-root for a card element (Playwright locators have no .closest()). */
  _itemRootFor(cardLocator) {
    return cardLocator.locator('xpath=ancestor::*[contains(@class, "item-root")][1]').first();
  }

  /** Product name: the name link in the card (exactly one – do not add cardLocator or image link). */
  getProductName(cardLocator) {
    const root = this._itemRootFor(cardLocator);
    return root.locator('a[class*="item-name"]').first();
  }

  /** Price: item-price container in same card (single element; avoid getByText which can match inner spans). */
  getProductPrice(cardLocator) {
    const root = this._itemRootFor(cardLocator);
    return root.locator('[class*="item-price"]').first();
  }

  /** Product image: first img in same card. */
  getProductImage(cardLocator) {
    const root = this._itemRootFor(cardLocator);
    return root.locator('img').first();
  }

  /** Wishlist button in same card (Add to Wishlist). */
  getProductWishlist(cardLocator) {
    const root = this._itemRootFor(cardLocator);
    return root.getByRole('button', { name: /wishlist|heart|favourite|add to wishlist/i }).first();
  }

  /** Load more button. */
  get loadMoreButton() {
    return this.page.getByRole('button', { name: /load more/i }).first();
  }

  /** Show Filters button (filterModalOpenButton-filterButton). */
  get showFiltersButton() {
    return this.page.locator('button[class*="filterModalOpenButton"], button[class*="filterButton"]').filter({ hasText: /show filters|filter/i }).first()
      .or(this.page.getByRole('button', { name: /show filters/i }).first());
  }

  /** Filter modal container (filterModal-body). */
  get filterModal() {
    return this.page.locator('[class*="filterModal-body"], [class*="filterModal-root"]').first();
  }

  /** Filter modal heading "Filter". */
  get filterModalHeading() {
    return this.filterModal.locator('[class*="filterModal-headerTitle"], h2').filter({ hasText: /filter/i }).first()
      .or(this.filterModal.getByRole('heading', { name: /filter/i }).first());
  }

  /** Breadcrumb inside the filter modal. */
  get filterModalBreadcrumb() {
    return this.filterModal.locator('[class*="breadcrumbs-root"], [class*="breadcrumb"]').first();
  }

  /** Filter blocks (Availability, Category, Price) – li with aria-label. */
  get filterBlocks() {
    return this.filterModal.locator('li[aria-label*="Filter products by"]');
  }

  /** Filter block expand button by block name (e.g. "Category", "Price"). */
  getFilterBlockButton(blockName) {
    return this.filterModal.locator('li[aria-label*="Filter products by"]').filter({ has: this.page.getByText(blockName, { exact: true }) }).getByRole('button').first();
  }

  /** Filter option checkboxes (e.g. Category sub-options, Price ranges). */
  get filterCheckboxes() {
    return this.filterModal.locator('input[type="checkbox"][aria-label*="Apply filter"]');
  }

  /** Apply Filters button inside filter modal (if present). */
  get applyFiltersButton() {
    return this.filterModal.getByRole('button', { name: /apply filters|apply/i }).first();
  }

  /** Expand a filter block by name (e.g. "Category", "Price"). */
  async expandFilterBlock(name) {
    const btn = this.getFilterBlockButton(name);
    await btn.waitFor({ state: 'visible', timeout: 5000 }).catch(() => {});
    const expanded = await btn.getAttribute('aria-expanded');
    if (expanded !== 'true') {
      await btn.click();
      await this.page.waitForTimeout(400);
    }
  }

  /** Click a filter option by label (e.g. "Crockery", "R0-R1000"). */
  async clickFilterOption(label) {
    const re = new RegExp(label.replace(/\s+/g, '\\s+'), 'i');
    await this.filterModal.getByRole('checkbox', { name: re }).first().click();
    await this.page.waitForTimeout(200);
  }
}
