import { describe, context, it, before, after, expect, req, l10n, pages, userRoles, getUserDataByRole } from '../../support';
import { inventoryPage, cartPage, headerComp, checkoutPage, checkoutOverviewPage, checkoutCompletePage } from '../../selectors/selectors';
import { cartPage__validateProductDetails } from '../../commands/ui/cart-page.ui.commands';
import { checkoutOverviewPage__validatePriceSummary } from '../../commands/ui/checkout-overview-page.ui.commands';
import { checkoutPage__fillDeliveryInfo } from '../../commands/ui/checkout-page.ui.commands';
import { headerComp__resetAppState, headerComp__verifyCartBadge } from '../../commands/ui/header-comp.ui.commands';
import { inventoryPage__collectAndAddProductsToCart } from '../../commands/ui/inventory-page.ui.commands';
import { loginPage__logIn } from '../../commands/ui/login-page.ui.commands';
import { completePurchase__examples as examples } from '../../e2e-examples/ui/purchasing.complete-purchase.ui.examples';
import { PRICE_DECIMAL_PLACES } from '../../constants/ui/price.ui.constraints';
import { PRODUCT_COUNT } from '../../constants/ui/inventory-page.ui.constraints';

describe('CompletePurchase: Given No preconditions', () => {
  describe.configure({ mode: 'serial' });
  let page;
  let standardUser;
  let chosenProducts;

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

  context('CompletePurchase.STANDARD: When user adds multiple products to the shopping cart', () => {
    before(async () => {
      chosenProducts = await inventoryPage__collectAndAddProductsToCart(page, examples.productIndices.added);
      await page.locator(headerComp.openCart).click();
    });
    it('CompletePurchase.STANDARD: Then all selected products should appear in the cart with correct titles, descriptions and prices', async () => {
      await cartPage__validateProductDetails(page, chosenProducts);
    });
    it('CompletePurchase.STANDARD: Then Cart badge should display the number of added products', async () => {
      await headerComp__verifyCartBadge(page, examples.cartBadgeCounts.allAdded);
    });
  });

  context('CompletePurchase.STANDARD: When user proceeds to checkout and completes the delivery information form', () => {
    before(async () => {
      await page.locator(cartPage.checkout).click();
      await checkoutPage__fillDeliveryInfo(page, examples.deliveryInfo);
      await page.locator(checkoutPage.continue).click();
    });
    it('CompletePurchase.STANDARD: Then user should see an order summary page with product details', async () => {
      await expect(page.locator(checkoutOverviewPage.title)).toHaveText(l10n['checkoutOverviewPage.title']);
      await expect(page.locator(checkoutOverviewPage.title)).toBeVisible();
      await cartPage__validateProductDetails(page, chosenProducts);
    });
    it('CompletePurchase.STANDARD: Then user should see total price calculation', req({ bugs: ['BUG-PURCHASE-001'], note: 'Amounts are compared in cents: the page can show a raw floating-point item total.' }), async () => {
      await checkoutOverviewPage__validatePriceSummary(page, chosenProducts, PRICE_DECIMAL_PLACES);
    });
  });

  context('CompletePurchase.STANDARD: When user reviews order summary and confirms purchase by clicking Finish button', () => {
    before(async () => {
      await page.locator(checkoutOverviewPage.finish).click();
    });
    it('CompletePurchase.STANDARD: Then user should see a thank you notification title', async () => {
      await expect(page.locator(checkoutCompletePage.confirmation.title)).toHaveText(l10n['checkoutCompletePage.messageTitle']);
      await expect(page.locator(checkoutCompletePage.confirmation.title)).toBeVisible();
    });
    it('CompletePurchase.STANDARD: Then user should see an order confirmation message', async () => {
      await expect(page.locator(checkoutCompletePage.confirmation.message)).toHaveText(l10n['checkoutCompletePage.message']);
      await expect(page.locator(checkoutCompletePage.confirmation.message)).toBeVisible();
    });
  });

  context('CompletePurchase.STANDARD: When user clicks the Back Home button on the order confirmation page', () => {
    before(async () => {
      await page.locator(checkoutCompletePage.backHome).click();
    });
    it('CompletePurchase.STANDARD: Then user should be redirected to the Inventory page URL', async () => {
      await expect(page).toHaveURL(pages.inventory);
    });
    it('CompletePurchase.STANDARD: Then Inventory page title with product catalog is displayed', async () => {
      await expect(page.locator(inventoryPage.title)).toHaveText(l10n['inventoryPage.title']);
      await expect(page.locator(inventoryPage.title)).toBeVisible();
      await expect(page.locator(inventoryPage.cards)).toHaveCount(PRODUCT_COUNT);
    });
    it('CompletePurchase.STANDARD: Then shopping cart is reset and Cart badge is not displayed', async () => {
      await expect(page.locator(headerComp.cartBadge)).toHaveCount(0);
    });
  });
});
