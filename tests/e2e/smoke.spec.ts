import { test, expect } from '@playwright/test';

test('saucedemo login page loads', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Login' })).toBeVisible();
});
