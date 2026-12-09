---
paths:
  - 'playwright/integration/ui/*.spec.js'
  - 'playwright/e2e/ui/*.spec.js'
---

# Intent

Produce UI specs where each `context` performs one user action on a page shared by the file, each `it` asserts what that action showed, and every value traces to a constraint or a named example.
When entries conflict or none applies, choose the form whose failure names one action.

# Reasoning Principles

PLACE_SPEC_BY_SCOPE — Place one page or component in `playwright/integration/ui/`, and a journey across pages in `playwright/e2e/ui/`.
`custom/verify-spec-file-paths` checks the folder and the extension, but not the scope. If you put a journey in an integration spec, a failure no longer names the page that broke. The cost is a second spec when one requirement spans two scopes.

CALL_SERIAL_MODE_FIRST — Call `describe.configure({ mode: 'serial' })` as the first line inside the top `describe`.
Each When builds on the state the one before it left on the shared page. If you leave it out, a failure restarts the worker, the top `before` runs again, and later Whens run without the earlier state. The cost is that the sign-off report shows the rest of the file as not executed.

DECLARE_ONE_PAGE_PER_FILE — Declare `let page;`, create it with `page = await browser.newPage()` in the top `before`, and close it in the top `after`.
The built-in `page` fixture is new for every test. If you use it, the session and the page state are gone at the next `it`, and later Whens fail. The cost is closing the page yourself.

GIVE_EACH_ACTION_A_CONTEXT — Give each user action whose outcome is verified its own `context`, and run it in that context's `after` when the action leaves the page.
Navigation to the state the action needs stays in the same `before`, and a step with nothing to verify joins the next one. If you run two actions in one `before`, a failure cannot say which action broke. The cost is one `context` per action.

KEEP_IT_TO_ASSERTIONS — Keep each `it` body to the assertions of one outcome, with the user action in the `before` of its `context`.
A failure then names one outcome of one action. If you act inside an `it`, the next `it` repeats the action or depends on the order of the `it` blocks. Playwright runs no hook of a `context` whose tests are all skipped, so give such a context an `it` that runs. The cost is one `context` per action.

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

WRITE_TITLE_AS_REQUIREMENT — Write each title as the requirement in words of meaning, such as `at max length`, rather than the literal value.
The lint rules check the Given, When, and Then form, but not what the words say. If you put `255 characters` in a title, it goes stale when the constraint changes. The cost is a title that does not show the exact value.

MATCH_ASSERTIONS_TO_TITLE — Match each `it` assertion to everything its title claims.
The title is what the sign-off report lists as verified. If you assert less than the title says, the report shows a requirement as proven that no check proves. The cost is a second `it` when one title claims two outcomes.

SPLIT_CONTEXT_PER_USER_TYPE — Split a behaviour that takes a different code path per role or account type into one `context` per user type from `playwright/constants/user-roles.js`.
The USER_ROLE segment of the title then names the path under test. If one shared `context` covers every role, it proves only the path its user takes. The cost is a role entry and a test user per path.

ADD_TITLE_SEGMENT_FOR_SCOPE — Add a middle title segment only for a component or a cross-functional requirement, such as `Page.Accessibility.USER_ROLE`.
Offline, Localization, and Accessibility qualify even when they name a condition. The When text already names a data state or a navigation step. If you add a segment for one, a page splits into many report groups. The cost is a judgement on what counts as a requirement.

TAKE_VALUES_FROM_SOURCES — Take every value the spec types, sends, or asserts from a constraint, a named example read as `examples.group.instance`, `l10n`, or `colours`.
Literals may stay only for attribute or property names and structural states. If you type a value into the spec or read it through a local alias, it drifts from its source. It also hides which rule the spec checks. The cost is an examples entry for each value.

ASSERT_ON_SETUP_SOURCE — Assert against the same example instance or command result that the setup used.
If you build the expected value from a different source, the assertion checks a state the setup never produced. It can then pass on a defect. Following this costs nothing.

KEEP_RUNTIME_VALUES_IN_SPEC — Keep values measured during the run, such as products read from cards, in spec-scope `let` variables returned by a command.
`inventoryPage__collectAndAddProductsToCart` returns the products, and the spec stores them. If you write them onto the examples object, the examples file no longer shows the case data a reader expects. Runtime entity IDs are the exception, covered by `ASSIGN_SOURCE_ID_ONCE`. Following this costs nothing.

ASSIGN_SOURCE_ID_ONCE — Assign an ID created through the API once to the source example, as `examples.group.source.id = response.body.id`, and let dependents read it through their getter.
If you copy the ID into a second instance, that copy falls out of step when the entity is created again. The cost is a getter on each dependent instance.

RESTORE_STATE_IN_AFTER — Restore in the nested `after` any page state the next When does not expect, such as a typed field or an open banner.
Place the hook right after its `before`. If you leave the state, the next When passes or fails because of the previous one. The cost is one hook per When that changes shared state.

