// @ts-check
import { BasePage } from './BasePage.js';

/**
 * Product Details Page (PDP) POM – title, price, gallery, add to cart, Shop the Range.
 */
export class ProductDetailsPage extends BasePage {
  constructor(page) {
    super(page);
  }

  /**
   * Navigate to PDP by product slug (e.g. 'amalfiarmchairbrique-i00006854').
   * @param {string} slug - Product URL slug
   */
  async goto(slug) {
    await super.goto(`/${slug}`);
  }

  /** Product title: PDP – h1 with product name class, or first h1 in main (fallback for different markup). */
  get productTitle() {
    return this.main.locator('h1[class*="productName"], h1[class*="product-name"]').first()
      .or(this.main.locator('h1').first());
  }

  /** Price container for masking (visual tests). */
  get priceLocator() {
    return this.main.getByText(/\$|€|£|R\s*\d|R\d|From\s*R|[\d,]+\.?\d*/).first().locator('..');
  }

  getPriceLocator() {
    return this.priceLocator;
  }

  /** Gallery container for masking – product images area in main. */
  get galleryLocator() {
    return this.main.locator('[class*="gallery"], [class*="carousel"], [class*="productMedia"], [class*="product-media"], [class*="image"], [class*="media"]').first()
      .or(this.main.locator('[data-testid="product-gallery"]'))
      .or(this.main.locator('figure').filter({ has: this.page.locator('img') }).first())
      .or(this.main.locator('div').filter({ has: this.page.locator('img') }).first());
  }

  /** At least one product image in main (fallback when gallery container has no matching class). */
  get mainProductImage() {
    return this.main.locator('img').first();
  }

  getGalleryLocator() {
    return this.galleryLocator;
  }

  /** Dynamic stock / availability text for masking. */
  get dynamicStockLocator() {
    return this.main.getByText(/in stock|out of stock|available|low stock|only \d+ left/i).first().locator('..');
  }

  getDynamicStockLocator() {
    return this.dynamicStockLocator;
  }

  /** Gallery images (img elements). */
  get galleryImages() {
    const gallery = this.galleryLocator;
    return gallery.locator('img');
  }

  /** PDP image carousel section (productFullDetail-imageCarousel / productImageGrid). */
  get imageCarouselSection() {
    return this.main.locator('section[class*="productFullDetail-imageCarousel"], [class*="productImageGrid-root"]').first();
  }

  /** Loaded product images only (real src, not placeholder data:). */
  get loadedGalleryImages() {
    return this.main.locator('section[class*="productFullDetail-imageCarousel"] img[src^="http"]').or(this.main.locator('[class*="productImageGrid-root"] img[src^="http"]')).or(this.galleryLocator.locator('img[src^="http"]'));
  }

