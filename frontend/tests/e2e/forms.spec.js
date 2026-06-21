const { test, expect } = require('@playwright/test');

test.describe('Form Verification', () => {
  test('should submit New Stock entry form and update table', async ({ page }) => {
    await page.goto('/stock');
    await page.click('text=New Entry');
    
    // Fill form
    await page.fill('input[name="itemName"]', 'Test Tomatoes');
    await page.fill('input[name="qty"]', '50');
    await page.click('button[type="submit"]');

    // Verify toast and table update
    await expect(page.locator('.toast-success')).toBeVisible();
    await expect(page.locator('table')).toContainText('Test Tomatoes');
  });
});