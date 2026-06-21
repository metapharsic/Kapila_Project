const { test, expect } = require('@playwright/test');

test.describe('Sidebar Navigation', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    // Assume login happens here or via setup
  });

  test('should navigate to all core modules without crashing', async ({ page }) => {
    // 1. Dashboard
    await page.click('nav >> text=Dashboard');
    await expect(page.locator('h1')).toHaveText(/Dashboard/i);

    // 2. Stock
    await page.click('nav >> text=Stock');
    await expect(page.locator('h1')).toHaveText(/Stock/i);

    // 3. Indents
    await page.click('nav >> text=Indents');
    await expect(page.locator('h1')).toHaveText(/Indent/i);
  });
});