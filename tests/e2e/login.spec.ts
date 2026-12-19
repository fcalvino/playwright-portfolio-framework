import { test, expect } from '../../fixtures';
import { users, PASSWORD } from '../../test-data/users';

test.describe('Login', () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.goto();
  });

  test('standard user logs in and lands on the product list', async ({ loginPage, inventoryPage }) => {
    await loginPage.login(users.standard.username, users.standard.password);
    await inventoryPage.expectLoaded();
  });

  test('locked out user sees a lock error and stays on login', async ({ page, loginPage }) => {
    await loginPage.login(users.lockedOut.username, users.lockedOut.password);
    await loginPage.expectError('Sorry, this user has been locked out.');
    await expect(page).toHaveURL('/');
  });

  test('wrong password is rejected', async ({ loginPage }) => {
    await loginPage.login(users.standard.username, 'not_the_password');
    await loginPage.expectError('Username and password do not match any user in this service');
  });

  test('unknown user is rejected', async ({ loginPage }) => {
    await loginPage.login('ghost_user', PASSWORD);
    await loginPage.expectError('Username and password do not match any user in this service');
  });

  test('empty username shows a required-field error', async ({ loginPage }) => {
    await loginPage.login('', PASSWORD);
    await loginPage.expectError('Username is required');
  });

  test('empty password shows a required-field error', async ({ loginPage }) => {
    await loginPage.login(users.standard.username, '');
    await loginPage.expectError('Password is required');
  });

  test('visiting the inventory without a session redirects to login', async ({ page, loginPage, inventoryPage }) => {
    await inventoryPage.goto();
    await expect(page).toHaveURL('/');
    await loginPage.expectError("You can only access '/inventory.html' when you are logged in.");
  });

  test('logout returns to the login page', async ({ page, loginPage, inventoryPage }) => {
    await loginPage.login(users.standard.username, users.standard.password);
    await inventoryPage.expectLoaded();
    await inventoryPage.logout();
    await expect(page).toHaveURL('/');
    await expect(loginPage.loginButton).toBeVisible();
  });
});
