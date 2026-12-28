---
paths:
  - 'playwright/integration/ui/*.spec.js'
  - 'playwright/e2e/ui/*.spec.js'
---

# Intent

Produce UI specs where each `context` performs one user action on a page shared by the file, each `it` asserts what that action showed, and every value traces to a constraint or a named example.
When entries conflict or none applies, choose the form whose failure names one action.

# Reasoning Principles

ONE_PAGE_IN_INTEGRATION_UI_JOURNEY_IN_E2E_UI — `custom/verify-spec-file-paths` checks the folder and extension, not the scope.
Wrong: put a journey in an integration spec. A failure no longer names the page that broke.
Check: an integration spec drives one page or component, and journeys sit in `playwright/e2e/ui/`.

DESCRIBE_CONFIGURE_SERIAL_IS_FIRST_LINE_IN_TOP_DESCRIBE — Each When builds on the state the one before it left on the shared page.
Wrong: leave it out. A failure restarts the worker, and later Whens run without the earlier state.
Check: `describe.configure({ mode: 'serial' })` is the first statement inside the top `describe`.
Cost: after a failure, the sign-off report shows the rest of the file as not executed.

ONE_BROWSER_NEWPAGE_PER_FILE_NOT_PAGE_FIXTURE — Declare `let page;`, and set it with `await browser.newPage()` in the top `before`.
Wrong: use the built-in `page` fixture. It is new for every test, so the session is gone at the next `it`.
Check: the top `after` closes the page, and no `it` takes the `page` fixture.

ONE_VERIFIED_USER_ACTION_PER_CONTEXT — Navigation to the needed state stays in the same `before`; an action that leaves the page runs in `after`.
Wrong: run two actions in one `before`. A failure cannot say which one broke.
Check: each `before` or `after` that acts performs one verified action.

ACTION_IN_CONTEXT_BEFORE_IT_ONLY_ASSERTS_ONE_OUTCOME — Playwright runs no hook of a `context` whose tests are all skipped, so give each one a running `it`.
Wrong: act inside an `it`. The next `it` repeats the action or depends on the order.
Check: no `it` clicks, fills, sends a request, or calls a command that acts; a scroll to the asserted element may stay.

PRECONDITIONS_BY_API_COMMAND_UI_ONLY_FOR_TESTED_ACTION — SauceDemo has no API, so its specs log in through `loginPage__logIn` in the top `before`.
Wrong: build data through the UI when an API exists. The spec fails for reasons outside the page under test.
Check: no `context` creates setup data by clicking when an API command can do it.

PAGE_OPENED_BY_GOTO_WITH_PAGES_FROM_URLS_JS — Take the value from `pages` in `playwright/support/urls.js`; click through menus only to test navigation.
Wrong: reach the page by menu clicks. Every page spec breaks when the menu changes.
Check: every `page.goto()` takes a value from `pages`, unless its title names navigation.
Why: SauceDemo answers interior routes with 404, so its specs open `/` and log in.

LOCATOR_FROM_SELECTORS_JS_NOT_CSS_STRING — Write `page.locator(cartPage.title)`; for a locator that depends on a value, add a function to `playwright/selectors/selectors.js`.
Wrong: write a literal CSS string. It breaks without warning when the markup changes.
Check: every `locator()` call takes a selector variable or function.

CHILD_LOCATOR_CHAINED_FROM_COMPONENT_LOCATOR — Write `page.locator(cartPage.items).nth(i).locator(cartPage.item.remove)`.
Wrong: query the whole page. The locator matches a twin element elsewhere, and the test passes for the wrong reason.
Check: each assertion on a repeated element starts from its component.

TOBEVISIBLE_BEFORE_ACTION_THEN_TOHAVECOUNT_0_AFTER — This applies to every action that removes an element.
Wrong: check only the absence. It passes when the element never rendered or the selector is wrong.
Check: every `toHaveCount(0)` that follows an action comes after a `toBeVisible()` on the same element.

TITLE_SAYS_AT_MAX_LENGTH_NOT_255_CHARACTERS — Lint checks the Given, When, and Then form, not what the words say.
Wrong: put the literal value in a title. It goes stale when the constraint changes.
Check: no title holds a literal boundary value, length, or price.

IT_ASSERTS_EVERYTHING_ITS_TITLE_CLAIMS — The sign-off report lists the title as verified.
Wrong: assert less than the title says. The report shows a requirement as proven that no check proves.
Check: each claim in a title has an assertion; two outcomes need two `it` blocks.

