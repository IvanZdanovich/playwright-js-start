---
paths:
  - 'playwright/integration/**/*.spec.js'
  - 'playwright/e2e/**/*.spec.js'
---

# Intent

Produce specs whose titles state the requirement and whose every value traces to a constraint or a named example.
When entries conflict or none applies, choose the form the sign-off report and the lint rules can read.

# Reasoning Principles

PLACE_SPEC_BY_SCOPE — Place an endpoint contract in `playwright/integration/api/`, one page or component in `playwright/integration/ui/`, and a journey across pages in `playwright/e2e/ui/`.
`custom/verify-spec-file-paths` checks the folder and the extension, but not the scope. If you put a journey in an integration spec, a failure no longer names the page that broke. The cost is a second spec when one requirement spans two scopes.

CALL_SERIAL_MODE_FIRST — Call `describe.configure({ mode: 'serial' })` as the first line inside the top `describe`.
Each When builds on the state and IDs the one before it left. If you leave it out, a failure restarts the worker, the top `before` runs again, and later Whens run without the earlier state. The cost is that the sign-off report shows the rest of the file as not executed.

KEEP_IT_TO_ASSERTIONS — Keep each `it` body to the assertions of one outcome, with the request or user action in the `before` of its `context`.
A failure then names one outcome of one action. If you act inside an `it`, the next `it` repeats the action or depends on the order of the `it` blocks. Playwright runs no hook of a `context` whose tests are all skipped, so give such a context an `it` that runs. The cost is one `context` per action.

WRITE_TITLE_AS_REQUIREMENT — Write each title as the requirement in words of meaning, such as `at max length`, rather than the literal value.
The lint rules check the Given, When, and Then form, but not what the words say. If you put `255 characters` in a title, it goes stale when the constraint changes. The cost is a title that does not show the exact value.

MATCH_ASSERTIONS_TO_TITLE — Match each `it` assertion to everything its title claims.
The title is what the sign-off report lists as verified. If you assert less than the title says, the report shows a requirement as proven that no check proves. The cost is a second `it` when one title claims two outcomes.

STATE_INTENT_IN_NOTE — State in the `req()` `note` only what the title cannot carry: the risk guarded, the rule protected, or what the block does not prove.
If you leave the note out, a reviewer cannot tell whether a check still matters. If you repeat the title in it, the note drifts from the title. Leave it out when the outcome is self-evident. The cost is a note to keep true when the block changes.

SPECIFY_EDGE_CASES_NOW — Specify each valuable edge case as its own block now, as `it.skip` with a `req()` `note` naming the blocker when it cannot run yet.
The sign-off report lists every skipped check for manual validation. Put a product defect in `bugs` and any other blocker in `refs`. If you keep the case only in a ticket, it is lost. The cost is more pending checks in the report.

PICK_EDGE_CASES_BY_VALUE — Pick edge cases a user or the business could hit and notice, such as a real role, account state, failure, or boundary.
If you check an incidental detail, such as a field order no client reads, the check breaks on harmless refactors and proves nothing. Leave out placeholders for UI the page does not have. The cost is a judgement a reviewer may challenge.

RECORD_PATH_STATE — Record in `req()` `preconditions` the account or data state that selects the code path under test.
A company setting, a feature flag, or data the user already has decides which code runs. If you leave it out, a green run reads as proof for paths it never took. The cost is reading the app code to learn which state matters.

PLACE_REQ_ON_NEAREST_BLOCK — Place `req()` on the smallest block it is true for: `it` for one outcome, `context` for one action, the top `describe` for the file.
If you put metadata on a parent that holds only for one child, the report shows it on every child. Following this costs nothing.

CLEAN_UP_BY_NAME_PREFIX — Clean up by the examples file's `namePrefix` through the API in the top `before` and `after`.
Every created record's name starts with that prefix. Where the app has no API, reset its state instead, as `headerComp__resetAppState` does. If you clean up only by the IDs this run created, leftovers from a crashed run make later specs pass falsely or fail at random. The cost is a bulk-delete command per module.

ASSIGN_SOURCE_ID_ONCE — Assign a created ID once to the source example, as `examples.group.source.id = response.body.id`, and let dependents read it through their getter.
If you copy the ID into a second instance, that copy falls out of step when the entity is created again. The cost is a getter on each dependent instance.

TAKE_VALUES_FROM_SOURCES — Take every value the spec types, sends, or asserts from a constraint, a named example read as `examples.group.instance`, `l10n`, or `colours`.
Literals may stay only for attribute, property, or header names and structural states. If you type a value into the spec or read it through a local alias, it drifts from its source. It also hides which rule the spec checks. The cost is an examples entry for each value.

ASSERT_ON_SETUP_SOURCE — Assert against the same example instance or command result that the setup used.
If you build the expected value from a different source, the assertion checks a state the setup never produced. It can then pass on a defect. Following this costs nothing.

EXTRACT_REPEATED_SEQUENCES — Extract a multi-step sequence or a multi-assertion check into a command only once a second spec needs it.
A single `click()`, `fill()`, or one-line assertion stays inline. If you wrap one action in a command, the reader learns a new name and no duplication goes away. The cost is a command file to maintain once you extract.

# Validation

PLACE_SPEC_BY_SCOPE_CHECK — Confirm an integration spec drives one endpoint, page, or component, and every journey across pages sits in `playwright/e2e/ui/`.
CALL_SERIAL_MODE_FIRST_CHECK — Confirm `describe.configure({ mode: 'serial' })` is the first statement inside the top `describe`.
KEEP_IT_TO_ASSERTIONS_CHECK — Confirm no `it` sends a request, clicks, fills, or calls a command that acts, and each `it` asserts one outcome.
WRITE_TITLE_AS_REQUIREMENT_CHECK — Confirm no title holds a literal boundary value, length, or price.
STATE_INTENT_IN_NOTE_CHECK — Confirm no `note` repeats its block's title.
SPECIFY_EDGE_CASES_NOW_CHECK — Confirm every `it.skip` carries a `req()` `note` naming its blocker, with `bugs` or `refs`.
RECORD_PATH_STATE_CHECK — Confirm a block whose outcome depends on account or data state lists that state in `preconditions`.
CLEAN_UP_BY_NAME_PREFIX_CHECK — Confirm the top `before` and `after` both clean up or reset state, and the spec passes when run alone.
ASSIGN_SOURCE_ID_ONCE_CHECK — Confirm each runtime ID is assigned once, and every other reader uses a getter.
TAKE_VALUES_FROM_SOURCES_CHECK — Confirm every typed, sent, or asserted value resolves to a constraint, a named example field, an `l10n` key, or a `colours` key.
LINT_CHECK — Run `npm run lint` and confirm no `custom/*` or `playwright/*` rule reports the spec.
