import { describe, context, it, before, after, expect, req, l10n, pages, external, userRoles, getUserDataByRole } from '../../support';
import { inventoryPage, cartPage, headerComp, footerComp, checkoutPage } from '../../selectors/selectors';
import { cartPage__validateProductDetails, cartPage__verifyProductRemoved } from '../../commands/ui/cart-page.ui.commands';
import { footerComp__verifyCopyright } from '../../commands/ui/footer-comp.ui.commands';
import { headerComp__resetAppState, headerComp__verifyCartBadge } from '../../commands/ui/header-comp.ui.commands';
import { inventoryPage__collectAndAddProductsToCart } from '../../commands/ui/inventory-page.ui.commands';
import { loginPage__logIn } from '../../commands/ui/login-page.ui.commands';
import { cartPage__examples as examples } from '../../integration-examples/ui/cart-page.ui.examples';

describe('CartPage: Given STANDARD user on Cart page and no products are added to cart', () => {
  describe.configure({ mode: 'serial' });
  let page;
  let standardUser;
  let chosenProducts;
  let removedProductTitle;

  before(async ({ browser }) => {
    page = await browser.newPage();
    standardUser = getUserDataByRole(userRoles.STANDARD);
    await page.goto('/');
    await loginPage__logIn(page, standardUser);
    await headerComp__resetAppState(page);
  });
  after(async () => {
    await headerComp__resetAppState(page);
    await page.close();
  });

  context('CartPage.STANDARD: When user visits the page', () => {
    before(async () => {
      await page.goto(pages.cart);
    });
    it('CartPage.STANDARD: Then Cart page URL should be displayed', async () => {
      await expect(page).toHaveURL(pages.cart);
    });
    it('CartPage.STANDARD: Then Cart page title should be displayed', async () => {
      await expect(page.locator(cartPage.title)).toHaveText(l10n['cartPage.title']);
      await expect(page.locator(cartPage.title)).toBeVisible();
    });
    it('CartPage.STANDARD: Then no items should be displayed', async () => {
      await expect(page.locator(cartPage.items)).toHaveCount(0);
    });
    it('CartPage.STANDARD: Then Continue Shopping button is displayed', async () => {
      await expect(page.locator(cartPage.continueShopping)).toHaveText(l10n['cartPage.continueShopping']);
      await expect(page.locator(cartPage.continueShopping)).toBeVisible();
      await expect(page.locator(cartPage.continueShopping)).toBeEnabled();
    });
    it('CartPage.STANDARD: Then Checkout button is displayed', req({ bugs: ['BUG-CART-001'], note: 'Asserts the current behaviour: the button is enabled on an empty cart, though it should be disabled.' }), async () => {
      await expect(page.locator(cartPage.checkout)).toHaveText(l10n['cartPage.checkout']);
      await expect(page.locator(cartPage.checkout)).toBeVisible();
      await expect(page.locator(cartPage.checkout)).toBeEnabled();
    });
    it('CartPage.Footer.STANDARD: Then LinkedIn icon with link should be displayed', async () => {
      await expect(page.locator(footerComp.linkedin)).toHaveAttribute('href', external.linkedin);
      await expect(page.locator(footerComp.linkedin)).toHaveAttribute('target', '_blank');
      await expect(page.locator(footerComp.linkedin)).toBeVisible();
    });
    it('CartPage.Footer.STANDARD: Then Twitter icon with link should be displayed', async () => {
      await expect(page.locator(footerComp.x)).toHaveAttribute('href', external.x);
      await expect(page.locator(footerComp.x)).toHaveAttribute('target', '_blank');
      await expect(page.locator(footerComp.x)).toBeVisible();
    });
    it('CartPage.Footer.STANDARD: Then Facebook icon with link should be displayed', async () => {
      await expect(page.locator(footerComp.facebook)).toHaveAttribute('href', external.facebook);
      await expect(page.locator(footerComp.facebook)).toHaveAttribute('target', '_blank');
      await expect(page.locator(footerComp.facebook)).toBeVisible();
    });
    it('CartPage.Footer.STANDARD: Then the Copyright notice with actual year should be displayed', async () => {
      await footerComp__verifyCopyright(page);
    });
    it.skip('CartPage.Footer.STANDARD: Then Terms Of Service link should be displayed', req({ bugs: ['BUG-FOOTER-002'], note: 'Blocked: the footer names the Terms of Service in plain text, so there is no link to check.' }), async () => {});
    it.skip('CartPage.Footer.STANDARD: Then Privacy Policy link should be displayed', req({ bugs: ['BUG-FOOTER-003'], note: 'Blocked: the footer names the Privacy Policy in plain text, so there is no link to check.' }), async () => {});
    it('CartPage.STANDARD: Then Quantity table header should be displayed', async () => {
      await expect(page.locator(cartPage.quantityLabel)).toHaveText(l10n['cartPage.quantity']);
      await expect(page.locator(cartPage.quantityLabel)).toBeVisible();
    });
    it('CartPage.STANDARD: Then Description table header should be displayed', async () => {
      await expect(page.locator(cartPage.descriptionLabel)).toHaveText(l10n['cartPage.description']);
      await expect(page.locator(cartPage.descriptionLabel)).toBeVisible();
    });
  });

  context('CartPage.STANDARD: When user clicks Continue Shopping button', () => {
    before(async () => {
      await page.locator(cartPage.continueShopping).click();
    });
    it('CartPage.STANDARD: Then user should be redirected to the Inventory page URL', async () => {
      await expect(page).toHaveURL(pages.inventory);
    });
    it('CartPage.STANDARD: Then Inventory page title is displayed', async () => {
      await expect(page.locator(inventoryPage.title)).toHaveText(l10n['inventoryPage.title']);
      await expect(page.locator(inventoryPage.title)).toBeVisible();
    });
  });

  context('CartPage.STANDARD: When user adds random products and clicks Cart button', () => {
    before(async () => {
      chosenProducts = await inventoryPage__collectAndAddProductsToCart(page, examples.productIndices.added);
      await page.locator(headerComp.openCart).click();
    });
    it('CartPage.STANDARD: Then user should be redirected to the Cart page URL', async () => {
      await expect(page).toHaveURL(pages.cart);
    });
    it('CartPage.STANDARD: Then Cart page title is displayed', async () => {
      await expect(page.locator(cartPage.title)).toHaveText(l10n['cartPage.title']);
      await expect(page.locator(cartPage.title)).toBeVisible();
    });
    it('CartPage.STANDARD: Then number of items should correspond to the number of chosen products', async () => {
      await expect(page.locator(cartPage.items)).toHaveCount(examples.cartItemCounts.afterAdding);
    });
    it('CartPage.STANDARD: Then the Cart button with an appropriate number on the badge is displayed', async () => {
      await headerComp__verifyCartBadge(page, examples.cartItemCounts.afterAdding);
    });
    it('CartPage.STANDARD: Then Checkout button is displayed', async () => {
      await expect(page.locator(cartPage.checkout)).toHaveText(l10n['cartPage.checkout']);
      await expect(page.locator(cartPage.checkout)).toBeVisible();
      await expect(page.locator(cartPage.checkout)).toBeEnabled();
    });
    it('CartPage.STANDARD: Then Continue Shopping button is displayed', async () => {
      await expect(page.locator(cartPage.continueShopping)).toHaveText(l10n['cartPage.continueShopping']);
      await expect(page.locator(cartPage.continueShopping)).toBeVisible();
      await expect(page.locator(cartPage.continueShopping)).toBeEnabled();
    });
    it('CartPage.STANDARD: Then Quantity table header should be displayed', async () => {
      await expect(page.locator(cartPage.quantityLabel)).toHaveText(l10n['cartPage.quantity']);
      await expect(page.locator(cartPage.quantityLabel)).toBeVisible();
    });
    it('CartPage.STANDARD: Then Description table header should be displayed', async () => {
      await expect(page.locator(cartPage.descriptionLabel)).toHaveText(l10n['cartPage.description']);
      await expect(page.locator(cartPage.descriptionLabel)).toBeVisible();
    });
    it('CartPage.STANDARD: Then on each item delete button should be displayed', async () => {
      await expect(page.locator(cartPage.item.remove)).toHaveText(Array(examples.cartItemCounts.afterAdding).fill(l10n['cartPage.remove']));
      for (const removeButton of await page.locator(cartPage.item.remove).all()) {
        await expect(removeButton).toBeVisible();
        await expect(removeButton).toBeEnabled();
      }
    });
    it('CartPage.STANDARD: Then on each item should have appropriate title, description and price', async () => {
      await cartPage__validateProductDetails(page, chosenProducts);
    });
  });

  context('CartPage.STANDARD: When user clicks delete button on random item', () => {
    before(async () => {
      const removedItem = page.locator(cartPage.items).nth(examples.cartRowIndices.removed);
      removedProductTitle = await removedItem.locator(cartPage.item.title).innerText();
      await removedItem.locator(cartPage.item.remove).click();
    });
    it('CartPage.STANDARD: Then the number of products is decreased', async () => {
      await expect(page.locator(cartPage.items)).toHaveCount(examples.cartItemCounts.afterRemoving);
    });
    it('CartPage.STANDARD: Then the Cart button with an appropriate number on the badge is displayed', async () => {
      await headerComp__verifyCartBadge(page, examples.cartItemCounts.afterRemoving);
    });
    it('CartPage.STANDARD: Then the removed product is not displayed', async () => {
      await cartPage__verifyProductRemoved(page, removedProductTitle, examples.cartItemCounts.afterRemoving);
    });
  });

  context('CartPage.STANDARD: When user clicks Checkout button', () => {
    before(async () => {
      await page.locator(cartPage.checkout).click();
    });
    it('CartPage.STANDARD: Then user should be redirected to the Checkout page URL', async () => {
      await expect(page).toHaveURL(pages.checkout);
    });
    it('CartPage.STANDARD: Then Checkout page title is displayed', async () => {
      await expect(page.locator(checkoutPage.title)).toHaveText(l10n['checkoutPage.title']);
      await expect(page.locator(checkoutPage.title)).toBeVisible();
    });
  });
});
