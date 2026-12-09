---
paths:
  - 'playwright/integration/api/*.spec.js'
---

# Intent

Produce API specs that verify one endpoint's contract and lifecycle, with titles that state the requirement and every value traced to a constraint or a named example.
When entries conflict or none applies, choose the form that keeps the request data in the example and that the sign-off report and the lint rules can read.

# Reasoning Principles

PLACE_SPEC_BY_SCOPE — Place one endpoint's contract in `playwright/integration/api/`, and a journey across pages in `playwright/e2e/ui/`.
`custom/verify-spec-file-paths` checks the folder and the extension, but not the scope. If you chain several endpoints into a journey here, a failure no longer names the endpoint that broke. The cost is a second spec when one requirement spans two scopes.

CALL_SERIAL_MODE_FIRST — Call `describe.configure({ mode: 'serial' })` as the first line inside the top `describe`.
Each When builds on the state and IDs the one before it left. If you leave it out, a failure restarts the worker, the top `before` runs again, and later Whens run without the earlier state. The cost is that the sign-off report shows the rest of the file as not executed.

TAKE_CLIENT_FROM_FIXTURE — Take `apiRequest` and `apiToken` from the arguments of every `before` and `it`, and pass the client as the first command argument.
The worker owns the client. If you store it in a spec variable, it outlives its fixture and fails once the worker disposes it. The cost is repeating the argument list in each hook and test.

KEEP_IT_TO_ASSERTIONS — Keep each `it` body to the assertions of one outcome, with the request in the `before` of its `context`.
A failure then names one outcome of one request. If you send a request inside an `it`, the next `it` repeats it or depends on the order of the `it` blocks. Playwright runs no hook of a `context` whose tests are all skipped, so give such a context an `it` that runs. The cost is one `context` per request.

ORDER_WHENS_BY_DEPENDENCY — Order the `context` blocks so each When follows the one whose result it needs.
If a When depends on a hidden earlier step, the spec fails when that step is skipped or moved. The cost is a fixed order that a reader must follow.

MOVE_INSTANCE_THROUGH_LIFECYCLE — Move one named instance through create, read, update, partial update, and delete when the endpoint has that lifecycle.
If you use a new instance per step, the spec makes more calls and no longer proves the lifecycle. The cost is that a failed create blocks the later steps.

WRITE_TITLE_AS_REQUIREMENT — Write each title as the requirement in words of meaning, such as `at max length`, rather than the literal value.
The lint rules check the Given, When, and Then form, but not what the words say. If you put `255 characters` in a title, it goes stale when the constraint changes. The cost is a title that does not show the exact value.

MATCH_ASSERTIONS_TO_TITLE — Match each `it` assertion to everything its title claims.
The title is what the sign-off report lists as verified. If you assert less than the title says, the report shows a requirement as proven that no check proves. The cost is a second `it` when one title claims two outcomes.

ASSERT_STATUS_FIRST — Assert `response.status` as the first expectation of every response the spec verifies.
API commands never throw on a 4xx or 5xx response. If you check fields first, an error body with similar fields can pass, or fail with a message that hides the real cause. The cost is one line per block.

COMPARE_TO_EXPECTED_OBJECT — Compare a response part with many expected fields to one expected object from the example with `toMatchObject` or `toEqual`.
If you write one `expect` per field, the case hides under repetition, and the first failure stops the test before the others show. The cost is an expected object in the examples file.

FIND_LIST_ITEMS_BY_KEY — Find an item in a response list with `.find()` on its ID or name, unless the order is the behaviour under test.
If you read `body[0]`, the check breaks or reads the wrong item when the server changes its sort order. The cost is a longer lookup.

PASS_REQUEST_INSTANCE_UNCHANGED — Pass the composed request instance from the examples file to the command unchanged.
If you build request data in the spec with an object literal or a spread, it forks from the constraint-backed data. The cost is an examples entry for each request variant.

TAKE_VALUES_FROM_SOURCES — Take every value the spec sends or asserts from a constraint, a named example read as `examples.group.instance`, or `l10n`.
Literals may stay only for property or header names and structural states. If you type a value into the spec or read it through a local alias, it drifts from its source. It also hides which rule the spec checks. The cost is an examples entry for each value.

