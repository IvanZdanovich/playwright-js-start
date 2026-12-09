import { expect } from '@playwright/test';
import { headerComp } from '../../selectors/selectors';
import { TIMEOUTS } from '../../constants/timeouts';

/**
 * Opens the sidebar and waits until it has finished sliding in (`aria-hidden="false"`).
 * A link clicked while the menu is still moving can miss, and an early click on the menu button can leave it closed,
 * so the button is clicked again until the menu reports itself open.
 */
export async function headerComp__openSidebar(page) {
  const sidebar = page.locator(headerComp.sidebar.container);
  await expect(async () => {
    if ((await sidebar.getAttribute('aria-hidden')) !== 'false') await page.locator(headerComp.sidebar.open).click();
    await expect(sidebar).toHaveAttribute('aria-hidden', 'false', { timeout: TIMEOUTS.uiAssertion / 3 });
  }).toPass({ timeout: TIMEOUTS.uiCommand * 2 });
}

export async function headerComp__resetAppState(page) {
  await headerComp__openSidebar(page);
  await page.locator(headerComp.sidebar.resetAppState).click();
  await page.locator(headerComp.sidebar.close).click();
  await expect(page.locator(headerComp.sidebar.container)).toHaveAttribute('aria-hidden', 'true');
  await page.reload();
}

export async function headerComp__logOut(page) {
  await headerComp__openSidebar(page);
  await page.locator(headerComp.sidebar.logout).click();
}

export async function headerComp__verifyCartBadge(page, expectedCount) {
  if (expectedCount === 0) {
    await expect(page.locator(headerComp.cartBadge)).toHaveCount(0);
    return;
  }
  await expect(page.locator(headerComp.cartBadge)).toHaveText(String(expectedCount));
  await expect(page.locator(headerComp.cartBadge)).toBeVisible();
}
