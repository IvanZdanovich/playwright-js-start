---
paths:
  - 'playwright/integration/ui/*.spec.js'
---

# Reasoning Principles

LIMIT_SPEC_TO_ONE_PAGE — Limit an integration UI spec to the visible behaviour of one page or component after an action.
Otherwise integration coverage drifts into end-to-end workflow testing. Multi-page cross-functional journeys belong in `playwright/e2e/ui/`.

CREATE_PRECONDITIONS_THROUGH_API — Create preconditions through API commands when the app has an API, and use the UI only for the behaviour under test.
Slow UI setup fails for reasons unrelated to the visible outcome. SauceDemo has no API, so its specs log in through `loginPage__logIn` in the top `before`.

# Output Shape

PLACE_SPEC_BY_PAGE — Place each spec at `playwright/integration/ui/<page-name>[.<component>].ui.spec.js`, adding dot segments only when they clarify the scope.
Spec-specific examples mirror the spec name. The related paths are listed below.

```
examples      playwright/integration-examples/ui/<page-name>[.<component>].ui.examples.js
selectors     playwright/selectors/selectors.js
UI commands   playwright/commands/ui/<page-or-aspect>.ui.commands.js     reusable interactions
API commands  playwright/commands/api/<module-or-aspect>.api.commands.js     setup and cleanup
constraints   playwright/constants/{api,ui}/<page-or-module-name>.{api,ui}.constraints.js
```

NEST_DESCRIBES_FOR_GIVEN_WHEN — Nest exactly one top `describe` (Given) per file, then sequential `context` blocks (When), then `it` blocks (Then).
This shape lets the report read as the page states and user actions under test. The lint rules read the level from the nesting depth. A second top-level `describe` is a second scenario: give it its own spec file. `custom/enforce-single-describe` reports it, and an `it` outside a `context`.

RUN_FILE_IN_SERIAL_MODE — Call `describe.configure({ mode: 'serial' })` first inside the top `describe`.
Each When builds on the state the previous one left, so the tests must run in order in one worker. The cost: after a failure, Playwright skips the rest of the file, and the sign-off report shows those checks as not executed.

SHARE_ONE_PAGE_PER_FILE — Declare `let page;`, create it in the top `before(async ({ browser }) => { page = await browser.newPage(); })`, and close it in the top `after`.
The built-in `page` fixture is new for every test, so it cannot carry the session and page state from one When to the next.

SET_UP_IN_BEFORE_ALL — Set up in the top `before`: read users with `getUserDataByRole`, run cleanup, create API data, open the page, and log in.
Each nested `before` does the action or navigation of its When. Setup inside `it` bodies hides preconditions among outcomes.

ONE_USER_ACTION_PER_CONTEXT — Perform each user action, such as a `click()`, a `fill()`, or a command that performs one, in the `before` of its own `context`, or in its `after` when the action leaves the page.
The `it` blocks then only assert what that one action produced, so a failure names its action. Navigation to the state the action needs stays in that `before`. Playwright runs no hook of a `context` whose tests are all skipped, so give each such context an `it` that runs. The cost is one context per action.

FORMAT_TITLES_AS_GIVEN_WHEN_THEN — Format titles in the three Given, When, and Then forms below.
A fixed form lets a reader find the precondition, action, and outcome without reading the code.

```
Page.Component: Given preconditions, created data
Page.Component.USER_ROLE: When condition
Page.Component.USER_ROLE: Then expected result
```

NAME_TITLE_SEGMENT_BY_SCOPE — Name the optional middle title segment after a component of the page or a cross-functional or non-functional requirement, such as `Page.Accessibility.USER_ROLE`.
A cross-functional requirement such as Offline, Localization, or Accessibility applies across pages, so it qualifies even when it names a condition. Leave the segment out for a data state or a navigation step, which the When text already names. A segment for them splits one page into many report groups. The cost is a judgement on what counts as a requirement.

KEEP_TITLES_UNIQUE — Keep titles unique within a When and prefixed with their scope, with no parentheses or square brackets, stating value meaning over literal values.
Duplicate or literal titles make the report ambiguous.

STATE_REQUIREMENT_IN_TITLE — State the requirement in the Given/When/Then title, and use `req()` only to classify, link, and scope it.
A `note` that repeats the title drifts from it, so keep `note` for the intention or limit the title cannot carry.

STATE_INTENT_IN_NOTE — State the intention behind a block in the `req()` `note` when the title gives only its precondition and outcome.
Name the risk the block guards, the rule it protects, or what it deliberately does not prove. Without it a reviewer cannot tell whether a check still matters, or whether it proves less than it seems. Leave the note out when the outcome is self-evident, such as a visible menu. The cost is a note to keep true when the block changes.

