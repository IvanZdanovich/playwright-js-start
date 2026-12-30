import { describe, context, it, before, after, expect, req, l10n, pages, external, userRoles, getUserDataByRole } from '../../support';
import { inventoryPage, cartPage, headerComp, footerComp, productPage } from '../../selectors/selectors';
import { cartPage__validateChosenProductTitles } from '../../commands/ui/cart-page.ui.commands';
import { footerComp__verifyCopyright } from '../../commands/ui/footer-comp.ui.commands';
import { headerComp__resetAppState, headerComp__verifyCartBadge } from '../../commands/ui/header-comp.ui.commands';
import { inventoryPage__selectSortOption, inventoryPage__verifySortingDropdown, inventoryPage__addProductToCart, inventoryPage__removeProductFromCart, inventoryPage__verifyProductImages } from '../../commands/ui/inventory-page.ui.commands';
import { loginPage__logIn } from '../../commands/ui/login-page.ui.commands';
import { inventoryPage__examples as examples } from '../../integration-examples/ui/inventory-page.ui.examples';
import { PRICE_FORMAT } from '../../constants/ui/price.ui.constraints';
import { DEFAULT_SORT, PRODUCT_COUNT, SORT_OPTIONS } from '../../constants/ui/inventory-page.ui.constraints';

