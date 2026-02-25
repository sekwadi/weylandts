// @ts-check
import { BasePage } from './BasePage.js';

/**
 * Checkout page POM – shipping, payment, place order.
 */
export class CheckoutPage extends BasePage {
  constructor(page) {
    super(page);
  }

  async goto() {
    await this.page.goto('/checkout');
  }

  get shippingHeading() {
    return this.page.getByRole('heading', { name: /shipping|delivery|address/i }).first();
  }

  get emailInput() {
    return this.page.getByRole('textbox', { name: /email/i }).or(
      this.page.getByLabel(/email/i)
    ).first();
  }

  get proceedToCheckoutButton() {
    return this.page.getByRole('button', { name: /proceed to checkout|continue|next/i }).or(
      this.page.getByRole('link', { name: /proceed to checkout|continue/i })
    ).first();
  }

  get placeOrderButton() {
    return this.page.getByRole('button', { name: /place order|pay|complete order/i }).first();
  }

  get orderConfirmationHeading() {
    return this.page.getByRole('heading', { name: /thank you|order confirmation|order received/i }).first();
  }

  get orderNumberText() {
    return this.page.getByText(/#\d+|order number|order \d+/i).first();
  }
}
