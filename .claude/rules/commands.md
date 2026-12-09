---
paths:
  - 'playwright/commands/**/*.commands.js'
---

# Intent

Produce commands that live in their owner's file, take the client and one example, and return what the spec needs.
When entries conflict or none applies, choose the form that keeps data in the example and state in the spec.

# Reasoning Principles

CHOOSE_FILE_BY_OWNER — Choose the file by the page, component, or module where the command starts, even when another page's spec calls it.
A body shared by two or more pages moves to a domain file, and protocol-level helpers go to `common`. If you file a command by its caller, one page's actions scatter across files and get written twice. The cost is asking who owns each command.

```text
API page   playwright/commands/api/module-name.api.commands.js       one module
UI page    playwright/commands/ui/page-name.ui.commands.js           one page or component
domain     playwright/commands/ui/domain-name.ui.commands.js         one concept, several pages
common     playwright/commands/{api,ui}/common.{api,ui}.commands.js  protocol level, no domain owner
```

NAME_COMMAND_BY_OWNER — Name each exported command `<owner>__<action>`, with the prefix naming the owner file.
The lint rules check the name shape, but not that the prefix matches the file. If you give a command another page's prefix, a reader opens the wrong file to find it. The cost is a rename when a command moves.

NAME_OPERATIONS_PRECISELY — Name an API operation verb, then target, then qualifier, and end it with `__METHOD`, as `restfulBooker__createBooking__POST`.
Use CRUD verbs for CRUD endpoints and domain verbs, such as `bulkDelete`, otherwise. If you write a vague `update` for a move endpoint, the spec reader cannot tell what it does. The cost is a longer name.

NAME_UI_ACTIONS_BY_GESTURE — Name a UI command by the user gesture or check, then the element, as `selectSortOption` or `verifyCartBadge`.
Rename an existing command only with `scripts/rename-commands.js`, which updates every import and caller. If you name it `handle` or `process`, the spec stops saying what the user does. The cost is a longer name.

WRITE_COMMANDS_AS_FUNCTIONS — Write a command as a plain exported function, and add a fixture to `playwright/support/fixtures.js` only for setup, teardown, or a per-worker cache.
The two fixtures today are `apiRequest` and `apiToken`. If you make a command a fixture, a test must request it by name, and the reader cannot see where the value comes from. The cost is passing arguments by hand.

TAKE_CLIENT_FIRST — Take the object the command drives as the first parameter: `request` for API commands, `page` for UI commands.
The spec owns the client and the page. If a command reaches for a global one, it can drive another test's page or a disposed client. Following this costs nothing.

ACCEPT_WHOLE_EXAMPLE — Accept one example object after the client, as `(request, { token, bookingId, body, qs, restOptions })` or `(page, example)`, and destructure it inside.
The spec then reads as who sends which request. A UI command takes no user or token, because the spec already logged in. If you pick fields at the call, the spec and the command can disagree about the data. The cost is an example per call shape.

BUILD_REQUEST_INSIDE_COMMAND — Build the URL, headers, auth, and wire-format body inside the API command, and spread `restOptions` last.
Examples stay camelCase, and each field mapping lives in one place, as `mapBookingFields` does. A negative test passes a broken header through `restOptions`. If you spread `restOptions` earlier, the defaults overwrite the caller's override. The cost is a mapping function per resource.

RETURN_READ_RESPONSE — Return `{ status, headers, body }` from every API command through `readResponse` in `playwright/support/api-response.js`.
The body must be read while the request context is alive. If you return the raw response, reading the body later fails once the worker disposes the context. The cost is one wrapper call.

RETURN_RESULT_TO_SPEC — Return the value the spec needs next from a UI command, such as the products read from cards.
The spec then asserts or stores it. If a command pushes into an array the spec passed in, the reader cannot tell who owns the data. Following this costs nothing.

ASSERT_ONLY_IN_VERIFY_COMMANDS — Assert inside a command only when its name opens with `verify` or `validate`, using `expect` from `@playwright/test`.
The name tells the spec reader that the call is a check. If an action command asserts, a failure in setup reads like a failed requirement. The cost is a separate verify command when a check repeats.

LOCATE_WITH_SELECTOR_VARIABLES — Locate elements in UI commands with selector variables from `playwright/selectors/selectors.js`.
For a locator that depends on a value, add a selector function to `selectors.js`. If you write a literal CSS or attribute string, it breaks without warning when the markup changes. The cost is a selector entry for each element.

MATCH_TEXT_THROUGH_L10N — Match and choose visible labels through `l10n['key']` from `playwright/support/l10n.js`.
Load the `localization-testing` skill before adding a new key. If you write a literal label, the command breaks on the first language switch or copy change. The cost is a key for each label.

IMPORT_CONSTRAINT_VALUES — Import every boundary, status id, access level, or other value the product fixes from its constraint file.
If you copy a literal into the command, it stays when the product changes the value. The command then checks a rule the product no longer has. The cost is one import for each value.

# Validation

CHOOSE_FILE_BY_OWNER_CHECK — Confirm each command sits in the file of the page, component, module, or domain where it starts, or in `common`.
NAME_COMMAND_BY_OWNER_CHECK — Confirm each command's prefix matches its file, and only commands that send an HTTP request end in `__METHOD`.
TAKE_CLIENT_FIRST_CHECK — Confirm every API command takes `request` first and every UI command takes `page` first.
BUILD_REQUEST_INSIDE_COMMAND_CHECK — Confirm `...restOptions` is the last property of every fetch options object.
RETURN_READ_RESPONSE_CHECK — Confirm every API command returns the result of `readResponse`.
RETURN_RESULT_TO_SPEC_CHECK — Confirm no command writes into an array or object the spec passed in.
ASSERT_ONLY_IN_VERIFY_COMMANDS_CHECK — Confirm `expect` appears only in commands whose action opens with `verify` or `validate`.
LOCATE_WITH_SELECTOR_VARIABLES_CHECK — Confirm no UI command passes a string literal to `locator()`.
MATCH_TEXT_THROUGH_L10N_CHECK — Confirm no UI command compares or chooses a visible label by a literal string.
IMPORT_CONSTRAINT_VALUES_CHECK — Confirm no command holds a literal boundary, status id, or access level that a constraint owns.
LINT_CHECK — Run `npm run lint` and confirm `custom/verify-api-command-naming`, `custom/verify-ui-command-naming`, and `playwright/no-wait-for-timeout` report nothing.
