import { test } from '../../fixtures';
import { products } from '../../test-data/products';

test.describe('Cart', () => {
  test('adding one product shows 1 in the cart badge', async ({ loggedInInventory }) => {
    await loggedInInventory.addToCart(products.backpack.name);
    await loggedInInventory.expectCartCount(1);
  });

  test('adding several products updates the badge count', async ({ loggedInInventory }) => {
    await loggedInInventory.addToCart(products.backpack.name);
    await loggedInInventory.addToCart(products.bikeLight.name);
    await loggedInInventory.addToCart(products.boltTShirt.name);
    await loggedInInventory.expectCartCount(3);
  });

  test('removing a product from the list clears the badge', async ({ loggedInInventory }) => {
    await loggedInInventory.addToCart(products.backpack.name);
    await loggedInInventory.expectCartCount(1);
    await loggedInInventory.removeFromCart(products.backpack.name);
    await loggedInInventory.expectCartCount(0);
  });

  test('cart page lists exactly the products that were added', async ({ loggedInInventory, cartPage }) => {
    await loggedInInventory.addToCart(products.backpack.name);
    await loggedInInventory.addToCart(products.bikeLight.name);
    await loggedInInventory.openCart();
    await cartPage.expectItems([products.backpack.name, products.bikeLight.name]);
  });

  test('removing a product on the cart page leaves the others', async ({ loggedInInventory, cartPage }) => {
    await loggedInInventory.addToCart(products.backpack.name);
    await loggedInInventory.addToCart(products.bikeLight.name);
    await loggedInInventory.openCart();
    await cartPage.remove(products.backpack.name);
    await cartPage.expectItems([products.bikeLight.name]);
  });
});
