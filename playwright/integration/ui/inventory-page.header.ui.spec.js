import { describe, context, it, before, after, expect } from '../../support/fixtures';
import { req } from '../../support/req';
import { loginPage, inventoryPage, cartPage, headerComp } from '../../selectors/selectors';
import { l10n } from '../../support/l10n';
import { pages, external } from '../../support/urls';
import { userRoles } from '../../constants/user-roles';
import { getUserDataByRole } from '../../support/users';
import { headerComp__logOut, headerComp__verifyCartBadge } from '../../commands/ui/header-comp.ui.commands';
import { inventoryPage__addProductToCart } from '../../commands/ui/inventory-page.ui.commands';
import { loginPage__logIn } from '../../commands/ui/login-page.ui.commands';
import { inventoryPageHeader__examples as examples } from '../../integration-examples/ui/inventory-page.header.ui.examples';

describe('InventoryPage: Given STANDARD user on Inventory page, Header component', () => {
  describe.configure({ mode: 'serial' });
  let page;
  let standardUser;

  before(async ({ browser }) => {
    page = await browser.newPage();
    standardUser = getUserDataByRole(userRoles.STANDARD);
    await page.goto('/');
    await loginPage__logIn(page, standardUser);
  });
  after(async () => {
    await page.close();
  });

  context('InventoryPage.Header.STANDARD: When user reviews the Header', () => {
    it('InventoryPage.Header.STANDARD: Then Title is displayed', async () => {
      await expect(page.locator(headerComp.title)).toHaveText(l10n['header.title']);
      await expect(page.locator(headerComp.title)).toBeVisible();
    });
    it('InventoryPage.Header.STANDARD: Then Cart button is displayed', async () => {
      await expect(page.locator(headerComp.openCart)).toBeVisible();
    });
    it('InventoryPage.Header.STANDARD: Then Sidebar button is displayed', async () => {
      await expect(page.locator(headerComp.sidebar.open)).toBeVisible();
    });
    it('InventoryPage.Header.STANDARD: Then Sidebar is not displayed', async () => {
      await expect(page.locator(headerComp.sidebar.container)).toBeHidden();
    });
    it('InventoryPage.Header.STANDARD: Then Cart badge is not displayed', async () => {
      await expect(page.locator(headerComp.cartBadge)).toHaveCount(0);
    });
  });

  context('InventoryPage.Header.STANDARD: When user opens the Sidebar', () => {
    before(async () => {
      await page.locator(headerComp.sidebar.open).click();
    });
    it('InventoryPage.Header.STANDARD: Then Sidebar is displayed', async () => {
      await expect(page.locator(headerComp.sidebar.container)).toBeVisible();
    });
    it('InventoryPage.Header.STANDARD: Then Close button is displayed', async () => {
      await expect(page.locator(headerComp.sidebar.close)).toBeVisible();
    });
    it('InventoryPage.Header.STANDARD: Then Inventory option is displayed', async () => {
      await expect(page.locator(headerComp.sidebar.openInventory)).toHaveText(l10n['header.sidebar.inventory']);
      await expect(page.locator(headerComp.sidebar.openInventory)).toBeVisible();
    });
    it('InventoryPage.Header.STANDARD: Then About option is displayed with external link', async () => {
      await expect(page.locator(headerComp.sidebar.openAbout)).toHaveText(l10n['header.sidebar.about']);
      await expect(page.locator(headerComp.sidebar.openAbout)).toHaveAttribute('href', external.about);
      await expect(page.locator(headerComp.sidebar.openAbout)).toBeVisible();
    });
    it('InventoryPage.Header.STANDARD: Then Reset App State option is displayed', async () => {
      await expect(page.locator(headerComp.sidebar.resetAppState)).toHaveText(l10n['header.sidebar.resetAppState']);
      await expect(page.locator(headerComp.sidebar.resetAppState)).toBeVisible();
    });
    it('InventoryPage.Header.STANDARD: Then Logout option is displayed', async () => {
      await expect(page.locator(headerComp.sidebar.logout)).toHaveText(l10n['header.sidebar.logout']);
      await expect(page.locator(headerComp.sidebar.logout)).toBeVisible();
    });
  });

  context('InventoryPage.Header.STANDARD: When user closes the Sidebar', () => {
    before(async () => {
      await page.locator(headerComp.sidebar.close).click();
    });
    it('InventoryPage.Header.STANDARD: Then user remains on the same page', async () => {
      await expect(page).toHaveURL(pages.inventory);
    });
    it('InventoryPage.Header.STANDARD: Then Sidebar button is displayed', async () => {
      await expect(page.locator(headerComp.sidebar.open)).toBeVisible();
    });
    it('InventoryPage.Header.STANDARD: Then Sidebar is not displayed', async () => {
      await expect(page.locator(headerComp.sidebar.container)).toBeHidden();
    });
  });

  context('InventoryPage.Header.STANDARD: When user adds products to cart', () => {
    before(async () => {
      await inventoryPage__addProductToCart(page, examples.addedProductIndex);
    });
    it('InventoryPage.Header.STANDARD: Then Cart badge displays count of added products', async () => {
      await headerComp__verifyCartBadge(page, examples.cartBadgeCounts.oneProduct);
    });
  });

  context('InventoryPage.Header.STANDARD: When user clicks Reset App State', () => {
    before(async () => {
      await page.locator(headerComp.sidebar.open).click();
      await page.locator(headerComp.sidebar.resetAppState).click();
      await page.locator(headerComp.sidebar.close).click();
    });
    it('InventoryPage.Header.STANDARD: Then Cart badge is not displayed', async () => {
      await expect(page.locator(headerComp.cartBadge)).toHaveCount(0);
    });
    it('InventoryPage.Header.STANDARD: Then Sidebar is not displayed', async () => {
      await expect(page.locator(headerComp.sidebar.container)).toBeHidden();
    });
    it('InventoryPage.Header.STANDARD: Then Remove buttons remain unchanged', req({ bugs: ['BUG-HEADER-001'] }), async () => {
      await expect(page.locator(inventoryPage.cards).nth(examples.addedProductIndex).locator(inventoryPage.card.remove)).toBeVisible();
    });
  });

  context('InventoryPage.Header.STANDARD: When user clicks on Cart button', () => {
    before(async () => {
      await page.locator(headerComp.openCart).click();
    });
    it('InventoryPage.Header.STANDARD: Then user is redirected to the Cart page URL', async () => {
      await expect(page).toHaveURL(pages.cart);
    });
    it('InventoryPage.Header.STANDARD: Then Cart page title is displayed', async () => {
      await expect(page.locator(cartPage.title)).toHaveText(l10n['cartPage.title']);
    });
    it('InventoryPage.Header.STANDARD: Then Cart button is displayed', async () => {
      await expect(page.locator(headerComp.openCart)).toBeVisible();
    });
    it('InventoryPage.Header.STANDARD: Then Sidebar button is displayed', async () => {
      await expect(page.locator(headerComp.sidebar.open)).toBeVisible();
    });
    it('InventoryPage.Header.STANDARD: Then Sidebar is not displayed', async () => {
      await expect(page.locator(headerComp.sidebar.container)).toBeHidden();
    });
  });

  context('InventoryPage.Header.STANDARD: When user clicks on Inventory option', () => {
    before(async () => {
      await page.locator(headerComp.sidebar.open).click();
      await page.locator(headerComp.sidebar.openInventory).click();
    });
    it('InventoryPage.Header.STANDARD: Then user is redirected to the Inventory page URL', async () => {
      await expect(page).toHaveURL(pages.inventory);
    });
    it('InventoryPage.Header.STANDARD: Then Inventory page title is displayed', async () => {
      await expect(page.locator(inventoryPage.title)).toHaveText(l10n['inventoryPage.title']);
    });
    it('InventoryPage.Header.STANDARD: Then Cart button is displayed', async () => {
      await expect(page.locator(headerComp.openCart)).toBeVisible();
    });
    it('InventoryPage.Header.STANDARD: Then Sidebar button is displayed', async () => {
      await expect(page.locator(headerComp.sidebar.open)).toBeVisible();
    });
    it('InventoryPage.Header.STANDARD: Then Sidebar is not displayed', async () => {
      await expect(page.locator(headerComp.sidebar.container)).toBeHidden();
    });
  });

  context('InventoryPage.Header.STANDARD: When user logs out', () => {
    before(async () => {
      await headerComp__logOut(page);
    });
    it('InventoryPage.Header.STANDARD: Then user is redirected to the Login page URL', async () => {
      await expect(page).toHaveURL(pages.login);
    });
    it('InventoryPage.Header.STANDARD: Then Login page title is displayed', async () => {
      await expect(page.locator(loginPage.title)).toHaveText(l10n['loginPage.title']);
    });
  });
});
