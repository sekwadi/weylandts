// @ts-check
import { BasePage } from './BasePage.js';

/**
 * Auth pages POM – Sign-in (Log In) and Create Account (Sign Up) form elements.
 */
export class AuthPage extends BasePage {
  constructor(page) {
    super(page);
  }

  async gotoLogin() {
    await this.goto('/sign-in');
  }

  async gotoSignUp() {
    await this.goto('/create-account');
  }

  // --- Login form (/sign-in) ---
  get loginForm() {
    return this.page.getByRole('form').filter({
      has: this.page.getByRole('button', { name: /sign in|log in/i }),
    }).first().or(
      this.page.locator('form').filter({
        has: this.page.getByText(/sign in|log in|email|password/i),
      }).first()
    );
  }

  get loginEmailInput() {
    return this.page.getByPlaceholder(/e\.g\. jane|jane@mail/i).or(
      this.page.getByRole('textbox', { name: /e\.g\. jane|jane@mail/i })
    ).or(this.main.getByPlaceholder(/email/i)).or(this.main.getByLabel(/email/i)).first();
  }

  get loginPasswordInput() {
    return this.page.getByPlaceholder(/enter your password|password/i).or(
      this.page.getByLabel(/password/i)
    ).or(this.page.locator('input[type="password"]').first()).first();
  }

  get loginSubmitButton() {
    return this.page.getByRole('button', { name: /sign in|log in/i }).first();
  }

  /** Any heading or title indicating we're on the login page. */
  get loginPageHeading() {
    return this.page.getByRole('heading', { name: /sign in|log in|customer login/i }).first();
  }

  // --- Sign up form (/create-account) ---
  get signUpForm() {
    return this.page.getByRole('form').filter({
      has: this.page.getByRole('button', { name: /create account|sign up|register/i }),
    }).first().or(
      this.page.locator('form').filter({
        has: this.page.getByText(/create account|sign up|register/i),
      }).first()
    );
  }

  get signUpFirstNameInput() {
    return this.page.getByRole('textbox', { name: /first name|given name/i }).or(
      this.page.getByPlaceholder(/first name|given name/i)
    ).or(this.page.getByLabel(/first name|given name/i)).first();
  }

  get signUpLastNameInput() {
    return this.page.getByRole('textbox', { name: /last name|surname|family name/i }).or(
      this.page.getByPlaceholder(/last name|surname/i)
    ).or(this.page.getByLabel(/last name|surname|family name/i)).first();
  }

  get signUpEmailInput() {
    return this.page.getByPlaceholder(/e\.g\.|jane@mail|email/i).or(
      this.page.getByRole('textbox', { name: /email/i })
    ).or(this.page.getByLabel(/email/i)).first();
  }

  get signUpPasswordInput() {
    return this.page.getByPlaceholder(/enter your password|password|create.*password/i).or(
      this.page.getByLabel(/password/i)
    ).or(this.page.locator('input[type="password"]').first()).first();
  }

  get signUpSubmitButton() {
    return this.page.getByRole('button', { name: /create account|sign up|register/i }).first();
  }

  /** Any heading or title indicating we're on the create account page. */
  get signUpPageHeading() {
    return this.page.getByRole('heading', { name: /create account|sign up|register/i }).first();
  }
}
