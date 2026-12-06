---
paths:
  - 'playwright/e2e/ui/*.spec.js'
---

# Reasoning Principles

LIMIT_SPEC_TO_JOURNEY — Limit an E2E spec to one user journey that spans several pages or steps.
Page-level checks belong in integration UI specs. Mixing them hides which journey a failure breaks.

REUSE_ENTITIES_ACROSS_STEPS — Reuse entities created in earlier steps across create, modify, verify, and complete.
Otherwise the test exercises isolated actions rather than the journey. The cost is that a failed step blocks the later ones.

ORDER_STEPS_BY_JOURNEY — Order the `context` blocks the way a real user lives the workflow, with explicit state for each step.
Convenience ordering stops the spec from documenting the requirement.

MATCH_ASSERTIONS_TO_TITLE — Match the title, example, action, and assertion to one verified business outcome.
A spec that asserts less than its title claims gives false confidence.

# Output Shape

PLACE_SPEC_BY_WORKFLOW — Place each spec at `playwright/e2e/ui/<workflow-name>.ui.spec.js`, named in kebab-case after the business flow.
The related paths are listed below.

```
examples      playwright/e2e-examples/ui/<workflow-name>.ui.examples.js
selectors     playwright/selectors/selectors.js
UI commands   playwright/commands/ui/*.ui.commands.js     reusable workflow interactions
API commands  playwright/commands/api/*.api.commands.js    setup and cleanup
constraints   playwright/constants/{api,ui}/*.{api,ui}.constraints.js
registry      eslint-plugin-custom-rules/app-structure/workflows.json
```

NEST_DESCRIBE_PER_STEP — Nest exactly one top `describe` (Given) per file, then one `context` per workflow step (When), then `it` blocks (Then).
This shape lets the report read as the steps of the journey. A second top-level `describe` is a second scenario: give it its own spec file. `custom/enforce-single-describe` reports it, and an `it` outside a `context`.

RUN_FILE_IN_SERIAL_MODE — Call `describe.configure({ mode: 'serial' })` first inside the top `describe`.
Each step hands its state to the next, so the steps must run in order in one worker. A failed step stops the later ones, which is the true outcome of a broken journey.

SHARE_ONE_PAGE_PER_FILE — Declare `let page;`, create it in the top `before` from `browser.newPage()`, and close it in the top `after`.
The built-in `page` fixture is new for every test, so it cannot carry the session and cart from one step to the next.

SET_UP_IN_BEFORE_ALL — Set up in the top `before`: read users, run cleanup, create API data, open the page, and log in.
Each step's `before` performs the step's action. Setup inside `it` bodies hides preconditions among outcomes.

ONE_USER_ACTION_PER_CONTEXT — Perform each user action whose outcome is verified in the `before` of its own `context`, or in its `after` when the action leaves the page.
The `it` blocks then only assert what that action produced, so a failure names its action. Workflow steps with nothing to verify join the `before` of the step they lead into. Playwright runs no hook of a `context` whose tests are all skipped, so give each such context an `it` that runs. The cost is one context per verified action.

FORMAT_TITLES_AS_GIVEN_WHEN_THEN — Format titles in the three Given, When, and Then forms below.
A fixed form lets a reader find the precondition, step, and outcome without reading the code.

```
Flow.SubFlow: Given preconditions, created data
Flow.SubFlow.USER_ROLE: When condition
Flow.SubFlow.USER_ROLE: Then expected result
```

NAME_TITLE_SEGMENT_BY_SCOPE — Name an extra title segment after `Flow.SubFlow` only for a cross-functional or non-functional requirement, such as `Flow.SubFlow.Accessibility.USER_ROLE`.
The segment is optional, and Offline or Localization qualify even when they name a condition. Leave it out for a data state or a journey step, which the When text already names. A segment for them splits one flow into many report groups. The cost is a judgement on what counts as a requirement.

KEEP_TITLES_UNIQUE — Keep titles unique within a step and prefixed with their flow, with no parentheses or square brackets, stating value meaning over literal values.
Duplicate or literal titles make the report ambiguous.

STATE_REQUIREMENT_IN_TITLE — State the requirement in the Given/When/Then title, and use `req()` only to classify, link, and scope it.
A `note` that repeats the title drifts from it, so keep `note` for the intention or limit the title cannot carry.

STATE_INTENT_IN_NOTE — State the intention behind a block in the `req()` `note` when the title gives only its precondition and outcome.
Name the risk the block guards, the rule it protects, or what it deliberately does not prove. Without it a reviewer cannot tell whether a check still matters, or whether it proves less than it seems. Leave the note out when the outcome is self-evident, such as a visible menu. The cost is a note to keep true when the block changes.

SPECIFY_EDGE_CASES_NOW — Specify each valuable edge case as its own block now, and declare it with `it.skip` and a `req()` `note` naming the blocker when it cannot be automated yet.
The specs are the single source of truth for automated and manual checks, and the sign-off report lists every skipped check for manual validation. Use `bugs` when a product defect blocks the case, and `refs` for any other blocker. A case kept only in a ticket is lost. The cost is more pending checks in the report.

PICK_EDGE_CASES_BY_VALUE — Pick edge cases a user or the business could hit and notice, and leave out implementation details that no requirement asks for.
Value means a real role, account state, failure, or boundary that changes the outcome. A check on an incidental detail, such as a field order no client reads, breaks on harmless refactors and proves nothing. The cost is a judgement call that a reviewer may challenge.

SPLIT_CONTEXT_PER_USER_TYPE — Split a behaviour that runs a different code path per role or account type into one `context` per user type, registered in `playwright/constants/user-roles.js`.
The USER_ROLE segment of the title then names the path under test. One shared context proves only the path its user takes. The cost is a role entry and a test user per path.

