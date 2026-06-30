import { test, expect } from '@playwright/test';

test.describe('Responsive Layout', () => {
  test('Mobile Layout: Hamburger menu should be visible', async ({ page }) => {
    // Set viewport to iPhone 12
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    // Check for hamburger menu
    const menuButton = page.locator('button:has(svg.lucide-menu)');
    await expect(menuButton).toBeVisible();

    // Open menu
    await menuButton.click();
    
    // Check for drawer content
    const sheetContent = page.locator('[role="dialog"]');
    await expect(sheetContent).toBeVisible();
    await expect(sheetContent.getByRole('link', { name: 'Home' })).toBeVisible();
    await expect(sheetContent.getByRole('link', { name: 'Products' })).toBeVisible();
  });

  test('Desktop Layout: Navigation links should be visible', async ({ page }) => {
    // Set viewport to Desktop
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/');

    // Check for nav links
    await expect(page.getByRole('navigation').getByRole('link', { name: 'Home' })).toBeVisible();
    await expect(page.getByRole('navigation').getByRole('link', { name: 'Products' })).toBeVisible();
    
    // Check for hamburger menu to be hidden
    const menuButton = page.locator('button:has(svg.lucide-menu)');
    await expect(menuButton).toBeHidden();
  });
});

test.describe('Navigation Flow', () => {
  test('Navigate to Products page', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: 'Explore Products' }).click(); // From Hero
    await expect(page).toHaveURL(/\/products/);
    await expect(page.getByRole('heading', { name: 'Our Collection' })).toBeVisible();
  });
});
