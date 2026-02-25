// @ts-check

/**
 * Base page object: shared navigation and common locators.
 * All POMs extend this and use config baseURL for goto(path).
 */
export class BasePage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    this.page = page;
  }

  /**
   * Whether the current browser is WebKit (Safari). Used for WebKit-specific retry of navigation.
   * @returns {boolean}
   */
  _isWebKit() {
    try {
      const browser = this.page.context().browser();
      return browser ? browser.browserType().name() === 'webkit' : false;
    } catch {
      return false;
    }
  }

  /**
   * Navigate to path (relative to baseURL).
   * For WebKit, navigation is retried up to 3 times with domcontentloaded and a per-attempt timeout
   * so retries fit within the test timeout.
   * @param {string} path - e.g. '/' or '/amalfiarmchairbrique-i00006854'
   */
  async goto(path = '/') {
    const isWebKit = this._isWebKit();
    const maxAttempts = isWebKit ? 3 : 1;
    const waitUntil = isWebKit ? 'domcontentloaded' : 'load';
    /** Per-attempt navigation timeout for WebKit so 3 attempts fit within 60s test timeout. */
    const navigationTimeout = isWebKit ? 25_000 : undefined;
    let lastError;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        await this.page.goto(path, { waitUntil, timeout: navigationTimeout });
        return;
      } catch (e) {
        lastError = e;
        if (attempt === maxAttempts) throw lastError;
        await new Promise((r) => setTimeout(r, 1500));
      }
    }
    throw lastError;
  }

  /**
   * Wait for load state.
   * @param {'load' | 'domcontentloaded' | 'networkidle'} [state='load']
   */
  async waitForLoad(state = 'load') {
    await this.page.waitForLoadState(state);
  }

  /** Main content region (for scoping). */
  get main() {
    return this.page.getByRole('main');
  }

  /** Header / banner (for shared header locators). */
  get header() {
    return this.page.getByRole('banner').or(this.page.locator('header')).first();
  }

  /** Footer (for shared footer locators). */
  get footer() {
    return this.page.getByRole('contentinfo').or(this.page.locator('footer')).first();
  }
}
