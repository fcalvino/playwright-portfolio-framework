import { test, expect } from '../../fixtures';
import type { CheckoutInfo } from '../../pages/CheckoutPage';
import { checkoutInfo } from '../../test-data/users';
import { products } from '../../test-data/products';

test.describe('Checkout', () => {
  test.beforeEach(async ({ loggedInInventory, cartPage }) => {
    await loggedInInventory.addToCart(products.backpack.name);
    await loggedInInventory.addToCart(products.bikeLight.name);
    await loggedInInventory.openCart();
    await cartPage.checkout();
  });

  test('completes an order end to end', async ({ page, checkoutPage }) => {
    await checkoutPage.fillInfo(checkoutInfo);
    await checkoutPage.continue();
    await checkoutPage.expectOverview();
    await checkoutPage.finish();
    await expect(page).toHaveURL(/\/checkout-complete\.html$/);
    await expect(checkoutPage.confirmation).toBeVisible();
  });

  test('overview shows item total plus tax equal to the total', async ({ checkoutPage }) => {
    await checkoutPage.fillInfo(checkoutInfo);
    await checkoutPage.continue();
    await checkoutPage.expectOverview();

    const subtotal = await checkoutPage.amount(checkoutPage.subtotal);
    const tax = await checkoutPage.amount(checkoutPage.tax);
    const total = await checkoutPage.amount(checkoutPage.total);

    expect(subtotal).toBeCloseTo(products.backpack.price + products.bikeLight.price, 2);
    expect(total).toBeCloseTo(subtotal + tax, 2);
  });

  const missingFields: { name: string; omit: keyof CheckoutInfo; message: string }[] = [
    { name: 'first name', omit: 'firstName', message: 'Error: First Name is required' },
    { name: 'last name', omit: 'lastName', message: 'Error: Last Name is required' },
    { name: 'postal code', omit: 'postalCode', message: 'Error: Postal Code is required' },
  ];

  for (const { name, omit, message } of missingFields) {
    test(`missing ${name} blocks the checkout`, async ({ page, checkoutPage }) => {
      await checkoutPage.fillInfo({ ...checkoutInfo, [omit]: '' });
      await checkoutPage.continue();
      await checkoutPage.expectError(message);
      await expect(page).toHaveURL(/\/checkout-step-one\.html$/);
    });
  }

  test('cancel on the info step returns to the cart', async ({ page, checkoutPage, cartPage }) => {
    await checkoutPage.cancelButton.click();
    await expect(page).toHaveURL(/\/cart\.html$/);
    await expect(cartPage.items).toHaveCount(2);
  });
});
