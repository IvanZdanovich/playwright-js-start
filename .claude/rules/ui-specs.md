---
paths:
  - 'playwright/integration/ui/*.spec.js'
  - 'playwright/e2e/ui/*.spec.js'
---

# Intent

Produce UI specs where each `context` performs one user action on a page shared by the file, and each `it` asserts what that action showed.
When entries conflict or none applies, choose the form whose failure names one action.

# Reasoning Principles

DECLARE_ONE_PAGE_PER_FILE — Declare `let page;`, create it with `page = await browser.newPage()` in the top `before`, and close it in the top `after`.
The built-in `page` fixture is new for every test. If you use it, the session and the page state are gone at the next `it`, and later Whens fail. The cost is closing the page yourself.

GIVE_EACH_ACTION_A_CONTEXT — Give each user action whose outcome is verified its own `context`, and run it in that context's `after` when the action leaves the page.
Navigation to the state the action needs stays in the same `before`, and a step with nothing to verify joins the next one. If you run two actions in one `before`, a failure cannot say which action broke. The cost is one `context` per action.

CREATE_PRECONDITIONS_THROUGH_API — Create preconditions through API commands, and use the UI only for the behaviour under test.
SauceDemo has no API, so its specs log in through `loginPage__logIn` in the top `before`. If you build data through the UI, the spec fails for reasons that have nothing to do with the page under test. The cost is an API command for each kind of setup data.

OPEN_PAGE_WITH_PAGE_URLS — Open the page under test with `page.goto()` and a value from `pages` in `playwright/support/urls.js`.
Click through menus only when navigation is the behaviour under test. If you reach the page by menu clicks, every page spec breaks when the menu changes. SauceDemo answers interior routes with 404, so its specs open `/` and log in. The cost is a `pages` entry for each page.

LOCATE_WITH_SELECTOR_VARIABLES — Locate elements with selector variables from `playwright/selectors/selectors.js`, as `page.locator(cartPage.title)`.
For a locator that depends on a value, add a selector function to `selectors.js`. If you write a literal CSS string, it breaks without warning when the markup changes. The cost is a selector entry for each element.

CHAIN_LOCATORS_FROM_PARENT — Chain a child locator from the component under test, as `page.locator(cartPage.items).nth(i).locator(cartPage.item.remove)`.
If you query the whole page, the locator can match a twin element elsewhere, and the test passes for the wrong reason. The cost is a longer locator.

ASSERT_PRESENCE_BEFORE_ABSENCE — Assert the element with `toBeVisible()` before the action that should remove it, then assert its absence with `toHaveCount(0)`.
If you check only the absence, it passes when the element never rendered or the selector is wrong. The cost is one extra assertion before the action.

SPLIT_CONTEXT_PER_USER_TYPE — Split a behaviour that takes a different code path per role or account type into one `context` per user type from `playwright/constants/user-roles.js`.
The USER_ROLE segment of the title then names the path under test. If one shared `context` covers every role, it proves only the path its user takes. The cost is a role entry and a test user per path.

ADD_TITLE_SEGMENT_FOR_SCOPE — Add a middle title segment only for a component or a cross-functional requirement, such as `Page.Accessibility.USER_ROLE`.
Offline, Localization, and Accessibility qualify even when they name a condition. The When text already names a data state or a navigation step. If you add a segment for one, a page splits into many report groups. The cost is a judgement on what counts as a requirement.

RESTORE_STATE_IN_AFTER — Restore in the nested `after` any page state the next When does not expect, such as a typed field or an open banner.
Place the hook right after its `before`. If you leave the state, the next When passes or fails because of the previous one. The cost is one hook per When that changes shared state.

KEEP_RUNTIME_VALUES_IN_SPEC — Keep values measured during the run, such as products read from cards, in spec-scope `let` variables returned by a command.
`inventoryPage__collectAndAddProductsToCart` returns the products, and the spec stores them. If you write them onto the examples object, the examples file no longer shows the case data a reader expects. Runtime entity IDs are the exception, assigned once to their source example. Following this costs nothing.

# Validation

DECLARE_ONE_PAGE_PER_FILE_CHECK — Confirm the page is created in the top `before`, closed in the top `after`, and no `it` takes the `page` fixture.
GIVE_EACH_ACTION_A_CONTEXT_CHECK — Confirm each `before` or `after` that acts performs one verified user action.
LOCATE_WITH_SELECTOR_VARIABLES_CHECK — Confirm every `locator()` call takes a selector variable or selector function, not a string literal.
ASSERT_PRESENCE_BEFORE_ABSENCE_CHECK — Confirm every `toHaveCount(0)` that follows an action comes after a `toBeVisible()` on the same element.
SPLIT_CONTEXT_PER_USER_TYPE_CHECK — Confirm every USER_ROLE in a title is a `userRoles` key.
ADD_TITLE_SEGMENT_FOR_SCOPE_CHECK — Confirm no middle title segment names a data state or a navigation step.
LINT_CHECK — Run `npm run lint` and confirm no `playwright/*` rule, such as `prefer-web-first-assertions` or `no-wait-for-timeout`, reports the spec.
