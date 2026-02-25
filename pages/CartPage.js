// @ts-check
import { BasePage } from './BasePage.js';

/**
 * Cart page POM. Weylandts cart path: /cart (or /checkout/cart depending on store).
 * Uses cartPage-heading, cartPage-items_container, productListing-root, priceSummary-root.
 */
export class CartPage extends BasePage {
  constructor(page) {
    super(page);
  }

  async goto() {
    await super.goto('/cart');
  }

  /** Cart page title: "My Cart" (h1.cartPage-heading) */
  get pageHeading() {
    return this.page.locator('[class*="cartPage-heading_container"] h1[class*="cartPage-heading"]')
      .or(this.page.getByRole('heading', { name: /my cart|cart|shopping cart/i }).first());
  }

  /** Cart items container (cartPage-items_container) */
  get itemsContainer() {
    return this.page.locator('[class*="cartPage-items_container"]');
  }

  /** Product list (ul.productListing-root) */
  get productListingRoot() {
    return this.page.locator('ul[class*="productListing-root"]');
  }

  /** Individual cart line items (li.product-root or li inside product listing) */
  get productItems() {
    return this.page.locator('li[class*="product-root"]').or(this.productListingRoot.locator('li'));
  }

  /** Order summary section (priceSummary-root) */
  get orderSummary() {
    return this.page.locator('[class*="priceSummary-root"]');
  }

  /** Order summary title "Order Summary" (span with text; wrapper also has priceSummary-title) */
  get orderSummaryTitle() {
    return this.orderSummary.locator('span[class*="priceSummary-title"]').filter({ hasText: /order summary/i }).first();
  }

  /** Order summary line items: Subtotal, Estimated Tax, Delivery/Collection Fee */
  get orderSummaryLineItems() {
    return this.orderSummary.locator('[class*="priceSummary-lineItems"]');
  }

  /** Discount code section */
  get discountCodeSection() {
    return this.page.locator('[class*="couponCode-entryForm"], [class*="couponCode-fieldRoot"]').first();
  }

  /** Total in order summary */
  get orderSummaryTotal() {
    return this.orderSummary.locator('[class*="priceSummary-totalWrapper"]');
  }

  /** Secure Checkout button (priceSummary-buttonRoot) */
  get checkoutButton() {
    return this.page.locator('button[class*="priceSummary-buttonRoot"]').or(
      this.page.getByRole('button', { name: /secure checkout|proceed to checkout|checkout/i }).first()
    );
  }

  /** Line items: table rows or container with cart items (legacy) */
  get lineItems() {
    return this.productItems.or(
      this.page.getByRole('table').locator('tbody tr')
    ).or(
      this.page.locator('[data-testid="cart-items"] > *, [data-cart-item], .cart-item')
    );
  }

  getLineItemCount() {
    return this.lineItems.count();
  }

  get quantityInputs() {
    return this.page.locator('input[name="quantity"], input[aria-label="Item Quantity"]').or(
      this.page.getByRole('spinbutton', { name: /quantity/i })
    ).or(this.page.getByLabel(/quantity/i));
  }

  /** Get a single cart line item (li.product-root) by 0-based index */
  getProductItem(index) {
    return this.productItems.nth(index);
  }

  /** Increase quantity button (plus) – quantity-button_increment, aria-label="Increase Quantity" */
  getIncreaseQtyButton(itemIndex) {
    return this.getProductItem(itemIndex).locator(
      'button[aria-label="Increase Quantity"], [class*="quantity-button_increment"]'
    ).first();
  }

  /** Decrease quantity button (minus) – quantity-button_decrease, aria-label="Decrease Quantity" */
  getDecreaseQtyButton(itemIndex) {
    return this.getProductItem(itemIndex).locator(
      'button[aria-label="Decrease Quantity"][class*="quantity-button_decrease"], [class*="quantity-button_decrease"]'
    ).first();
  }

  /** Remove/delete item button (bin) – quantity-button_remove */
  getRemoveItemButton(itemIndex) {
    return this.getProductItem(itemIndex).locator(
      '[class*="quantity-button_remove"]'
    ).or(this.getProductItem(itemIndex).getByRole('button', { name: /remove|delete/i })).first();
  }

  /** Quantity input for a line item by index */
  getQuantityInput(itemIndex) {
    return this.getProductItem(itemIndex).locator(
      'input[name="quantity"], input[aria-label="Item Quantity"]'
    ).first();
  }

  async increaseQuantity(itemIndex) {
    await this.getIncreaseQtyButton(itemIndex).click();
  }

  async decreaseQuantity(itemIndex) {
    await this.getDecreaseQtyButton(itemIndex).click();
  }

  /** Confirmation panel "Remove" button (after clicking bin: "Do you want to remove this item?") */
  get removeConfirmationButton() {
    return this.page.locator('[class*="product-deleteConfirmation"] button').filter({ hasText: /^Remove$/i })
      .or(this.page.getByRole('button', { name: /^remove$/i }).first());
  }

  async removeItemByIndex(itemIndex) {
    await this.getRemoveItemButton(itemIndex).click();
    await this.page.waitForTimeout(800);
    const confirm = this.removeConfirmationButton;
    if (await confirm.isVisible().catch(() => false)) {
      await confirm.click();
    }
    await this.page.waitForLoadState('domcontentloaded').catch(() => {});
    await this.page.waitForTimeout(2000);
  }

  async updateQuantity(rowIndex, qty) {
    const input = this.quantityInputs.nth(rowIndex);
    await input.fill(String(qty));
    await input.press('Tab');
  }

  get removeButtons() {
    return this.page.locator('[class*="quantity-button_remove"]').or(
      this.page.getByRole('button', { name: /remove|delete/i })
    );
  }

  async removeItem(rowIndex) {
    await this.removeButtons.nth(rowIndex).click();
  }

  get subtotalText() {
    return this.page.getByText(/subtotal|total/i).first();
  }

  getSubtotalText() {
    return this.subtotalText.textContent();
  }

  get proceedToCheckoutButton() {
    return this.page.getByRole('button', { name: /proceed to checkout|checkout|secure checkout/i }).or(
      this.page.getByRole('link', { name: /proceed to checkout|checkout|secure checkout/i })
    ).first();
  }

  async clickProceedToCheckout() {
    await this.proceedToCheckoutButton.click();
  }

  get emptyStateMessage() {
    return this.page.getByText(/your cart is empty|no items|you have no items/i);
  }
}