ONE_CONTEXT_PER_USER_TYPE_WITH_DIFFERENT_CODE_PATH — Take the type from `playwright/constants/user-roles.js`; the USER_ROLE title segment names the path.
Wrong: cover every role with one `context`. It proves only the path its user takes.
Check: every USER_ROLE in a title is a `userRoles` key.

MIDDLE_TITLE_SEGMENT_ONLY_COMPONENT_OR_REQUIREMENT — For example `Page.Accessibility.USER_ROLE`; Offline and Localization qualify too.
Wrong: add a segment for a data state or a navigation step. One page splits into many report groups.
Check: no middle title segment names a data state or a navigation step.

VALUES_FROM_CONSTRAINT_EXAMPLE_L10N_COLOURS_NO_LITERALS — Literals may stay only for attribute or property names and structural states.
Wrong: type a value or read it through a local alias. It drifts, and it hides which rule the spec checks.
Check: every typed, sent, or asserted value resolves to a constraint, `examples.group.instance`, an `l10n` key, or a `colours` key.

EXPECTED_VALUE_FROM_SAME_INSTANCE_THE_SETUP_USED — The result of the setup command counts too.
Wrong: build it from another source. The assertion can pass on a state the setup never produced.
Check: each expected value and its setup read the same instance or result.

RUN_MEASUREMENTS_IN_SPEC_LET_NOT_ON_EXAMPLES — For example, the products `inventoryPage__collectAndAddProductsToCart` returns; runtime entity IDs are the exception.
Wrong: write them onto the examples object. The file no longer shows the case data a reader expects.
Check: the spec writes nothing to the examples object except runtime entity IDs.

CREATED_ID_ASSIGNED_ONCE_TO_SOURCE_EXAMPLE — Write `examples.group.source.id = response.body.id`; dependents read it through their getter.
Wrong: copy the ID into a second instance. That copy is stale when the entity is created again.
Check: each runtime ID is assigned once.

COMMAND_EXTRACTED_ONLY_WHEN_SECOND_SPEC_NEEDS_IT — It must hold several steps or several assertions; a single `click()` or `fill()` stays inline.
Wrong: wrap one action in a command. The reader learns a new name, and no duplication goes away.
Check: each new command has more than one step and two calling specs.

STATE_NEXT_CONTEXT_DOES_NOT_EXPECT_RESET_IN_AFTER — A typed field or an open banner is such a state; place the hook right after its `before`.
Wrong: leave the state. The next `context` passes or fails because of the previous one.
Check: each `context` that changes shared page state restores it.

CLEANUP_BY_NAMEPREFIX_VIA_API_IN_TOP_BEFORE_AND_AFTER — Every created record's name starts with the prefix.
Wrong: delete only the IDs this run created. Leftovers of a crashed run make later specs fail at random.
Check: both hooks clean up or reset state, and the spec passes when run alone.

EDGE_CASE_A_USER_WOULD_NOTICE — Choose a real role, account state, failure, or boundary.
Wrong: check an element order no user relies on, or UI the page does not have. The check proves nothing.
Check: for each edge case you can say who would notice the defect.

BLOCKED_EDGE_CASE_IT_SKIP_WITH_REQ_NOTE — Name the blocker in the `note` of `req()`; put a product defect in `bugs` and any other blocker in `refs`.
Wrong: keep the case only in a ticket. It never reaches the sign-off report.
Check: every `it.skip` has a `req()` `note`, with `bugs` or `refs`.

REQ_NOTE_ONLY_WHAT_THE_TITLE_CANNOT_SAY — That is the risk guarded, the rule protected, or what the block does not prove.
Wrong: repeat the title. The two texts drift apart.
Check: no `note` repeats its title, and a self-evident outcome has none.

REQ_PRECONDITIONS_HOLD_STATE_THAT_SELECTS_CODE_PATH — A company setting, a feature flag, or existing data can decide which code runs.
Wrong: leave it out. A green run reads as proof for paths it never took.
Check: each block whose outcome depends on such state lists it in `preconditions`.

REQ_CALL_ON_SMALLEST_BLOCK_IT_IS_TRUE_FOR — Use `it` for one outcome, `context` for one action, and the top `describe` for the file.
Wrong: put it on a parent when it holds for one child. The report shows it on every child.
Check: each `req()` field is true for every test below its block.

# Validation

POINT_CHECKS_PASS_CHECK — Confirm the `Check:` line of every point above passes for the spec.
LINT_CHECK — Run `npm run lint` and confirm no `custom/*` or `playwright/*` rule, such as `prefer-web-first-assertions` or `no-wait-for-timeout`, reports the spec.
