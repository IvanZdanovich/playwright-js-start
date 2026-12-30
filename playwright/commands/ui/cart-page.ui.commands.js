import { expect } from '@playwright/test';
import { cartPage } from '../../selectors/selectors';

/** Asserts the title, description and price of every chosen product, on the Cart page and on the Checkout Overview page. */
export async function cartPage__validateProductDetails(page, chosenProducts) {
  for (const product of chosenProducts) {
    const item = page.locator(cartPage.items).filter({ has: page.locator(cartPage.item.title, { hasText: product.title }) });
    await expect(item.locator(cartPage.item.title)).toHaveText(product.title);
    await expect(item.locator(cartPage.item.title)).toBeVisible();
    await expect(item.locator(cartPage.item.description)).toHaveText(product.description);
    await expect(item.locator(cartPage.item.description)).toBeVisible();
    await expect(item.locator(cartPage.item.price)).toHaveText(`$${product.price}`);
    await expect(item.locator(cartPage.item.price)).toBeVisible();
  }
}

/** Asserts that the cart lists exactly the chosen products, by title and in any order. */
export async function cartPage__validateChosenProductTitles(page, chosenProducts) {
  await expect(page.locator(cartPage.item.title)).toHaveCount(chosenProducts.length);
  for (const { title } of chosenProducts) {
    await expect(page.locator(cartPage.item.title).and(page.getByText(title, { exact: true }))).toBeVisible();
  }
}

/** Asserts the removed product is gone; with `remainingCount` 0 the cart must be empty. */
export async function cartPage__verifyProductRemoved(page, removedTitle, remainingCount) {
  if (remainingCount === 0) {
    await expect(page.locator(cartPage.items)).toHaveCount(0);
    return;
  }
  await expect(page.locator(cartPage.items)).toHaveCount(remainingCount);
  expect(await page.locator(cartPage.item.title).allInnerTexts()).not.toContain(removedTitle);
}
