import { test, expect } from '../../fixtures';

// Baselines are rendered on Linux (same image as CI). Other OSes render fonts
// differently, so the check only runs where the baselines are valid.
// eslint-disable-next-line playwright/no-skipped-test -- conditional skip by platform, not a disabled test
test.skip(process.platform !== 'linux', 'Visual baselines are Linux-only; see README "Visual tests"');

test.describe('Visual', () => {
  test('login page matches the baseline', async ({ page, loginPage }) => {
    await loginPage.goto();
    await expect(loginPage.loginButton).toBeVisible();
    await expect(page).toHaveScreenshot('login-page.png');
  });
});