describe('InventoryPage: Given STANDARD user on Inventory page, no products are added to cart', () => {
  describe.configure({ mode: 'serial' });
  let page;
  let standardUser;
  const chosenProducts = [];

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

  context('InventoryPage.STANDARD: When user visits the page', () => {
    it('InventoryPage.STANDARD: Then page URL should be displayed', async () => {
      await expect(page).toHaveURL(pages.inventory);
    });
    it('InventoryPage.STANDARD: Then page title should be displayed', async () => {
      await expect(page.locator(inventoryPage.title)).toHaveText(l10n['inventoryPage.title']);
      await expect(page.locator(inventoryPage.title)).toBeVisible();
    });
    it('InventoryPage.STANDARD: Then sorting dropdown shows the default option', async () => {
      await inventoryPage__verifySortingDropdown(page, DEFAULT_SORT);
    });
    it('InventoryPage.Footer.STANDARD: Then LinkedIn icon with link should be displayed', async () => {
      await expect(page.locator(footerComp.linkedin)).toHaveAttribute('href', external.linkedin);
      await expect(page.locator(footerComp.linkedin)).toHaveAttribute('target', '_blank');
      await expect(page.locator(footerComp.linkedin)).toBeVisible();
    });
    it('InventoryPage.Footer.STANDARD: Then Twitter icon with link should be displayed', async () => {
      await expect(page.locator(footerComp.x)).toHaveAttribute('href', external.x);
      await expect(page.locator(footerComp.x)).toHaveAttribute('target', '_blank');
      await expect(page.locator(footerComp.x)).toBeVisible();
    });
    it('InventoryPage.Footer.STANDARD: Then Facebook icon with link should be displayed', async () => {
      await expect(page.locator(footerComp.facebook)).toHaveAttribute('href', external.facebook);
      await expect(page.locator(footerComp.facebook)).toHaveAttribute('target', '_blank');
      await expect(page.locator(footerComp.facebook)).toBeVisible();
    });
    it('InventoryPage.Footer.STANDARD: Then the Copyright notice with actual year should be displayed', async () => {
      await footerComp__verifyCopyright(page);
    });
    it.skip('InventoryPage.Footer.STANDARD: Then Terms Of Service link should be displayed', req({ bugs: ['BUG-FOOTER-002'], note: 'Blocked: the footer names the Terms of Service in plain text, so there is no link to check.' }), async () => {});
    it.skip('InventoryPage.Footer.STANDARD: Then Privacy Policy link should be displayed', req({ bugs: ['BUG-FOOTER-003'], note: 'Blocked: the footer names the Privacy Policy in plain text, so there is no link to check.' }), async () => {});
    it('InventoryPage.STANDARD: Then default number of product cards should be displayed', async () => {
      await expect(page.locator(inventoryPage.cards)).toHaveCount(PRODUCT_COUNT);
    });
    it('InventoryPage.Card.STANDARD: Then each product card Title should be displayed', req({ bugs: ['BUG-INVENTORY-001'] }), async () => {
      await expect(page.locator(inventoryPage.card.title)).toHaveCount(PRODUCT_COUNT);
      for (const title of await page.locator(inventoryPage.card.title).all()) {
        await expect(title).not.toBeEmpty();
        await expect(title).toBeVisible();
      }
    });
    it('InventoryPage.Card.STANDARD: Then each product card Description should be displayed', req({ bugs: ['BUG-INVENTORY-002'] }), async () => {
      await expect(page.locator(inventoryPage.card.description)).toHaveCount(PRODUCT_COUNT);
      for (const description of await page.locator(inventoryPage.card.description).all()) {
        await expect(description).not.toBeEmpty();
        await expect(description).toBeVisible();
      }
    });
    it('InventoryPage.Card.STANDARD: Then each product card icon should be displayed', async () => {
      await expect(page.locator(inventoryPage.card.image)).toHaveCount(PRODUCT_COUNT);
      await inventoryPage__verifyProductImages(page);
    });
    it('InventoryPage.Card.STANDARD: Then each product card Price should be displayed in currency format', async () => {
      await expect(page.locator(inventoryPage.card.price)).toHaveCount(PRODUCT_COUNT);
      for (const price of await page.locator(inventoryPage.card.price).all()) {
        await expect(price).toBeVisible();
        await expect(price).toHaveText(PRICE_FORMAT);
      }
    });
    it('InventoryPage.Card.STANDARD: Then each product card add to cart button should be displayed', async () => {
      await expect(page.locator(inventoryPage.card.add)).toHaveText(Array(PRODUCT_COUNT).fill(l10n['inventoryPage.addToCart']));
      for (const add of await page.locator(inventoryPage.card.add).all()) {
        await expect(add).toBeVisible();
      }
    });
    it('InventoryPage.Card.STANDARD: Then all products should be sorted by default parameter', async () => {
      const titles = await page.locator(inventoryPage.card.title).allInnerTexts();
      await expect(page.locator(inventoryPage.card.title)).toHaveText([...titles].sort());
    });
  });

  context('InventoryPage.STANDARD: When user clicks on sorting dropdown', () => {
    before(async () => {
      await page.locator(inventoryPage.sorting.container).click();
    });
    it('InventoryPage.STANDARD: Then sorting dropdown is displayed', async () => {
      await expect(page.locator(inventoryPage.sorting.dropdown)).toBeVisible();
    });
    it('InventoryPage.STANDARD: Then name ascending sorting option is marked as chosen', async () => {
      await inventoryPage__verifySortingDropdown(page, SORT_OPTIONS.nameAscending);
      await expect(page.locator(inventoryPage.sorting.options.nameAscending)).toHaveText(l10n['inventoryPage.sort.options.nameAscending']);
    });
    it('InventoryPage.STANDARD: Then name descending sorting option text matches the localization value', async () => {
      await expect(page.locator(inventoryPage.sorting.options.nameDescending)).toHaveText(l10n['inventoryPage.sort.options.nameDescending']);
    });
    it('InventoryPage.STANDARD: Then price ascending sorting option text matches the localization value', async () => {
      await expect(page.locator(inventoryPage.sorting.options.priceAscending)).toHaveText(l10n['inventoryPage.sort.options.priceAscending']);
    });
    it('InventoryPage.STANDARD: Then price descending sorting option text matches the localization value', async () => {
      await expect(page.locator(inventoryPage.sorting.options.priceDescending)).toHaveText(l10n['inventoryPage.sort.options.priceDescending']);
    });
  });

  context('InventoryPage.STANDARD: When user clicks on name descending sorting option', () => {
    before(async () => {
      await inventoryPage__selectSortOption(page, SORT_OPTIONS.nameDescending);
    });
    it('InventoryPage.STANDARD: Then sorting dropdown shows name descending as selected option', async () => {
      await inventoryPage__verifySortingDropdown(page, SORT_OPTIONS.nameDescending);
    });
    it('InventoryPage.STANDARD: Then products are sorted by name descending', async () => {
      const titles = await page.locator(inventoryPage.card.title).allInnerTexts();
      await expect(page.locator(inventoryPage.card.title)).toHaveText([...titles].sort().reverse());
    });
  });

  context('InventoryPage.STANDARD: When user clicks on price ascending sorting option', () => {
    before(async () => {
      await inventoryPage__selectSortOption(page, SORT_OPTIONS.priceAscending);
    });
    it('InventoryPage.STANDARD: Then sorting dropdown shows price ascending as selected option', async () => {
      await inventoryPage__verifySortingDropdown(page, SORT_OPTIONS.priceAscending);
    });
    it('InventoryPage.STANDARD: Then products are sorted by price ascending', async () => {
      const prices = (await page.locator(inventoryPage.card.price).allInnerTexts()).map((text) => parseFloat(text.replace('$', '')));
      expect(prices).toEqual([...prices].sort((a, b) => a - b));
    });
  });

  context('InventoryPage.STANDARD: When user clicks on price descending sorting option', () => {
    before(async () => {
      await inventoryPage__selectSortOption(page, SORT_OPTIONS.priceDescending);
    });
    it('InventoryPage.STANDARD: Then sorting dropdown shows price descending as selected option', async () => {
      await inventoryPage__verifySortingDropdown(page, SORT_OPTIONS.priceDescending);
    });
    it('InventoryPage.STANDARD: Then products are sorted by price descending', async () => {
      const prices = (await page.locator(inventoryPage.card.price).allInnerTexts()).map((text) => parseFloat(text.replace('$', '')));
      expect(prices).toEqual([...prices].sort((a, b) => a - b).reverse());
    });
  });

  context('InventoryPage.STANDARD: When user clicks on Name ascending sorting option', () => {
    before(async () => {
      await inventoryPage__selectSortOption(page, SORT_OPTIONS.nameAscending);
    });
    it('InventoryPage.STANDARD: Then sorting dropdown shows name ascending as selected option', async () => {
      await inventoryPage__verifySortingDropdown(page, SORT_OPTIONS.nameAscending);
    });
    it('InventoryPage.STANDARD: Then products are sorted by name ascending', async () => {
      const titles = await page.locator(inventoryPage.card.title).allInnerTexts();
      await expect(page.locator(inventoryPage.card.title)).toHaveText([...titles].sort());
    });
  });

  context('InventoryPage.STANDARD: When user clicks on add to cart button for first random product', () => {
    before(async () => {
      await inventoryPage__addProductToCart(page, examples.productIndices.firstAdded);
      chosenProducts.push({ title: await page.locator(inventoryPage.cards).nth(examples.productIndices.firstAdded).locator(inventoryPage.card.title).innerText() });
    });
    it('InventoryPage.Header.STANDARD: Then the Cart button with an appropriate number on the badge is displayed', async () => {
      await headerComp__verifyCartBadge(page, examples.cartBadgeCounts.oneProduct);
    });
    it('InventoryPage.Card.STANDARD: Then the add to cart button is changed to remove button', async () => {
      await expect(page.locator(inventoryPage.cards).nth(examples.productIndices.firstAdded).locator(inventoryPage.card.remove)).toHaveText(l10n['inventoryPage.remove']);
      await expect(page.locator(inventoryPage.cards).nth(examples.productIndices.firstAdded).locator(inventoryPage.card.remove)).toBeVisible();
    });
  });

  context('InventoryPage.STANDARD: When user clicks on add to cart button for second random product', () => {
    before(async () => {
      await inventoryPage__addProductToCart(page, examples.productIndices.secondAdded);
      chosenProducts.push({ title: await page.locator(inventoryPage.cards).nth(examples.productIndices.secondAdded).locator(inventoryPage.card.title).innerText() });
    });
    it('InventoryPage.Header.STANDARD: Then the Cart button with an appropriate number on the badge is displayed', async () => {
      await headerComp__verifyCartBadge(page, examples.cartBadgeCounts.twoProducts);
    });
    it('InventoryPage.Card.STANDARD: Then the add to cart button is changed to remove button', async () => {
      await expect(page.locator(inventoryPage.cards).nth(examples.productIndices.secondAdded).locator(inventoryPage.card.remove)).toHaveText(l10n['inventoryPage.remove']);
      await expect(page.locator(inventoryPage.cards).nth(examples.productIndices.secondAdded).locator(inventoryPage.card.remove)).toBeVisible();
    });
  });

  context('InventoryPage.STANDARD: When user clicks on Cart button', () => {
    before(async () => {
      await page.locator(headerComp.openCart).click();
    });
    it('InventoryPage.STANDARD: Then user should be redirected to the Cart page URL', async () => {
      await expect(page).toHaveURL(pages.cart);
    });
    it('InventoryPage.STANDARD: Then Cart page title is displayed', async () => {
      await expect(page.locator(cartPage.title)).toHaveText(l10n['cartPage.title']);
      await expect(page.locator(cartPage.title)).toBeVisible();
    });
    it('InventoryPage.Card.STANDARD: Then appropriate products are presented in the table', req({ bugs: ['BUG-INVENTORY-001'] }), async () => {
      await cartPage__validateChosenProductTitles(page, chosenProducts);
    });
    it('InventoryPage.Card.STANDARD: Then the total number of products is correct', async () => {
      await expect(page.locator(cartPage.items)).toHaveCount(examples.cartBadgeCounts.twoProducts);
    });
  });

  context('InventoryPage.STANDARD: When user navigates back from Cart page using back command', () => {
    before(async () => {
      await page.goBack();
    });
    it('InventoryPage.STANDARD: Then user should be redirected to the Inventory page URL', async () => {
      await expect(page).toHaveURL(pages.inventory);
    });
    it('InventoryPage.STANDARD: Then Inventory page title is displayed', async () => {
      await expect(page.locator(inventoryPage.title)).toHaveText(l10n['inventoryPage.title']);
      await expect(page.locator(inventoryPage.title)).toBeVisible();
    });
    it('InventoryPage.Header.STANDARD: Then the Cart button with an appropriate number on the badge is displayed', async () => {
      await headerComp__verifyCartBadge(page, examples.cartBadgeCounts.twoProducts);
    });
    it('InventoryPage.Card.STANDARD: Then the remove button is displayed for the products added to the cart', async () => {
      await expect(page.locator(inventoryPage.cards).nth(examples.productIndices.firstAdded).locator(inventoryPage.card.remove)).toHaveText(l10n['inventoryPage.remove']);
      await expect(page.locator(inventoryPage.cards).nth(examples.productIndices.firstAdded).locator(inventoryPage.card.remove)).toBeVisible();
      await expect(page.locator(inventoryPage.cards).nth(examples.productIndices.secondAdded).locator(inventoryPage.card.remove)).toHaveText(l10n['inventoryPage.remove']);
      await expect(page.locator(inventoryPage.cards).nth(examples.productIndices.secondAdded).locator(inventoryPage.card.remove)).toBeVisible();
    });
  });

  context('InventoryPage.STANDARD: When user clicks on remove button for first random product', () => {
    before(async () => {
      await inventoryPage__removeProductFromCart(page, examples.productIndices.firstAdded);
    });
    it('InventoryPage.Header.STANDARD: Then the Cart button with an appropriate number on the badge is displayed', async () => {
      await headerComp__verifyCartBadge(page, examples.cartBadgeCounts.oneProduct);
    });
    it('InventoryPage.Card.STANDARD: Then the remove button is changed to add button', async () => {
      await expect(page.locator(inventoryPage.cards).nth(examples.productIndices.firstAdded).locator(inventoryPage.card.add)).toHaveText(l10n['inventoryPage.addToCart']);
      await expect(page.locator(inventoryPage.cards).nth(examples.productIndices.firstAdded).locator(inventoryPage.card.add)).toBeVisible();
    });
  });

  context('InventoryPage.STANDARD: When user clicks on add to cart button for first random product again', () => {
    before(async () => {
      await inventoryPage__addProductToCart(page, examples.productIndices.firstAdded);
    });
    it('InventoryPage.Header.STANDARD: Then the Cart button with an appropriate number on the badge is displayed', async () => {
      await headerComp__verifyCartBadge(page, examples.cartBadgeCounts.twoProducts);
    });
    it('InventoryPage.Card.STANDARD: Then the add to cart button is changed to remove button', async () => {
      await expect(page.locator(inventoryPage.cards).nth(examples.productIndices.firstAdded).locator(inventoryPage.card.remove)).toHaveText(l10n['inventoryPage.remove']);
      await expect(page.locator(inventoryPage.cards).nth(examples.productIndices.firstAdded).locator(inventoryPage.card.remove)).toBeVisible();
    });
  });

  context('InventoryPage.STANDARD: When user clicks on Title of product card that was not added to cart', () => {
    let productForReview;

    before(async () => {
      const title = await page.locator(inventoryPage.card.title).nth(examples.productIndices.notAdded).innerText();
      productForReview = { title };
      await page.locator(inventoryPage.cards).nth(examples.productIndices.notAdded).locator(inventoryPage.card.title).click();
    });
    it('InventoryPage.STANDARD: Then user should be redirected to the Product page URL', async () => {
      await expect(page).toHaveURL((url) => url.href.includes(pages.item));
    });
    it('InventoryPage.STANDARD: Then Product title should be displayed', req({ bugs: ['BUG-INVENTORY-001'] }), async () => {
      await expect(page.locator(productPage.title)).toHaveText(productForReview.title);
      await expect(page.locator(productPage.title)).toBeVisible();
    });
  });

  context('InventoryPage.STANDARD: When user navigates back from Product page using back command', () => {
    before(async () => {
      await page.goBack();
    });
    it('InventoryPage.STANDARD: Then user should be redirected to the Inventory page URL', async () => {
      await expect(page).toHaveURL(pages.inventory);
    });
    it('InventoryPage.STANDARD: Then Inventory page title is displayed', async () => {
      await expect(page.locator(inventoryPage.title)).toHaveText(l10n['inventoryPage.title']);
      await expect(page.locator(inventoryPage.title)).toBeVisible();
    });
    it('InventoryPage.Header.STANDARD: Then the Cart button with an appropriate number on the badge is displayed', async () => {
      await headerComp__verifyCartBadge(page, examples.cartBadgeCounts.twoProducts);
    });
    it('InventoryPage.Card.STANDARD: Then the remove button is displayed for the products added to the cart', async () => {
      await expect(page.locator(inventoryPage.cards).nth(examples.productIndices.firstAdded).locator(inventoryPage.card.remove)).toHaveText(l10n['inventoryPage.remove']);
      await expect(page.locator(inventoryPage.cards).nth(examples.productIndices.firstAdded).locator(inventoryPage.card.remove)).toBeVisible();
      await expect(page.locator(inventoryPage.cards).nth(examples.productIndices.secondAdded).locator(inventoryPage.card.remove)).toHaveText(l10n['inventoryPage.remove']);
      await expect(page.locator(inventoryPage.cards).nth(examples.productIndices.secondAdded).locator(inventoryPage.card.remove)).toBeVisible();
    });
  });

  context('InventoryPage.STANDARD: When user clicks remove on all the added cards', () => {
    before(async () => {
      await inventoryPage__removeProductFromCart(page, examples.productIndices.firstAdded);
      await inventoryPage__removeProductFromCart(page, examples.productIndices.secondAdded);
    });
    it('InventoryPage.Header.STANDARD: Then the Cart badge is not displayed', async () => {
      await headerComp__verifyCartBadge(page, examples.cartBadgeCounts.empty);
    });
    it('InventoryPage.Card.STANDARD: Then all the product cards have add to cart buttons', async () => {
      await expect(page.locator(inventoryPage.card.add)).toHaveCount(PRODUCT_COUNT);
    });
  });
});