SPECIFY_EDGE_CASES_NOW — Specify each valuable edge case as its own block now, and declare it with `it.skip` and a `req()` `note` naming the blocker when it cannot be automated yet.
The specs are the single source of truth for automated and manual checks, and the sign-off report lists every skipped check for manual validation. Use `bugs` when a product defect blocks the case, and `refs` for any other blocker. A case kept only in a ticket is lost. The cost is more pending checks in the report.

PICK_EDGE_CASES_BY_VALUE — Pick edge cases a user or the business could hit and notice, and leave out implementation details that no requirement asks for.
Value means a real role, account state, failure, or boundary that changes the outcome. A check on an incidental detail, such as a field order no client reads, breaks on harmless refactors and proves nothing. Leave out placeholders for UI the page does not have. The cost is a judgement call that a reviewer may challenge.

SPLIT_CONTEXT_PER_USER_TYPE — Split a behaviour that runs a different code path per role or account type into one `context` per user type, registered in `playwright/constants/user-roles.js`.
The USER_ROLE segment of the title then names the path under test. One shared context proves only the path its user takes. The cost is a role entry and a test user per path.

RECORD_PATH_STATE — Record in the `req()` `preconditions` the account or data state that selects the code path under test.
Hidden state, such as a company setting, a feature flag, or data the user already has, decides which code runs. Without it a green run reads as proof for paths it never took. The cost is reading the app code to learn which state matters.

PROVE_PRESENCE_BEFORE_ABSENCE — Assert the element with `toBeVisible()` before the action that should remove it, then assert its absence with `toHaveCount(0)`.
An absence check alone passes when the element never rendered or the selector is wrong. The cost is one extra assertion before the action.

RECORD_FACTS_IN_REQ — Record requirement facts with `req({ p, preconditions, refs, bugs, note })` from `playwright/support/req.js` as the second argument, not in comments.
`req()` stores them as Playwright annotations that the lint rule, the HTML report, and the sign-off report read. Inline `// P1`, `// TODO`, or ticket comments are invisible to tooling.

OMIT_EMPTY_REQ_FIELDS — Omit empty `req()` fields, and set `p` only for `'P1'` or `'P3'`, because `'P2'` is the default.
Keep tickets in `refs`, tracked bugs in `bugs`, and the behaviour reason in `note`.

PLACE_REQ_ON_NEAREST_BLOCK — Place `req()` on the smallest block it is true for, and leave parent metadata off its children.
Use `it` for one outcome, a `context` for one action and all its outcomes, and the top `describe` for every block in the file.

NAME_ENTITIES_BY_PATTERN — Name created entities `SpecFileAbbr.EntityAbbr.ActionOrIntent.${randomSuffix}`.
The shared prefix lets cleanup find every record the spec made.

CLEAN_UP_BY_PREFIX — Clean up by name prefix through the API in the top `before` and `after`, with data independent of other files.
Leftovers from crashed or earlier runs can make later specs pass falsely or fail at random. Where the app has no data to clean, reset its state instead, as `headerComp__resetAppState` does.

ASSIGN_SOURCE_ID_ONCE — Assign `examples.group.source.id = response.body.id` once, and expose `get id() { return examples.group.source.id; }` on dependents.
The source example owns the placeholder `id`, so one assignment updates every reader. Copied IDs fall out of step with the entity that was created.

REFERENCE_EXAMPLES_DIRECTLY — Reference `examples.group.instance` directly in commands and assertions, instead of local aliases.
Aliases make the asserted source harder to audit.

SOURCE_ASSERTED_VALUES — Source boundaries from constraints, displayed data from named examples, UI text from `l10n`, and theme colours from `colours`.
Inline literals are allowed only for attribute names, CSS property names, or structural states. An inline value drifts from its source and hides which rule it verifies.

IMPORT_SHARED_DATA — Import the spec keywords, `expect`, `req`, `l10n`, `colours`, urls, users, and user roles in one line from `playwright/support/index.js`, then selectors, commands, and examples by name from their files.
Imports let ESLint catch a misspelt name and let an editor jump to the source. Nothing in this framework is a global.

LOCATE_WITH_SELECTOR_VARIABLES — Locate elements with `page.locator(cartPage.title)` from `playwright/selectors/selectors.js`, never with a literal CSS string.
A literal breaks without warning when the selector changes, while purpose names stay valid when the markup changes.

SCOPE_LOCATORS_TO_PARENT — Chain a child locator from the parent of the component under test when practical, as `page.locator(cartPage.items).nth(i).locator(cartPage.item.remove)`.
A page-wide query can match a twin element elsewhere and pass for the wrong reason.

