// @ts-check
import { BasePage } from './BasePage.js';

/**
 * Homepage POM – Weylandts preprod (announcement, header, hero, spotlights, footer).
 */
export class HomePage extends BasePage {
  constructor(page) {
    super(page);
  }

  async goto() {
    await super.goto('/');
  }

  // --- Announcement bar ---
  get announcementBarLink() {
    return this.page.getByRole('link', { name: /view store closure details/i });
  }

  getAnnouncementBarLocator() {
    return this.page.getByRole('link', { name: /view store closure details/i }).locator('..');
  }

  async clickStoreClosureLink() {
    await this.announcementBarLink.click();
  }

  // --- Header left nav ---
  get shopOurCollectionsLink() {
    return this.page.getByRole('link', { name: /shop our collections/i }).first();
  }

  get aboutUsLink() {
    return this.page.getByRole('link', { name: /about us/i }).first();
  }

  get contactLink() {
    return this.page.getByRole('link', { name: /contact/i }).first();
  }

  // --- Logo ---
  get logoLink() {
    return this.page.getByRole('link', { name: /weylandts/i }).first();
  }

  async clickLogo() {
    await this.logoLink.click();
  }

  // --- Main categories ---
  getCategoryLink(name) {
    return this.page.getByRole('link', { name: new RegExp(`^${name}$`, 'i') }).first();
  }

  async clickCategory(name) {
    await this.getCategoryLink(name).click();
  }

  // --- Mega menu (hover) ---
  get megaMenuNav() {
    return this.page.getByRole('navigation').filter({ has: this.page.locator('[data-testid="hoverIntent"]') }).first();
  }

  getMegaMenuCategoryLink(name) {
    return this.megaMenuNav.getByRole('link', { name: new RegExp(`Category: \\s*${name.replace(/\s+/g, '\\s+')}`, 'i') })
      .or(this.megaMenuNav.getByRole('link', { name: new RegExp(`^${name.replace(/\s+/g, '\\s+')}$`, 'i') }))
      .first();
  }

  async hoverMegaMenuCategory(name) {
    const link = this.getMegaMenuCategoryLink(name);
    await link.scrollIntoViewIfNeeded();
    await link.hover();
    await this.page.waitForTimeout(600);
  }

  /** Visible submenu/dropdown panel that appears after hovering a main category (e.g. megaMenu-dropdown). */
  get megaMenuSubmenuPanel() {
    return this.page.locator('[class*="megaMenu"] [class*="dropdown"], [class*="megaMenu"] [class*="panel"], [class*="megaMenu"] [class*="submenu"], [class*="megaMenu"] [role="menu"]').first();
  }

  getMegaMenuSubcategoryLinks() {
    const mainCategoryNames = /^FURNITURE$|^HOMEWARE$|^OUTDOOR$|^COLLABORATIONS$|^Sale$/i;
    return this.megaMenuNav.getByRole('link').filter({
      has: this.page.locator('a[href*="/"]'),
    }).filter({
      hasNot: this.page.locator('a').filter({ hasText: mainCategoryNames }),
    });
  }