CLEAN_UP_BY_NAME_PREFIX — Clean up by the examples file's `namePrefix` through the API in the top `before` and `after`.
Every created record's name starts with that prefix. Where the app has no API, reset its state instead, as `headerComp__resetAppState` does. If you clean up only by the IDs this run created, leftovers from a crashed run make later specs pass falsely or fail at random. The cost is a bulk-delete command per module.

EXTRACT_REPEATED_SEQUENCES — Extract a multi-step sequence or a multi-assertion check into a command only once a second spec needs it.
A single `click()`, `fill()`, or one-line assertion stays inline. If you wrap one action in a command, the reader learns a new name and no duplication goes away. The cost is a command file to maintain once you extract.

PICK_EDGE_CASES_BY_VALUE — Pick edge cases a user or the business could hit and notice, such as a real role, account state, failure, or boundary.
If you check an incidental detail, such as an element order no user relies on, the check breaks on harmless refactors and proves nothing. Leave out placeholders for UI the page does not have. The cost is a judgement a reviewer may challenge.

SPECIFY_EDGE_CASES_NOW — Specify each valuable edge case as its own block now, as `it.skip` with a `req()` `note` naming the blocker when it cannot run yet.
The sign-off report lists every skipped check for manual validation. Put a product defect in `bugs` and any other blocker in `refs`. If you keep the case only in a ticket, it is lost. The cost is more pending checks in the report.

STATE_INTENT_IN_NOTE — State in the `req()` `note` only what the title cannot carry: the risk guarded, the rule protected, or what the block does not prove.
If you leave the note out, a reviewer cannot tell whether a check still matters. If you repeat the title in it, the note drifts from the title. Leave it out when the outcome is self-evident. The cost is a note to keep true when the block changes.

RECORD_PATH_STATE — Record in `req()` `preconditions` the account or data state that selects the code path under test.
A company setting, a feature flag, or data the user already has decides which code runs. If you leave it out, a green run reads as proof for paths it never took. The cost is reading the app code to learn which state matters.

PLACE_REQ_ON_NEAREST_BLOCK — Place `req()` on the smallest block it is true for: `it` for one outcome, `context` for one action, the top `describe` for the file.
If you put metadata on a parent that holds only for one child, the report shows it on every child. Following this costs nothing.

# Validation

PLACE_SPEC_BY_SCOPE_CHECK — Confirm an integration spec drives one page or component, and every journey across pages sits in `playwright/e2e/ui/`.
CALL_SERIAL_MODE_FIRST_CHECK — Confirm `describe.configure({ mode: 'serial' })` is the first statement inside the top `describe`.
DECLARE_ONE_PAGE_PER_FILE_CHECK — Confirm the page is created in the top `before`, closed in the top `after`, and no `it` takes the `page` fixture.
GIVE_EACH_ACTION_A_CONTEXT_CHECK — Confirm each `before` or `after` that acts performs one verified user action.
KEEP_IT_TO_ASSERTIONS_CHECK — Confirm no `it` clicks, fills, sends a request, or calls a command that acts, and each `it` asserts one outcome.
OPEN_PAGE_WITH_PAGE_URLS_CHECK — Confirm every `page.goto()` takes a value from `pages`, unless the `context` title names navigation as the behaviour under test.
LOCATE_WITH_SELECTOR_VARIABLES_CHECK — Confirm every `locator()` call takes a selector variable or selector function, not a string literal.
ASSERT_PRESENCE_BEFORE_ABSENCE_CHECK — Confirm every `toHaveCount(0)` that follows an action comes after a `toBeVisible()` on the same element.
WRITE_TITLE_AS_REQUIREMENT_CHECK — Confirm no title holds a literal boundary value, length, or price.
SPLIT_CONTEXT_PER_USER_TYPE_CHECK — Confirm every USER_ROLE in a title is a `userRoles` key.
ADD_TITLE_SEGMENT_FOR_SCOPE_CHECK — Confirm no middle title segment names a data state or a navigation step.
TAKE_VALUES_FROM_SOURCES_CHECK — Confirm every typed, sent, or asserted value resolves to a constraint, a named example field, an `l10n` key, or a `colours` key.
KEEP_RUNTIME_VALUES_IN_SPEC_CHECK — Confirm the spec writes nothing to the examples object except runtime entity IDs.
ASSIGN_SOURCE_ID_ONCE_CHECK — Confirm each runtime ID is assigned once, and every other reader uses a getter.
CLEAN_UP_BY_NAME_PREFIX_CHECK — Confirm the top `before` and `after` both clean up or reset state, and the spec passes when run alone.
SPECIFY_EDGE_CASES_NOW_CHECK — Confirm every `it.skip` carries a `req()` `note` naming its blocker, with `bugs` or `refs`.
STATE_INTENT_IN_NOTE_CHECK — Confirm no `note` repeats its block's title.
RECORD_PATH_STATE_CHECK — Confirm a block whose outcome depends on account or data state lists that state in `preconditions`.
LINT_CHECK — Run `npm run lint` and confirm no `custom/*` or `playwright/*` rule, such as `prefer-web-first-assertions` or `no-wait-for-timeout`, reports the spec.
