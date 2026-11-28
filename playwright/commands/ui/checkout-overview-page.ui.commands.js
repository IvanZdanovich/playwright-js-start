import { expect } from '@playwright/test';
import { checkoutOverviewPage } from '../../selectors/selectors';
import { l10n } from '../../support/l10n';

/**
 * Asserts, to the cent, that the item total equals the sum of the chosen prices and that total = item total + tax.
 *
 * Amounts are compared in integer cents, never as strings, because the page can show a raw floating-point sum such as
 * "Item total: $59.980000000000004" (BUG-PURCHASE-001). The check runs for every product combination: the value
 * must be right even while its formatting is wrong, and the spec links the formatting bug through req().
 */
export async function checkoutOverviewPage__validatePriceSummary(page, chosenProducts, decimalPlaces) {
  const toCents = (amount) => Math.round(amount * 10 ** decimalPlaces);
  const centsShownIn = async (selector, label) => toCents(parseFloat((await page.locator(selector).innerText()).replace(`${label}: $`, '')));

  await expect(page.locator(checkoutOverviewPage.itemsTotal)).toContainText(`${l10n['checkoutOverviewPage.itemTotal']}: $`);
  const itemTotalCents = chosenProducts.reduce((sum, product) => sum + toCents(product.price), 0);
  expect(await centsShownIn(checkoutOverviewPage.itemsTotal, l10n['checkoutOverviewPage.itemTotal']), 'item total in cents').toBe(itemTotalCents);

  const taxCents = await centsShownIn(checkoutOverviewPage.tax, l10n['checkoutOverviewPage.tax']);
  expect(await centsShownIn(checkoutOverviewPage.priceTotal, l10n['checkoutOverviewPage.total']), 'total in cents').toBe(itemTotalCents + taxCents);
}