ASSERT_WITH_WEB_FIRST_MATCHERS — Assert page state with retrying matchers on a locator, such as `toHaveText`, `toHaveCount`, `toBeVisible`, `toHaveCSS`, and `toHaveURL`.
A value read once with `innerText()` and then compared does not wait for the page, so the test fails at random. `playwright/prefer-web-first-assertions` reports the common cases, and `playwright/missing-playwright-await` reports a call without `await`.

EXTRACT_REUSED_INTERACTIONS — Extract reused multi-step UI interactions into `<pageName>__<action>` or `<componentName>__<action>` commands.
One-off `click()`, `fill()`, `clear()`, and simple assertions stay inline. The cost is a command file to maintain.

OPEN_PAGE_WITH_PAGE_URLS — Open the page under test with `page.goto()` and a value from `pages` in `playwright/support/urls.js`, and click through menus only when navigation is the behaviour under test.
A chain of menu clicks breaks every page spec when the menu changes, although the page itself still works. SauceDemo answers interior routes with 404, so its specs open `/` and log in.

RESTORE_STATE_IN_AFTER_ALL — Restore in the nested `after` any page state the next When does not expect, such as a typed field or an open banner.
Leftover state makes the next When pass or fail because of the previous one. Place the hook right after its `before`.

WAIT_ON_RESPONSE_OR_STATE — Wait for page data with `page.waitForResponse()` started before the click, or with a retrying matcher, never with `page.waitForTimeout()`.
A fixed wait is too short on a slow environment and wastes time on a fast one. `playwright/no-wait-for-timeout` reports it.

KEEP_RUNTIME_VALUES_IN_SPEC — Keep values measured during the run, such as products read from cards, in spec-scope `let` variables, and not on the examples object.
Runtime entity IDs are the exception and follow `ASSIGN_SOURCE_ID_ONCE`. A command returns the value, as `inventoryPage__collectAndAddProductsToCart` does, and the spec stores it.

# Validation

PAGE_SCOPE_CHECK — Confirm the spec drives one page or component only, or move multi-page journeys to `playwright/e2e/ui/`.
STRUCTURE_CHECK — Verify the spec holds exactly one top `describe` and nests it, `context`, and `it`, with serial mode configured first.
SHARED_PAGE_CHECK — Confirm the page is created in the top `before` and closed in the top `after`.
SEGMENTATION_CHECK — Verify each `it` asserts exactly one outcome, with each item of a fixed list in its own `it` and the list count in another.
ONE_USER_ACTION_PER_CONTEXT_CHECK — Verify no `it` clicks, fills, or calls a command that performs a user action, and each action runs in the `before` or `after` of its own `context`.
NAME_TITLE_SEGMENT_BY_SCOPE_CHECK — Verify each middle title segment, where present, names a component or a cross-functional or non-functional requirement, never a data state or a navigation step.
TITLE_CHECK — Confirm every title is unique, prefixed with page or component, and in Given/When/Then form.
CLEANUP_CHECK — Confirm the top hooks clean up or reset state and the spec passes when run alone.
ID_OWNERSHIP_CHECK — Verify each runtime ID is assigned once to one instance, and any second assignment of that value is a getter instead.
SOURCE_CHECK — Confirm every asserted value resolves to a constraint, named example field, `l10n` key, or `colours` key, with no orphan literals.
SELECTOR_CHECK — Confirm every locator uses a selector variable and no literal CSS string remains.
WEB_FIRST_CHECK — Run `npm run lint` and confirm no `playwright/*` rule reports the spec.
REQ_METADATA_CHECK — Verify empty `req()` fields are omitted, links sit in `refs`, bugs in `bugs`, and `note` adds meaning beyond the title.
COMMENT_CHECK — Verify no inline priority, ticket, bug, or TODO comment remains where a `req()` field should carry it.
STATE_INTENT_IN_NOTE_CHECK — Confirm each block whose title gives only mechanics carries a `req()` `note` stating its intention.
SPECIFY_EDGE_CASES_NOW_CHECK — Confirm each valuable edge case of the requirement has a block, live or skipped with a `req()` `note` naming the blocker.
PICK_EDGE_CASES_BY_VALUE_CHECK — Confirm every edge case changes an outcome a user or the business could notice.
SPLIT_CONTEXT_PER_USER_TYPE_CHECK — Verify each role-dependent code path has its own `context` whose USER_ROLE is a `userRoles` key.
RECORD_PATH_STATE_CHECK — Confirm the state that selects the code path appears in the `req()` `preconditions`.
PROVE_PRESENCE_BEFORE_ABSENCE_CHECK — Verify every absence assertion that expects an action to remove an element follows a `toBeVisible()` assertion on that element.