RECORD_PATH_STATE — Record in the `req()` `preconditions` the account or data state that selects the code path under test.
Hidden state, such as a company setting, a feature flag, or data the user already has, decides which code runs. Without it a green run reads as proof for paths it never took. The cost is reading the app code to learn which state matters.

PROVE_PRESENCE_BEFORE_ABSENCE — Assert the element with `toBeVisible()` before the action that should remove it, then assert its absence with `toHaveCount(0)`.
An absence check alone passes when the element never rendered or the selector is wrong. The cost is one extra assertion before the action.

RECORD_FACTS_IN_REQ — Record requirement facts with `req({ p, preconditions, refs, bugs, note })` as the second argument, not in comments.
Inline `// P1`, `// TODO`, or ticket comments are invisible to the lint rule and the reports.

PLACE_REQ_ON_NEAREST_BLOCK — Place `req()` on the smallest block it is true for, and leave parent metadata off its children.
Use `it` for one outcome, a step `context` for one step, and the top `describe` for the whole journey.

CLEAN_UP_BY_PREFIX — Clean up through the API in the top hooks, or reset the app state where it has no API, as `headerComp__resetAppState` does.
Leftovers from crashed or earlier runs can make later specs pass falsely or fail at random.

ASSIGN_SOURCE_ID_ONCE — Assign a created ID once on its source example, and expose a getter on dependents.
Copied IDs fall out of step with the entity that was created.

KEEP_WORKFLOW_DATA_IN_EXAMPLES — Keep setup, execution, and verification values in the E2E examples file.
Values typed into the spec fork from the examples and hide what the journey verifies.

ALIGN_SETUP_WITH_ASSERTIONS — Align setup values with verification values by taking both from the same instance or the same command result.
Otherwise the assertion verifies a state the setup never produced.

REFERENCE_EXAMPLES_DIRECTLY — Reference `examples.group.instance` directly in commands and assertions, instead of local aliases.
Aliases make the asserted source harder to audit.

SOURCE_ASSERTED_VALUES — Source boundaries from constraints, displayed data from named examples, UI text from `l10n`, and theme colours from `colours`.
Inline literals are allowed only for attribute names, CSS property names, or structural states.

LOCATE_WITH_SELECTOR_VARIABLES — Locate elements with selector variables imported from `playwright/selectors/selectors.js`, never with literal CSS strings.
A literal breaks without warning when the selector changes.

ASSERT_WITH_WEB_FIRST_MATCHERS — Assert page state with retrying locator matchers, and await every Playwright call.
A value read once does not wait for the page, and a missing `await` lets the step silently not happen.

EXTRACT_REUSED_WORKFLOW_ACTIONS — Extract reused multi-step workflow actions into `<pageName>__<action>` or `<componentName>__<action>` commands named in business terms.
One-off `click()`, `fill()`, and simple assertions stay inline. The cost is a command file to maintain.

WAIT_ON_RESPONSE_OR_STATE — Wait for page data with `page.waitForResponse()` or a retrying matcher, never with `page.waitForTimeout()`.
A journey adds up every fixed wait, and each one is too short on a slow environment.

KEEP_TEST_BODIES_SHORT — Keep each `it` body near five lines, with one verified outcome.
A long body hides which outcome failed.

# Validation

WORKFLOW_SCOPE_CHECK — Confirm the spec spans several user steps or pages and reuses workflow state, or move it to `playwright/integration/ui/`.
STRUCTURE_CHECK — Verify the spec holds exactly one top `describe` and nests it, one `context` per step, and `it`, with serial mode configured first.
SHARED_PAGE_CHECK — Confirm the page is created in the top `before` and closed in the top `after`.
FLOW_CHECK — Confirm the steps follow the business order of the user journey.
SEGMENTATION_CHECK — Verify each `it` asserts exactly one outcome.
ONE_USER_ACTION_PER_CONTEXT_CHECK — Verify no `it` clicks, fills, or calls a command that performs a user action, and each verified action runs in the `before` or `after` of its own `context`.
TITLE_CHECK — Confirm every title is unique, flow-prefixed, and in Given/When/Then form.
CLEANUP_CHECK — Confirm the top hooks clean up or reset state and the spec passes when run alone.
ALIGNMENT_CHECK — Verify every assertion reads the same example instance or command result that the setup used.
SOURCE_CHECK — Confirm every asserted value resolves to a constraint, named example field, `l10n` key, or `colours` key, with no orphan literals.
SELECTOR_CHECK — Confirm every locator uses a selector variable and no literal CSS string remains.
REQ_METADATA_CHECK — Verify empty `req()` fields are omitted, links sit in `refs`, bugs in `bugs`, and `note` adds meaning beyond the title.
STATE_INTENT_IN_NOTE_CHECK — Confirm each block whose title gives only mechanics carries a `req()` `note` stating its intention.
SPECIFY_EDGE_CASES_NOW_CHECK — Confirm each valuable edge case of the requirement has a block, live or skipped with a `req()` `note` naming the blocker.
PICK_EDGE_CASES_BY_VALUE_CHECK — Confirm every edge case changes an outcome a user or the business could notice.
SPLIT_CONTEXT_PER_USER_TYPE_CHECK — Verify each role-dependent code path has its own `context` whose USER_ROLE is a `userRoles` key.
RECORD_PATH_STATE_CHECK — Confirm the state that selects the code path appears in the `req()` `preconditions`.
PROVE_PRESENCE_BEFORE_ABSENCE_CHECK — Verify every absence assertion that expects an action to remove an element follows a `toBeVisible()` assertion on that element.
