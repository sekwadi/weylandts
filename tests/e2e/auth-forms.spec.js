// @ts-check
import { test, expect } from '@playwright/test';
import { AuthPage } from '../../pages/AuthPage.js';

test.describe('Auth forms – visibility', () => {
  test('Login form appears on sign-in page', async ({ page }) => {
    const auth = new AuthPage(page);
    await test.step('Navigate to sign-in page', async () => {
      await auth.gotoLogin();
      await page.waitForLoadState('domcontentloaded');
    });
    await test.step('Email input is visible', async () => {
      await expect(auth.loginEmailInput).toBeVisible({ timeout: 10000 });
    });
    await test.step('Password input is visible', async () => {
      await expect(auth.loginPasswordInput).toBeVisible({ timeout: 5000 });
    });
    await test.step('Sign in / Log in button is visible', async () => {
      await expect(auth.loginSubmitButton).toBeVisible({ timeout: 5000 });
    });
  });

  test('Sign up form appears on create-account page', async ({ page }) => {
    const auth = new AuthPage(page);
    await test.step('Navigate to create-account page', async () => {
      await auth.gotoSignUp();
      await page.waitForLoadState('domcontentloaded');
    });
    await test.step('Email input is visible', async () => {
      await expect(auth.signUpEmailInput).toBeVisible({ timeout: 10000 });
    });
    await test.step('Password input is visible', async () => {
      await expect(auth.signUpPasswordInput).toBeVisible({ timeout: 5000 });
    });
    await test.step('Create account / Sign up button is visible', async () => {
      await expect(auth.signUpSubmitButton).toBeVisible({ timeout: 5000 });
    });
  });
});