  /**
   * After hovering a category, get visible subcategory links (from nav or from dropdown panel).
   */
  async getVisibleSubcategoryLinksAfterHover() {
    const mainCategoryNames = ['FURNITURE', 'HOMEWARE', 'OUTDOOR', 'COLLABORATIONS', 'Sale'];
    const subcategories = [];

    const addVisibleLinks = async (linksLocator) => {
      const count = await linksLocator.count();
      for (let i = 0; i < count; i++) {
        const link = linksLocator.nth(i);
        const text = (await link.textContent())?.trim() ?? '';
        const isMain = mainCategoryNames.some((c) => text.toUpperCase() === c.toUpperCase());
        if (isMain) continue;
        const visible = await link.isVisible().catch(() => false);
        if (visible && text) {
          const href = await link.getAttribute('href').catch(() => '');
          subcategories.push({ text, href });
        }
      }
    };

    await addVisibleLinks(this.megaMenuNav.getByRole('link'));

    const panel = this.megaMenuSubmenuPanel;
    if (await panel.isVisible().catch(() => false)) {
      await addVisibleLinks(panel.getByRole('link'));
    }

    const seen = new Set();
    return subcategories.filter((s) => {
      const key = `${s.text}|${s.href}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  // --- Hero ---
  get heroHeading() {
    return this.page.getByRole('heading', { level: 1 }).first().or(this.main.getByRole('heading').first());
  }

  get heroTagline() {
    return this.main.getByText(/furniture|homeware|outdoor|collections/i).first();
  }

  // --- Collection spotlights (for visual masking) ---
  getCollectionSpotlightLocators() {
    return this.page.getByText(/edgar chair|bolder and bolder|outdoor collection/i);
  }

  get viewCollectionLinks() {
    return this.main.getByRole('link', { name: /view collection|shop now/i });
  }

  async clickViewCollection(index = 0) {
    await this.viewCollectionLinks.nth(index).click();
  }

  // --- Shop by Category ---
  get shopByCategoryHeading() {
    return this.page.getByRole('heading', { name: /shop by category/i });
  }

  get shopByCategoryTiles() {
    return this.main.getByRole('link').filter({ hasNot: this.page.getByRole('heading', { name: /shop by category/i }) });
  }

  /** Section wrapper that contains the "Shop by Category" heading and its tiles only (not Shop by Collection). */
  get shopByCategorySection() {
    return this.shopByCategoryHeading.locator('..').locator('..');
  }

  /** Column group containing category tiles (Seating, Bedroom, Kitchen, etc.) – scoped to Shop by Category section. */
  get shopByCategoryColumnGroup() {
    return this.shopByCategorySection.locator('[class*="columnGroup-root"]').first();
  }

  getShopByCategoryCategoryLinks() {
    const group = this.shopByCategoryColumnGroup;
    return group.locator('figure a[href], [class*="category-col"] a[href]');
  }

  /**
   * Scrolls the Shop by Category section into view (the block that contains the heading and category tiles only).
   */
  async scrollShopByCategoryIntoView() {
    await this.page.evaluate(() => {
      const h6s = Array.from(document.querySelectorAll('h6'));
      const shopH6 = h6s.find((h) => /shop by category/i.test((h.textContent || '').trim()));
      if (shopH6) {
        const headingDiv = shopH6.closest('div');
        const sectionWrapper = headingDiv?.parentElement;
        if (sectionWrapper) sectionWrapper.scrollIntoView({ behavior: 'instant', block: 'center' });
        else shopH6.scrollIntoView({ behavior: 'instant', block: 'center' });
      }
    });
    await this.page.waitForTimeout(300);
  }

  async clickShopByCategoryTile(name) {
    await this.main.getByRole('link', { name: new RegExp(name, 'i') }).first().click();
  }

  // --- Utility icons ---
  get searchButton() {
    return this.page.getByRole('button', { name: /search/i }).first();
  }

  /** Search trigger – hover then click (single element: exact aria-label to avoid matching other buttons). */
  get searchTrigger() {
    return this.page.getByRole('button', { name: 'Search', exact: true });
  }

  /** Klevu search modal / overlay container. */
  get klevuSearchModal() {
    return this.page.locator('.kuSearchPersonalizationsContainer, [data-container-id="ku_quick_main_content_container"]').first()
      .or(this.page.locator('div#klevuSearchingArea, div.klevuQuickSearchingArea, [data-container-id="ku_quick_main_container"]'))
      .or(this.page.locator('div[class*="klevuLanding"], [ku-container]'))
      .or(this.page.getByRole('dialog').filter({ has: this.page.getByText(/Popular Searches|RECOMMENDED PRODUCTS|Recent Searches|Search/i) }))
      .first();
  }

  /** Klevu content container – use for validation (Popular Searches, RECOMMENDED PRODUCTS). */
  get klevuSearchContent() {
    return this.page.locator('[data-container-id="ku_quick_main_content_container"], .kuSearchPersonalizationsContainer').first();
  }

  /** Klevu "Popular Searches" or "RECOMMENDED PRODUCTS" section visible. */
  get klevuPopularSearches() {
    return this.page.locator('.kuPopularSearchesBlock, .klevuSuggestionHeading').filter({ hasText: /Popular Searches/i }).first();
  }

  get klevuRecommendedProducts() {
    return this.page.locator('.klevuResultsBlock, .klevuSuggestionHeading').filter({ hasText: /RECOMMENDED PRODUCTS/i }).first();
  }

  get searchOverlayOrInput() {
    return this.klevuSearchModal.or(
      this.page.getByRole('searchbox').or(this.page.getByPlaceholder(/search/i)).locator('..').locator('..')
    ).first();
  }

  get accountTriggerWrapper() {
    return this.page.locator('[class*="accountTrigger-wrapper"]').first();
  }

  /** Account icon button – hover then click dropdown option (single element by aria-label). */
  get accountTrigger() {
    return this.page.getByRole('button', { name: 'Toggle My Account Menu', exact: true });
  }

  get accountLink() {
    return this.accountTrigger;
  }

  get accountDropdownLinks() {
    return this.page.locator('[class*="accountTrigger-dropdown"] a[href], [class*="accountTrigger-guestMenu"] a[href]').or(
      this.page.locator('[class*="accountMenuItems-root"] a[href], a[class*="accountTrigger-link"]')
    );
  }

  async hoverAccountMenu() {
    const trigger = this.accountTrigger;
    await trigger.scrollIntoViewIfNeeded();
    await trigger.hover();
    await this.page.waitForTimeout(500);
  }

  get accountDropdownPanel() {
    return this.page.locator('[class*="accountTrigger-dropdown"], [class*="accountTrigger-guestMenu"]').first();
  }

  async clickAccountMenuOption(option) {
    const isLogin = option.toLowerCase() === 'login' || option.toLowerCase().includes('log in');
    const dropdown = this.page.locator('[class*="accountTrigger-dropdown"], [class*="accountTrigger-guestMenu"], [class*="accountMenuItems-root"]').first();
    await dropdown.waitFor({ state: 'visible', timeout: 5000 }).catch(() => {});
    const signInLink = dropdown.locator('a[href="/sign-in"]').or(dropdown.getByRole('link', { name: /log\s*in/i }));
    const signUpLink = dropdown.locator('a[href="/create-account"]').or(dropdown.getByRole('link', { name: /sign\s*up/i }));
    const link = isLogin ? signInLink : signUpLink;
    await link.first().click({ timeout: 8000 });
  }

  /** Cart trigger – single button (hover then click to open minicart). */
  get cartTrigger() {
    return this.page.locator('button[class*="cartTrigger-trigger"]').first();
  }

  get cartLink() {
    return this.cartTrigger;
  }

  /** Minicart panel (aside.miniCart-root) – visible after hover + click on cart trigger. */
  get miniCartPanel() {
    return this.page.locator('aside[class*="miniCart-root"], [class*="miniCart-root"]').first();
  }

  get miniCartModal() {
    return this.miniCartPanel.or(this.page.locator('[class*="minicart"], [class*="mini-cart"]').first());
  }

  /** Minicart title "Cart". */
  get miniCartTitle() {
    return this.page.locator('[class*="miniCart-title"]').filter({ hasText: /^Cart$/i });
  }

  /** Empty minicart state (no items in your cart). */
  get miniCartEmptyState() {
    return this.page.locator('#empty_minicart_block').or(
      this.page.locator('[class*="miniCart-contents_emptyCart"], [class*="miniCart-emptyCart"], [class*="miniCart-emptyMessage"]').first()
    );
  }

  /** View Cart button inside minicart. */
  get miniCartViewCartButton() {
    return this.miniCartPanel.getByRole('button', { name: /view cart/i }).first()
      .or(this.page.locator('[class*="miniCart-editCartButton"]').first());
  }

  /** Checkout button inside minicart. */
  get miniCartCheckoutButton() {
    return this.miniCartPanel.getByRole('button', { name: /checkout/i }).first()
      .or(this.page.locator('[class*="miniCart-checkoutButton"]').first());
  }

  async hoverCart() {
    await this.cartTrigger.scrollIntoViewIfNeeded();
    await this.cartTrigger.hover();
    await this.page.waitForTimeout(500);
  }

  /** Hover then click cart trigger to open minicart. */
  async openCart() {
    const trigger = this.cartTrigger;
    await trigger.scrollIntoViewIfNeeded();
    await this.page.waitForTimeout(300);
    await trigger.hover();
    await this.page.waitForTimeout(700);
    await trigger.click({ force: true });
    await this.page.waitForTimeout(1200);
  }

  async clickCart() {
    await this.cartTrigger.click();
  }

  /** Header Checkout button (cartTrigger-checkoutButton; may be hidden on small viewports). */
  get headerCheckoutButton() {
    return this.page.locator('button[class*="cartTrigger-checkoutButton"]').first();
  }

  /**
   * Navigate to cart page via header Checkout button or minicart Checkout.
   * Use after adding products so cart page loads in the same session (avoids direct /cart goto).
   */
  async navigateToCartViaCheckout() {
    const headerBtn = this.headerCheckoutButton;
    if (await headerBtn.isVisible().catch(() => false)) {
      await headerBtn.click();
    } else {
      await this.hoverCart();
      await this.page.waitForTimeout(600);
      await this.cartTrigger.click({ force: true });
      await this.page.waitForTimeout(1200);
      const minicartCheckout = this.page.locator('button[class*="miniCart-checkoutButton"]').or(
        this.page.getByRole('button', { name: /^checkout$/i }).first()
      );
      await minicartCheckout.waitFor({ state: 'visible', timeout: 5000 });
      await minicartCheckout.click();
    }
    await this.page.waitForLoadState('domcontentloaded');
  }

  /** Hover then click search trigger to open Klevu search (hover required for menu/overlay). */
  async openSearch() {
    const trigger = this.searchTrigger;
    const useTrigger = await trigger.isVisible().catch(() => false);
    if (useTrigger) {
      await trigger.scrollIntoViewIfNeeded();
      await trigger.hover();
      await this.page.waitForTimeout(500);
      await trigger.click();
    } else {
      const btn = this.searchButton;
      await btn.scrollIntoViewIfNeeded();
      await btn.hover();
      await this.page.waitForTimeout(500);
      await btn.click();
    }
    await this.page.waitForTimeout(1000);
  }

  // --- Weylandtstudio ---
  get weylandtstudioSection() {
    return this.page.getByText(/weylandtstudio|interior design service/i).first().locator('..');
  }

  get weylandtstudioLearnMoreLink() {
    return this.page.getByRole('link', { name: /learn more/i }).first();
  }

  async clickWeylandtstudioLearnMore() {
    await this.weylandtstudioLearnMoreLink.click();
  }

  // --- Footer ---
  getFooterLocator() {
    return this.footer;
  }

  get newsletterEmailInput() {
    return this.page.getByRole('textbox', { name: /email/i }).or(
      this.page.getByPlaceholder(/email/i)
    ).first();
  }

  get newsletterSubmitButton() {
    return this.page.getByRole('button', { name: /submit/i });
  }

  getNewsletterInput() {
    return this.newsletterEmailInput;
  }

  async submitNewsletter(email) {
    await this.newsletterEmailInput.fill(email);
    await this.newsletterSubmitButton.click();
  }

  get footerCompanyLinks() {
    return this.page.getByRole('link', { name: /about us|careers|partner programme|stores|contact us/i });
  }

  get footerSocialLinks() {
    return this.page.getByRole('link', { name: /facebook|instagram|pinterest|youtube/i });
  }

  /** Footer copyright (e.g. "© Weylandts 2024 All rights reserved.") – use class to avoid matching address "Bella Rosa". */
  get copyrightText() {
    return this.page.locator('span[class*="footer-copyright"]');
  }
}
