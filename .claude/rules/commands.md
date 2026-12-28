---
paths:
  - 'playwright/commands/**/*.commands.js'
---

# Intent

Produce commands that live in their owner's file, take the client and one example, and return what the spec needs.
When entries conflict or none applies, choose the form that keeps data in the example and state in the spec.

# Reasoning Principles

COMMAND_FILE_OF_PAGE_OR_MODULE_WHERE_ACTION_STARTS — Even when another page's spec calls it; a body two pages share moves to a domain file.
Wrong: file a command by its caller. One page's actions scatter across files and get written twice.
Check: each command sits in the file of its page, component, module, or domain, or in `common`.

```text
API page   playwright/commands/api/module-name.api.commands.js       one module
UI page    playwright/commands/ui/page-name.ui.commands.js           one page or component
domain     playwright/commands/ui/domain-name.ui.commands.js         one concept, several pages
common     playwright/commands/{api,ui}/common.{api,ui}.commands.js  protocol level, no domain owner
```

COMMAND_NAME_OWNER_DOUBLE_UNDERSCORE_ACTION — The prefix names the owner file; lint checks only the shape.
Wrong: give a command another page's prefix. The reader opens the wrong file to find it.
Check: each command's prefix matches its file.

API_COMMAND_VERB_TARGET_QUALIFIER_THEN__METHOD — For example `restfulBooker__createBooking__POST`; use domain verbs such as `bulkDelete` outside plain create, read, update, and delete.
Wrong: write `update` for a move endpoint. The spec reader cannot tell what it does.
Check: only commands that send an HTTP request end in `__METHOD`, and the verb names the operation.

UI_COMMAND_GESTURE_OR_CHECK_THEN_ELEMENT — For example `selectSortOption` or `verifyCartBadge`.
Wrong: name it `handle` or `process`. The spec stops saying what the user does.
Check: each UI command name opens with a gesture or a check.

COMMAND_RENAMED_ONLY_BY_SCRIPTS_RENAME_COMMANDS_JS — `scripts/rename-commands.js` updates the callers and the docs with the command.
Wrong: rename by hand. A caller or a guidance file keeps the old name.
Check: a search for the old name finds nothing.

COMMAND_IS_EXPORTED_FUNCTION_FIXTURE_ONLY_FOR_SETUP — Fixtures in `playwright/support/fixtures.js` serve setup, teardown, or a per-worker cache; today `apiRequest` and `apiToken`.
Wrong: make a command a fixture. The reader cannot see where the value comes from.
Check: each new fixture sets up, tears down, or caches something.

FIRST_PARAMETER_REQUEST_FOR_API_PAGE_FOR_UI — The spec owns the client and the page.
Wrong: reach for a global client. The command can drive another test's page or a disposed client.
Check: every API command takes `request` first, and every UI command takes `page` first.

ONE_EXAMPLE_OBJECT_AFTER_CLIENT_DESTRUCTURED_INSIDE — Write `(request, { token, bookingId, body, qs, restOptions })` or `(page, example)`.
Wrong: pick fields at the call. The spec and the command can disagree about the data.
Check: no command takes two example fields as separate parameters.

UI_COMMAND_TAKES_NO_USER_OR_TOKEN — The spec has already logged in.
Wrong: pass a user to a page command. The command and the session can disagree about who acts.
Check: no UI command outside the login page takes credentials.

URL_HEADERS_BODY_BUILT_IN_COMMAND_RESTOPTIONS_LAST — Each field mapping lives in one place, as in `mapBookingFields`, so examples stay camelCase.
Wrong: spread `restOptions` earlier. The defaults overwrite the broken header a negative test passes.
Check: `...restOptions` is the last property of every fetch options object.

API_COMMAND_RETURNS_READRESPONSE_STATUS_HEADERS_BODY — `readResponse` in `playwright/support/api-response.js` reads the body while the request context is alive.
Wrong: return the raw response. Reading its body fails once the worker disposes the context.
Check: every API command returns the result of `readResponse`.

EXPECT_ONLY_IN_COMMANDS_NAMED_VERIFY_OR_VALIDATE — The name tells the spec reader that the call is a check.
Wrong: assert inside an action command. A failure in setup reads like a failed requirement.
Check: `expect` appears only in commands whose action opens with `verify` or `validate`.

UI_LOCATOR_FROM_SELECTORS_JS_NEVER_STRING_LITERAL — For a locator that depends on a value, add a selector function to `playwright/selectors/selectors.js`.
Wrong: write a literal CSS or attribute string. It breaks without warning when the markup changes.
Check: no UI command passes a string literal to `locator()`.

VISIBLE_LABEL_MATCHED_BY_IMPORTED_L10N_KEY — Import `l10n` from `playwright/support/l10n.js`, and load the `localization-testing` skill before you add a key.
Wrong: write a literal label. The command breaks on the first language switch or copy change.
Check: no UI command compares or chooses a visible label by a literal string.

UI_COMMAND_RETURNS_VALUE_NEVER_FILLS_SPEC_ARRAY — For example, return the products read from the cards.
Wrong: push into an array the spec passed in. The reader cannot tell who owns the data.
Check: no command writes into an array or object the spec passed in.

STATUS_ID_ACCESS_LEVEL_BOUNDARY_FROM_CONSTRAINT_FILE — This covers every value the product fixes.
Wrong: copy the literal. It stays when the product changes, and the command checks a rule that is gone.
Check: no command holds a literal that a constraint owns.

# Validation

POINT_CHECKS_PASS_CHECK — Confirm the `Check:` line of every point above passes for each changed command.
LINT_CHECK — Run `npm run lint` and confirm `custom/verify-api-command-naming`, `custom/verify-ui-command-naming`, and `playwright/no-wait-for-timeout` report nothing.
