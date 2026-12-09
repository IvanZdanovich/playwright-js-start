---
paths:
  - 'playwright/integration/api/*.spec.js'
---

# Intent

Produce API specs that verify one endpoint's contract and lifecycle, sending only requests composed in the examples file.
When entries conflict or none applies, choose the form that keeps the request data in the example.

# Reasoning Principles

TAKE_CLIENT_FROM_FIXTURE — Take `apiRequest` and `apiToken` from the arguments of every `before` and `it`, and pass the client as the first command argument.
The worker owns the client. If you store it in a spec variable, it outlives its fixture and fails once the worker disposes it. The cost is repeating the argument list in each hook and test.

ORDER_WHENS_BY_DEPENDENCY — Order the `context` blocks so each When follows the one whose result it needs.
If a When depends on a hidden earlier step, the spec fails when that step is skipped or moved. The cost is a fixed order that a reader must follow.

MOVE_INSTANCE_THROUGH_LIFECYCLE — Move one named instance through create, read, update, partial update, and delete when the endpoint has that lifecycle.
If you use a new instance per step, the spec makes more calls and no longer proves the lifecycle. The cost is that a failed create blocks the later steps.

PASS_REQUEST_INSTANCE_UNCHANGED — Pass the composed request instance from the examples file to the command unchanged.
If you build request data in the spec with an object literal or a spread, it forks from the constraint-backed data. The cost is an examples entry for each request variant.

COMPARE_TO_EXPECTED_OBJECT — Compare a response part with many expected fields to one expected object from the example with `toMatchObject` or `toEqual`.
If you write one `expect` per field, the case hides under repetition, and the first failure stops the test before the others show. The cost is an expected object in the examples file.

FIND_LIST_ITEMS_BY_KEY — Find an item in a response list with `.find()` on its ID or name, unless the order is the behaviour under test.
If you read `body[0]`, the check breaks or reads the wrong item when the server changes its sort order. The cost is a longer lookup.

# Validation

TAKE_CLIENT_FROM_FIXTURE_CHECK — Confirm every hook and test that calls a command takes `apiRequest` from its arguments.
PASS_REQUEST_INSTANCE_UNCHANGED_CHECK — Confirm every command call passes a named example instance, with no object literal or spread built in the spec.
FIND_LIST_ITEMS_BY_KEY_CHECK — Confirm every array index on a response list belongs to an order assertion.
