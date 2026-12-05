import { describe, context, it, before, after, expect } from '../../support/fixtures';
import { req } from '../../support/req';
import { loginPage, inventoryPage } from '../../selectors/selectors';
import { l10n } from '../../support/l10n';
import { colours } from '../../support/colours';
import { pages } from '../../support/urls';
import { userRoles } from '../../constants/user-roles';
import { getUserDataByRole } from '../../support/users';
import { headerComp__logOut } from '../../commands/ui/header-comp.ui.commands';
import { loginPage__logIn } from '../../commands/ui/login-page.ui.commands';
import { loginPage__examples as examples } from '../../integration-examples/ui/login-page.ui.examples';

describe('LoginPage: Given authenticate page opened', () => {
  describe.configure({ mode: 'serial' });
  let page;
  let standardUser, lockedUser;

  before(async ({ browser }) => {
    page = await browser.newPage();
    standardUser = getUserDataByRole(userRoles.STANDARD);
    lockedUser = getUserDataByRole(userRoles.LOCKED);
    await page.goto('/');
  });

  context('LoginPage.STANDARD: When user reviews the page', () => {
    it('LoginPage.STANDARD: Then login page title text matches the localization value', async () => {
      await expect(page.locator(loginPage.title)).toHaveText(l10n['loginPage.title']);
      await expect(page.locator(loginPage.title)).toBeVisible();
    });
    it('LoginPage.STANDARD: Then username field placeholder matches the localization value and is empty', async () => {
      await expect(page.locator(loginPage.username)).toHaveAttribute('placeholder', l10n['loginPage.form.username']);
      await expect(page.locator(loginPage.username)).toHaveValue(examples.formField.emptyValue);
      await expect(page.locator(loginPage.username)).toBeVisible();
    });
    it('LoginPage.STANDARD: Then password field placeholder matches the localization value, has password type and is empty', async () => {
      await expect(page.locator(loginPage.password)).toHaveAttribute('placeholder', l10n['loginPage.form.password']);
      await expect(page.locator(loginPage.password)).toHaveAttribute('type', examples.formField.passwordType);
      await expect(page.locator(loginPage.password)).toHaveValue(examples.formField.emptyValue);
      await expect(page.locator(loginPage.password)).toBeVisible();
    });
    it('LoginPage.STANDARD: Then authenticate button matches the localization value and is enabled', async () => {
      await expect(page.locator(loginPage.login)).toHaveValue(l10n['loginPage.form.login']);
      await expect(page.locator(loginPage.login)).toBeVisible();
      await expect(page.locator(loginPage.login)).toBeEnabled();
    });
  });

  context('LoginPage.STANDARD: When user logs in with valid credentials', () => {
    before(async () => {
      await loginPage__logIn(page, standardUser);
    });
    it('LoginPage.STANDARD: Then URL changes to the Inventory page', async () => {
      await expect(page).toHaveURL(pages.inventory);
    });
    it('LoginPage.STANDARD: Then Inventory page title is displayed', async () => {
      await expect(page.locator(inventoryPage.title)).toHaveText(l10n['inventoryPage.title']);
      await expect(page.locator(inventoryPage.title)).toBeVisible();
    });
  });

  context('LoginPage.STANDARD: When user logs out', () => {
    before(async () => {
      await headerComp__logOut(page);
    });
    it('LoginPage.STANDARD: Then login page title text matches the localization value', async () => {
      await expect(page.locator(loginPage.title)).toHaveText(l10n['loginPage.title']);
      await expect(page.locator(loginPage.title)).toBeVisible();
    });
    it('LoginPage.STANDARD: Then username field placeholder matches the localization value and is empty', async () => {
      await expect(page.locator(loginPage.username)).toHaveAttribute('placeholder', l10n['loginPage.form.username']);
      await expect(page.locator(loginPage.username)).toHaveValue(examples.formField.emptyValue);
      await expect(page.locator(loginPage.username)).toBeVisible();
    });
    it('LoginPage.STANDARD: Then password field placeholder matches the localization value, has password type and is empty', async () => {
      await expect(page.locator(loginPage.password)).toHaveAttribute('placeholder', l10n['loginPage.form.password']);
      await expect(page.locator(loginPage.password)).toHaveAttribute('type', examples.formField.passwordType);
      await expect(page.locator(loginPage.password)).toHaveValue(examples.formField.emptyValue);
      await expect(page.locator(loginPage.password)).toBeVisible();
    });
    it('LoginPage.STANDARD: Then authenticate button matches the localization value and is enabled', async () => {
      await expect(page.locator(loginPage.login)).toHaveValue(l10n['loginPage.form.login']);
      await expect(page.locator(loginPage.login)).toBeVisible();
      await expect(page.locator(loginPage.login)).toBeEnabled();
    });
    it('LoginPage.STANDARD: Then error notification is not displayed', async () => {
      await expect(page.locator(loginPage.errorMessage)).toHaveCount(0);
    });
  });

  context('LoginPage.STANDARD: When user clicks on the authenticate without passing credentials', () => {
    before(async () => {
      await page.locator(loginPage.login).click();
    });
    it('LoginPage.STANDARD: Then error message text says username is required', async () => {
      await expect(page.locator(loginPage.errorMessage)).toHaveText(l10n['loginPage.errors.usernameIsRequired']);
      await expect(page.locator(loginPage.errorMessage)).toBeVisible();
    });
    it('LoginPage.STANDARD: Then error banner background is error colour', async () => {
      await expect(page.locator(loginPage.error)).toHaveCSS('background-color', colours['text.error']);
    });
    it('LoginPage.STANDARD: Then error collapse button is displayed', async () => {
      await expect(page.locator(loginPage.errorClose)).toBeVisible();
      await expect(page.locator(loginPage.errorClose)).toBeEnabled();
    });
    it('LoginPage.STANDARD: Then username field border is highlighted with error colour', async () => {
      await expect(page.locator(loginPage.username)).toHaveCSS('border-bottom-color', colours['text.error']);
    });
    it('LoginPage.STANDARD: Then username field contains error icon', async () => {
      await expect(page.locator(loginPage.username).locator('..').locator(loginPage.errorIcon)).toBeVisible();
    });
    it('LoginPage.STANDARD: Then password field border is highlighted with error colour', async () => {
      await expect(page.locator(loginPage.password)).toHaveCSS('border-bottom-color', colours['text.error']);
    });
    it('LoginPage.STANDARD: Then password field contains error icon', async () => {
      await expect(page.locator(loginPage.password).locator('..').locator(loginPage.errorIcon)).toBeVisible();
    });
  });

  context('LoginPage.STANDARD: When user clicks on error collapse button', () => {
    before(async () => {
      await page.locator(loginPage.errorClose).click();
    });
    it('LoginPage.STANDARD: Then error notification is not displayed', async () => {
      await expect(page.locator(loginPage.errorMessage)).toHaveCount(0);
    });
    it('LoginPage.STANDARD: Then username field border is not highlighted with error colour', async () => {
      await expect(page.locator(loginPage.username)).not.toHaveCSS('border-bottom-color', colours['text.error']);
    });
    it('LoginPage.STANDARD: Then username field does not contain error icon', async () => {
      await expect(page.locator(loginPage.username).locator('..').locator(loginPage.errorIcon)).toHaveCount(0);
    });
    it('LoginPage.STANDARD: Then password field border is not highlighted with error colour', async () => {
      await expect(page.locator(loginPage.password)).not.toHaveCSS('border-bottom-color', colours['text.error']);
    });
    it('LoginPage.STANDARD: Then password field does not contain error icon', async () => {
      await expect(page.locator(loginPage.password).locator('..').locator(loginPage.errorIcon)).toHaveCount(0);
    });
  });

  context('LoginPage.STANDARD: When user types actual username without password', () => {
    before(async () => {
      await page.locator(loginPage.username).fill(standardUser.username);
      await page.locator(loginPage.login).click();
    });
    after(async () => {
      await page.locator(loginPage.username).clear();
    });
    it('LoginPage.STANDARD: Then error message text says password is required', async () => {
      await expect(page.locator(loginPage.errorMessage)).toHaveText(l10n['loginPage.errors.passwordIsRequired']);
      await expect(page.locator(loginPage.errorMessage)).toBeVisible();
    });
    it('LoginPage.STANDARD: Then error banner background is error colour', async () => {
      await expect(page.locator(loginPage.error)).toHaveCSS('background-color', colours['text.error']);
    });
    it('LoginPage.STANDARD: Then error collapse button is displayed', async () => {
      await expect(page.locator(loginPage.errorClose)).toBeVisible();
      await expect(page.locator(loginPage.errorClose)).toBeEnabled();
    });
    it('LoginPage.STANDARD: Then username field border is highlighted with error colour', req({ bugs: ['BUG-LOGIN-001'] }), async () => {
      await expect(page.locator(loginPage.username)).toHaveCSS('border-bottom-color', colours['text.error']);
    });
    it('LoginPage.STANDARD: Then username field contains error icon', req({ bugs: ['BUG-LOGIN-001'] }), async () => {
      await expect(page.locator(loginPage.username).locator('..').locator(loginPage.errorIcon)).toBeVisible();
    });
    it('LoginPage.STANDARD: Then password field border is highlighted with error colour', async () => {
      await expect(page.locator(loginPage.password)).toHaveCSS('border-bottom-color', colours['text.error']);
    });
    it('LoginPage.STANDARD: Then password field contains error icon', async () => {
      await expect(page.locator(loginPage.password).locator('..').locator(loginPage.errorIcon)).toBeVisible();
    });
  });

  context('LoginPage.STANDARD: When user types actual password without username', () => {
    before(async () => {
      await page.locator(loginPage.password).fill(standardUser.password);
      await page.locator(loginPage.login).click();
    });
    after(async () => {
      await page.locator(loginPage.password).clear();
    });
    it('LoginPage.STANDARD: Then error message text says username is required', async () => {
      await expect(page.locator(loginPage.errorMessage)).toHaveText(l10n['loginPage.errors.usernameIsRequired']);
      await expect(page.locator(loginPage.errorMessage)).toBeVisible();
    });
    it('LoginPage.STANDARD: Then error banner background is error colour', async () => {
      await expect(page.locator(loginPage.error)).toHaveCSS('background-color', colours['text.error']);
    });
    it('LoginPage.STANDARD: Then error collapse button is displayed', async () => {
      await expect(page.locator(loginPage.errorClose)).toBeVisible();
      await expect(page.locator(loginPage.errorClose)).toBeEnabled();
    });
    it('LoginPage.STANDARD: Then username field border is highlighted with error colour', async () => {
      await expect(page.locator(loginPage.username)).toHaveCSS('border-bottom-color', colours['text.error']);
    });
    it('LoginPage.STANDARD: Then username field contains error icon', async () => {
      await expect(page.locator(loginPage.username).locator('..').locator(loginPage.errorIcon)).toBeVisible();
    });
    it('LoginPage.STANDARD: Then password field border is highlighted with error colour', req({ bugs: ['BUG-LOGIN-002'] }), async () => {
      await expect(page.locator(loginPage.password)).toHaveCSS('border-bottom-color', colours['text.error']);
    });
    it('LoginPage.STANDARD: Then password field contains error icon', req({ bugs: ['BUG-LOGIN-002'] }), async () => {
      await expect(page.locator(loginPage.password).locator('..').locator(loginPage.errorIcon)).toBeVisible();
    });
  });

  context('LoginPage.STANDARD: When user types valid username and invalid password', () => {
    before(async () => {
      await loginPage__logIn(page, { username: standardUser.username, password: examples.invalidCredentials.password });
    });
    after(async () => {
      await page.locator(loginPage.username).clear();
      await page.locator(loginPage.password).clear();
    });
    it('LoginPage.STANDARD: Then error message text says credentials do not match any existing user', async () => {
      await expect(page.locator(loginPage.errorMessage)).toHaveText(l10n['loginPage.errors.userNotFound']);
      await expect(page.locator(loginPage.errorMessage)).toBeVisible();
    });
    it('LoginPage.STANDARD: Then error banner background is error colour', async () => {
      await expect(page.locator(loginPage.error)).toHaveCSS('background-color', colours['text.error']);
    });
    it('LoginPage.STANDARD: Then error collapse button is displayed', async () => {
      await expect(page.locator(loginPage.errorClose)).toBeVisible();
      await expect(page.locator(loginPage.errorClose)).toBeEnabled();
    });
    it('LoginPage.STANDARD: Then username field border is highlighted with error colour', async () => {
      await expect(page.locator(loginPage.username)).toHaveCSS('border-bottom-color', colours['text.error']);
    });
    it('LoginPage.STANDARD: Then username field contains error icon', async () => {
      await expect(page.locator(loginPage.username).locator('..').locator(loginPage.errorIcon)).toBeVisible();
    });
    it('LoginPage.STANDARD: Then password field border is highlighted with error colour', async () => {
      await expect(page.locator(loginPage.password)).toHaveCSS('border-bottom-color', colours['text.error']);
    });
    it('LoginPage.STANDARD: Then password field contains error icon', async () => {
      await expect(page.locator(loginPage.password).locator('..').locator(loginPage.errorIcon)).toBeVisible();
    });
  });

  context('LoginPage.LOCKED: When user tries to use locked account', () => {
    before(async () => {
      await loginPage__logIn(page, lockedUser);
    });
    it('LoginPage.LOCKED: Then error message text says user is locked out', async () => {
      await expect(page.locator(loginPage.errorMessage)).toHaveText(l10n['loginPage.errors.userIsLockedOut']);
      await expect(page.locator(loginPage.errorMessage)).toBeVisible();
    });
    it('LoginPage.LOCKED: Then error banner background is error colour', async () => {
      await expect(page.locator(loginPage.error)).toHaveCSS('background-color', colours['text.error']);
    });
    it('LoginPage.LOCKED: Then error collapse button is displayed', async () => {
      await expect(page.locator(loginPage.errorClose)).toBeVisible();
      await expect(page.locator(loginPage.errorClose)).toBeEnabled();
    });
    it('LoginPage.LOCKED: Then username field border is highlighted with error colour', async () => {
      await expect(page.locator(loginPage.username)).toHaveCSS('border-bottom-color', colours['text.error']);
    });
    it('LoginPage.LOCKED: Then username field contains error icon', async () => {
      await expect(page.locator(loginPage.username).locator('..').locator(loginPage.errorIcon)).toBeVisible();
    });
    it('LoginPage.LOCKED: Then password field border is highlighted with error colour', async () => {
      await expect(page.locator(loginPage.password)).toHaveCSS('border-bottom-color', colours['text.error']);
    });
    it('LoginPage.LOCKED: Then password field contains error icon', async () => {
      await expect(page.locator(loginPage.password).locator('..').locator(loginPage.errorIcon)).toBeVisible();
    });
  });

  context('LoginPage.STANDARD: When user tries to navigate to Inventory page without authentication', () => {
    before(async () => {
      await page.goto(pages.inventory);
    });
    after(async () => {
      await page.locator(loginPage.errorClose).click();
    });
    it('LoginPage.STANDARD: Then URL is the authenticate page', async () => {
      await expect(page).toHaveURL(pages.login);
    });
    it('LoginPage.STANDARD: Then login page title text matches the localization value', async () => {
      await expect(page.locator(loginPage.title)).toHaveText(l10n['loginPage.title']);
      await expect(page.locator(loginPage.title)).toBeVisible();
    });
    it('LoginPage.STANDARD: Then error message text says access to page is denied', async () => {
      await expect(page.locator(loginPage.errorMessage)).toHaveText(l10n['loginPage.errors.accessToPageDenied']);
      await expect(page.locator(loginPage.errorMessage)).toBeVisible();
    });
    it('LoginPage.STANDARD: Then error banner background is error colour', async () => {
      await expect(page.locator(loginPage.error)).toHaveCSS('background-color', colours['text.error']);
    });
    it('LoginPage.STANDARD: Then error collapse button is displayed', async () => {
      await expect(page.locator(loginPage.errorClose)).toBeVisible();
      await expect(page.locator(loginPage.errorClose)).toBeEnabled();
    });
    it('LoginPage.STANDARD: Then username field border is highlighted with error colour', async () => {
      await expect(page.locator(loginPage.username)).toHaveCSS('border-bottom-color', colours['text.error']);
    });
    it('LoginPage.STANDARD: Then username field contains error icon', async () => {
      await expect(page.locator(loginPage.username).locator('..').locator(loginPage.errorIcon)).toBeVisible();
    });
    it('LoginPage.STANDARD: Then password field border is highlighted with error colour', async () => {
      await expect(page.locator(loginPage.password)).toHaveCSS('border-bottom-color', colours['text.error']);
    });
    it('LoginPage.STANDARD: Then password field contains error icon', async () => {
      await expect(page.locator(loginPage.password).locator('..').locator(loginPage.errorIcon)).toBeVisible();
    });
  });

  after(async () => {
    await page.close();
  });
});