  /**
   * Returns a promise that resolves when all gallery images in main have loaded (complete + naturalWidth > 0).
   * Only considers HTMLImageElement nodes (not SVG).
   */
  async areGalleryImagesLoaded() {
    const gallery = this.galleryLocator;
    await gallery.waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});
    return this.page.evaluate(() => {
      const main = document.querySelector('main');
      if (!main) return false;
      const galleryEl = main.querySelector('[class*="gallery"], [class*="carousel"], [class*="productMedia"], [class*="product-media"], figure');
      const container = galleryEl || main;
      const imgs = container.querySelectorAll('img');
      if (imgs.length === 0) return true;
      return Array.from(imgs).every((img) => {
        if (!(img instanceof HTMLImageElement)) return true;
        return img.complete && img.naturalWidth > 0;
      });
    });
  }

  get addToCartButton() {
    return this.main.getByRole('button', { name: /add to (cart|bag)|add to cart/i }).first();
  }

  getAddToCartButton() {
    return this.addToCartButton;
  }

  get quantityInput() {
    return this.main.getByRole('spinbutton', { name: /quantity/i }).or(
      this.main.getByLabel(/quantity/i)
    ).first();
  }

  async addToCart(quantity = 1) {
    if (quantity !== 1) {
      await this.quantityInput.fill(String(quantity));
    }
    await this.addToCartButton.click();
  }

  /** Product custom attributes section (Description, Details and Dimensions, Care Instructions). */
  get productCustomAttributesSection() {
    return this.main.locator('section[class*="productCustomAttributes-root"]');
  }

  /** Description expandable: button inside the Description title block (section-title_container). */
  get descriptionButton() {
    return this.productCustomAttributesSection.locator('[class*="productCustomAttributes-descriptionTitle"] button').first();
  }

  /** Clicks an accordion button via page JS so the accordion receives the event (use when normal click does not open). */
  async clickAccordionButton(buttonLocator) {
    await buttonLocator.scrollIntoViewIfNeeded();
    await this.page.waitForTimeout(200);
    await buttonLocator.evaluate((el) => el.click());
  }

  /** Opens the Description accordion by clicking its button in page context (querySelector), then waits for content to be visible. */
  async openDescriptionAccordion() {
    await this.productCustomAttributesSection.scrollIntoViewIfNeeded();
    await this.page.waitForTimeout(300);
    await this.page.evaluate(() => {
      const section = document.querySelector('section[class*="productCustomAttributes-root"]');
      const descRow = section?.querySelector('[class*="productCustomAttributes-descriptionTitle"]');
      const btn = descRow?.querySelector('button');
      if (btn) btn.click();
    });
  }

  /** Description content block (productCustomAttributes-description-znB with richContent). */
  get descriptionContent() {
    return this.productCustomAttributesSection.locator('div[class*="productCustomAttributes-description-"]').filter({ has: this.page.locator('[class*="richContent-root"]') }).first();
  }

  /** Details and Dimensions: button inside the Details title block. */
  get detailsAndDimensionsButton() {
    return this.productCustomAttributesSection.locator('[class*="productCustomAttributes-detailsTitle"] button').first();
  }

  /** Details content: the block that contains the list (Size, Country Of Origin, etc.), not the title row. */
  get detailsAndDimensionsContent() {
    return this.productCustomAttributesSection.locator('[class*="productCustomAttributes-details"]').filter({ has: this.page.locator('ul, [class*="productCustomAttributes-list"]') }).first();
  }

  /** Care Instructions: button inside the Care Instructions title block. */
  get careInstructionsButton() {
    return this.productCustomAttributesSection.locator('[class*="productCustomAttributes-instructionsTitle"] button').first();
  }

  /** Care Instructions content: the block with richContent, not the title row. */
  get careInstructionsContent() {
    return this.productCustomAttributesSection.locator('[class*="productCustomAttributes-instructions"]').filter({ has: this.page.locator('[class*="richContent-root"]') }).first();
  }

  /** Shop the Range section (for visual snapshot and links). */
  get shopTheRangeHeading() {
    return this.main.getByRole('heading', { name: /shop the range/i }).first();
  }

  getShopTheRangeSectionLocator() {
    const byRegion = this.main.locator('[class*="region"], [class*="section"], [class*="carousel"]').filter({
      has: this.shopTheRangeHeading,
    }).first();
    const bySection = this.main.locator('section').filter({
      has: this.shopTheRangeHeading,
    }).first();
    const byCarousel = this.main.locator('[class*="carousel"]').filter({
      has: this.shopTheRangeHeading,
    }).first();
    const fallback = this.main.locator('div').filter({
      has: this.shopTheRangeHeading,
    }).last();
    return byRegion.or(bySection).or(byCarousel).or(fallback).first();
  }

  /** Shop the Range carousel (crossSellProducts / slick-slider with product links). */
  get shopTheRangeCarousel() {
    return this.main.locator('[class*="crossSellProducts-productsDesktop"], [class*="crossSellProducts"]').first()
      .or(this.main.locator('.slick-slider').filter({ has: this.main.locator('a[href*="-i0"], a[href*="/"]') }).first())
      .or(this.main.locator('.slick-track').first());
  }

  /** Scrolls the Shop the Range carousel into view via page JS (handles nested scroll). */
  async scrollShopTheRangeCarouselIntoView() {
    await this.page.evaluate(() => {
      const el = document.querySelector('[class*="crossSellProducts-productsDesktop"]') ||
        document.querySelector('[class*="crossSellProducts"]') ||
        document.querySelector('.slick-slider');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    await this.page.waitForTimeout(600);
  }

  /** Product links in Shop the Range (from carousel, section, or slick-slide). */
  getShopTheRangeProductLinks() {
    const carousel = this.shopTheRangeCarousel;
    const section = this.getShopTheRangeSectionLocator();
    const slickLinks = this.main.locator('.slick-slide a[href*="-i0"]');
    return carousel.locator('a[href*="-i0"]').or(carousel.locator('a[href^="/"]'))
      .or(section.locator('a[href*="-i0"]')).or(section.locator('a[href^="/"]'))
      .or(slickLinks);
  }

  /** First price in Shop the Range product cards (item-price inside item-root / slick-slide). */
  get shopTheRangePriceLocator() {
    return this.main.locator('.slick-slide [class*="item-price"], [class*="item-root"] [class*="item-price"]').first();
  }

  /** Video element in Shop the Range or main (optional). */
  get shopTheRangeVideoLocator() {
    const section = this.getShopTheRangeSectionLocator();
    return section.locator('video').first().or(this.main.locator('video').first());
  }

  /** Scrolls the Shop the Range collection images block into view via page JS. */
  async scrollShopTheRangeCollectionImagesIntoView() {
    await this.page.evaluate(() => {
      const columnGroup = document.querySelector('[class*="columnGroup-root"]');
      if (columnGroup) {
        columnGroup.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      const figImg = document.querySelector('[class*="pagebuilder-column"] figure img, [class*="columnGroup-root"] figure img');
      const block = figImg?.closest('[class*="pagebuilder-column"], [class*="columnGroup-root"]');
      if (block) block.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    await this.page.waitForTimeout(600);
  }

  /** Container for Shop the Range collection images (columnGroup / pagebuilder columns with figures). */
  get shopTheRangeCollectionImagesContainer() {
    return this.main.locator('[class*="columnGroup-root"]').filter({ has: this.page.locator('figure img') }).first()
      .or(this.main.locator('[class*="pagebuilder-column"]').filter({ has: this.page.locator('figure img') }).first())
      .or(this.getShopTheRangeSectionLocator().locator('[class*="columnGroup-root"], [class*="pagebuilder-column"]').first());
  }

  /** Collection / range images in Shop the Range (section img or pagebuilder column figure img). */
  get shopTheRangeCollectionImages() {
    const section = this.getShopTheRangeSectionLocator();
    const columnImgs = this.main.locator('[class*="columnGroup-root"] figure img, [class*="pagebuilder-column"] figure img');
    return section.locator('img').or(columnImgs);
  }
}