ASSERT_ON_SETUP_SOURCE — Assert against the same example instance or command result that the setup used.
If you build the expected value from a different source, the assertion checks a state the setup never produced. It can then pass on a defect. Following this costs nothing.

ASSIGN_SOURCE_ID_ONCE — Assign a created ID once to the source example, as `examples.group.source.id = response.body.id`, and let dependents read it through their getter.
If you copy the ID into a second instance, that copy falls out of step when the entity is created again. The cost is a getter on each dependent instance.

CLEAN_UP_BY_NAME_PREFIX — Clean up by the examples file's `namePrefix` through the API in the top `before` and `after`.
Every created record's name starts with that prefix. If you clean up only by the IDs this run created, leftovers from a crashed run make later specs pass falsely or fail at random. The cost is a bulk-delete command per module.

PICK_EDGE_CASES_BY_VALUE — Pick edge cases a client or the business could hit and notice, such as a real role, account state, failure, or boundary.
If you check an incidental detail, such as a field order no client reads, the check breaks on harmless refactors and proves nothing. The cost is a judgement a reviewer may challenge.

SPECIFY_EDGE_CASES_NOW — Specify each valuable edge case as its own block now, as `it.skip` with a `req()` `note` naming the blocker when it cannot run yet.
The sign-off report lists every skipped check for manual validation. Put a product defect in `bugs` and any other blocker in `refs`. If you keep the case only in a ticket, it is lost. The cost is more pending checks in the report.

STATE_INTENT_IN_NOTE — State in the `req()` `note` only what the title cannot carry: the risk guarded, the rule protected, or what the block does not prove.
If you leave the note out, a reviewer cannot tell whether a check still matters. If you repeat the title in it, the note drifts from the title. Leave it out when the outcome is self-evident. The cost is a note to keep true when the block changes.

RECORD_PATH_STATE — Record in `req()` `preconditions` the account or data state that selects the code path under test.
A company setting, a feature flag, or data the user already has decides which code runs. If you leave it out, a green run reads as proof for paths it never took. The cost is reading the app code to learn which state matters.

PLACE_REQ_ON_NEAREST_BLOCK — Place `req()` on the smallest block it is true for: `it` for one outcome, `context` for one request, the top `describe` for the file.
If you put metadata on a parent that holds only for one child, the report shows it on every child. Following this costs nothing.

# Validation

PLACE_SPEC_BY_SCOPE_CHECK — Confirm the spec drives one endpoint, and no journey across pages sits in it.
CALL_SERIAL_MODE_FIRST_CHECK — Confirm `describe.configure({ mode: 'serial' })` is the first statement inside the top `describe`.
TAKE_CLIENT_FROM_FIXTURE_CHECK — Confirm every hook and test that calls a command takes `apiRequest` from its arguments.
KEEP_IT_TO_ASSERTIONS_CHECK — Confirm no `it` sends a request or calls a command that acts, and each `it` asserts one outcome.
WRITE_TITLE_AS_REQUIREMENT_CHECK — Confirm no title holds a literal boundary value, length, or price.
ASSERT_STATUS_FIRST_CHECK — Confirm every verified response asserts `response.status` before any other expectation.
FIND_LIST_ITEMS_BY_KEY_CHECK — Confirm every array index on a response list belongs to an order assertion.
PASS_REQUEST_INSTANCE_UNCHANGED_CHECK — Confirm every command call passes a named example instance, with no object literal or spread built in the spec.
TAKE_VALUES_FROM_SOURCES_CHECK — Confirm every sent or asserted value resolves to a constraint, a named example field, or an `l10n` key.
ASSIGN_SOURCE_ID_ONCE_CHECK — Confirm each runtime ID is assigned once, and every other reader uses a getter.
CLEAN_UP_BY_NAME_PREFIX_CHECK — Confirm the top `before` and `after` both clean up by name prefix, and the spec passes when run alone.
SPECIFY_EDGE_CASES_NOW_CHECK — Confirm every `it.skip` carries a `req()` `note` naming its blocker, with `bugs` or `refs`.
STATE_INTENT_IN_NOTE_CHECK — Confirm no `note` repeats its block's title.
RECORD_PATH_STATE_CHECK — Confirm a block whose outcome depends on account or data state lists that state in `preconditions`.
LINT_CHECK — Run `npm run lint` and confirm no `custom/*` or `playwright/*` rule reports the spec.
