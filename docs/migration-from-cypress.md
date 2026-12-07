# Migration from cypress-start

This framework is a port of cypress-start (`main` at commit f6006bb, version 2.10.0) to Playwright, brought up to date
with version 2.10.1 (commit b692fee). Read this page to
map a Cypress habit to its Playwright form, or to learn why a piece of the source was changed or removed.

## What carried over unchanged

- The Constraints → Examples → Specs method, file layout, and naming (`cypress/` became `playwright/`).
- All 225 tests (now in 6 spec files): 309 Given/When/Then titles, identical in text and order, and all 35 `req` metadata blocks.
- Constraints, examples, selectors, locale and theme files, and the bug log.
- The custom ESLint plugin (15 rules, plus `enforce-single-describe` and `enforce-block-keywords`), the l10n and colours CLIs, coverage gap analysis, the flaky ledger format, the
  sign-off report and its template, and the pre-commit hook with ratio thresholds.
- 7 path-scoped rules and 12 skills in `.claude/`. Five skills (agent, rule, skill, and documentation authoring, and
  functional JavaScript) are copied word for word.

## Decisions

- **Serial specs with one shared page.** Cypress kept state between `it` blocks with `testIsolation: false`. Here each
  spec calls `describe.configure({ mode: 'serial' })` and opens one page in the top `before`. Trade-off:
  after a failure Playwright skips the rest of the file. The sign-off report shows the skipped checks as `Not Executed`.
- **No retries.** As in the Cypress source, CI does not retry: a failure fails the run and reaches the flaky ledger,
  which detects flakiness across runs. A passing retry would turn the run green and hide the failure.
- **Mocha keywords over Playwright's.** `describe`, `context`, `it`, `before`, and `after` are exported from
  `playwright/support/fixtures.js` as Playwright's `test.describe`, `test`, `test.beforeAll`, and `test.afterAll`, so
  specs keep the Cypress shape and each keyword names its Given/When/Then level. `custom/enforce-block-keywords`
  rewrites Playwright's spelling and a keyword at the wrong depth.
- **Imports instead of globals.** Selectors, `l10n`, `colours`, urls, user roles, and commands are imported by name, so
  ESLint's `no-undef` works and an editor resolves every name. Specs take the keywords and shared helpers from one
  `playwright/support/index.js` import; examples and constraints keep their own imports to show where values come
  from.
- **Commands are exported functions** with the same `<owner>__<action>` names. They take `page` or `request` first.
- **Two fixtures only**, both worker-scoped, in `playwright/support/fixtures.js`: `apiRequest` and `apiToken(role)`.
  A fixture is used only for a resource with setup, teardown, or a per-worker cache.
- **`req()` writes Playwright annotations.** The fields are unchanged; the reports read them from the JSON report.
- **No login setup project.** The specs never used the source's session command; SauceDemo has no API and answers
  interior routes with 404, so every UI spec logs in through the page in its top `before`.
- **No active-map copy step.** `playwright/support/l10n.js` and `colours.js` load the file selected by `LANGUAGE` or
  `COLOUR_THEME` at worker start and throw on an unknown key.

## Concept mapping

```text
describe(t, { testIsolation: false })   describe(t) + describe.configure({ mode: 'serial' }) + shared page
context(t) / it(t) / it.skip(t)         unchanged, imported from playwright/support
before / after                          unchanged (worker fixtures only: browser, apiRequest, apiToken)
it(t, { req: {...} }, fn)               it(t, req({...}), fn)
Cypress.Commands.add('a__b', fn)        export async function a__b(page, example) { ... }
cy.request(...) + failOnStatusCode      request.fetch(...) never throws on 4xx/5xx; assert response.status first
cy.session                              apiToken fixture (per worker); UI login in before
cy.get(s).should('have.text', x)        await expect(page.locator(s)).toHaveText(x)
should('contain' / 'not.exist')         toContainText / toHaveCount(0)
have.css / have.attr / have.value       toHaveCSS / toHaveAttribute / toHaveValue
cy.url().should('eq', u)                await expect(page).toHaveURL(u)
.each / .within / .eq(i)                locator.all() / parent.locator(child) / .nth(i)
cy.intercept + cy.wait('@a')            page.waitForResponse(...) started before the click
Cypress.expose('baseUrl')               config/environments.js + use.baseURL
defaultCommandTimeout etc.              use.actionTimeout / use.navigationTimeout / expect.timeout
SPEC_PATTERN                            --project=integration-api | integration-ui | e2e-ui
parallel runner script + Xvfb           Playwright workers in one container (--shard only for large suites)
mochawesome JSON                        json reporter (reports/results.json)
screenshot renaming                     per-test test-results/ folders and report attachments
mobile-viewports.json                   Playwright devices
eslint-plugin-cypress, chai-friendly    eslint-plugin-playwright
```

## Defects found in the source, and their guards

Each item was verified on the source `main` and fixed in the port. The guard keeps it from coming back.

- **Guidance named things the code did not have**: globals and commands copied from another product, a wrong url-file
  path, `npm run validate`, and a coverage script under the wrong name. Guard: `npm run validate`
  (`scripts/validate-guidance.js`), run by the pre-commit hook. It checks every cited path, npm script, command, and
  rule glob.
- **A rule and a skill disagreed** on freezing constraint objects. Settled on the code's practice: freeze grouped
  exports.
- **A rule described a parameter order the code did not use.** The rule now describes the code: one example request
  object after the client.
- **The unused-examples lint rule never ran**: its gate pointed at a removed folder. Fixed, and proven failing in
  `eslint-plugin-custom-rules/__tests__/rules.test.js`.
- **Spec rules had no file scope.** They fired on any call named `it`/`test`. In Playwright that includes `node:test`
  suites, and `eslint --fix` rewrote CLI test titles. Rules now run only on `playwright/{integration,e2e}/**/*.spec.js`,
  and a rule test proves a `node:test` file is left alone.
- **No lint rule had a test.** Every custom rule now has a case that must fail (`npm run test:rules`).
- **Typed l10n and colour keys were said to fail loudly, but `checkJs` was off.** The loaders now throw on an unknown key.
- **The duplicate-titles rule was documented as suite-wide but checks one file.** The docs now say per file.
- **A command pushed into an array owned by the spec.** The command now returns the collected products.
- **The inventory spec had two top-level describes**, against its own one-describe-per-file rule. The Header scenario
  now lives in `playwright/integration/ui/inventory-page.header.ui.spec.js`, with unchanged titles. Guard:
  `custom/enforce-single-describe`.
- **A typo in eight API command names** (a doubled "l"). Fixed in the port.
- **Accidental complexity**: a 594-line parallel runner, screenshot renaming, session caching, and two environment
  config files. Replaced by Playwright features.

## Scaffolder

`bin/playwright-start.js` is the port of `create-cypress-start` with its tests (`node --test 'bin/__tests__/*.test.js'` in the template repository). The template
URL variable is `PLAYWRIGHT_START_TEMPLATE_URL`, and the manifest file is `.playwright-start-manifest.json`. Unlike
the source, Specific files mode has a Core Framework module, and the modules together own every template file, script,
and dependency, so selecting all of them equals Full setup.

## Synced from cypress-start 2.10.1

Most of 2.10.1 brought fixes from this port back to the source. These parts were new and are ported:

- Flaky analysis: a suppressed failure still counts as failed in the pass rates, Run History notes how many failures are
  suppressed, and removing a suppression shows the latest failure from the ledger. The suppression scripts moved under
  `report:flaky:*`; the CLI removes the old names from a project when they still hold the template's command.
- Pre-commit check: a partially staged file is linted as it will be committed and is not auto-fixed, and cross-file
  rules read the git index (`useStagedSnapshot` in `eslint-plugin-custom-rules/_scan-cache.js`).
- Sign-off report: the file is named after the run it describes, and a spec's priority comes from each check's merged
  `req()` metadata.
- Guidance: new entries in the spec, examples, and commands rules (state the intention in `note`, specify edge cases
  now, one user action per `context`, title segments by scope, one `context` per user type, prove presence before
  absence, import business values, draw random values from constraint edges). The define-constraints and
  define-examples skills were removed, as upstream did, because the path-scoped rules carry the same guidance.
- Docs: the method guide and the comparison with RM tools were rewritten for newcomers.

Not ported from 2.10.1: the screenshot matching for failed Cypress hooks (Playwright attaches screenshots to the test
result), and the advice to give an action-only `context` a skipped `it`. Playwright runs no hook of a group whose tests
are all skipped, so the rules here ask for an `it` that runs.

## Test dashboard (cypress-start 3.0.0)

The dashboard was built in cypress-start (branches `feature/update-2.10.2` and `feature/update-3.0.0`) and ported here unchanged except for one
constant: `LOCAL_RUN` in `scripts/dashboard/model.js` names the local results (`reports/results.json` and its
attached screenshots here, the mochawesome reports there). The page, server, actions, and static build are identical,
and the shared modules it introduced (`scripts/ledger-lib.js`, `scripts/flaky-suppressions-lib.js`, and the exports of
the coverage and sign-off scripts) were applied as the same patch. See [Test dashboard](dashboard.md).

The report template now uses the Playwright logo and palette (`scripts/report-template/logo.png` and `tokens.css`).
Before 2.0.0 it still showed the Cypress logo and colours, which the sign-off report and the dashboard both inherited.

The dashboard's second round (retries, error groups, new failures, spec durations, the job summary, ticket links,
auto-refresh, and dated bug references) is shared the same way: `insights.js`, `references.js`, `summary.js`, and
`config.json` in `scripts/dashboard/` are identical in both repositories. Only the retry source differs. Cypress needs
`setupRetryRecording` in its config because mochawesome hides a retried pass; here the collector reads the attempts
from the Playwright JSON report (`attempts` in `scripts/playwright-report-lib.js`).

The third round (suppressions in `req`, the bug references check, saved local runs, the plan by spec file, the tab
order, and the dark theme) is shared the same way. The libraries `spec-suppressions-lib.js`, `bug-references-lib.js`,
and `local-runs-lib.js` detect the framework by the `playwright/` folder:

- A suppression is `req({ bugs, suppressed })` here and `{ req: { bugs, suppressed } }` there. The editor adds the `req`
  import to a spec's `../../support` import when needed, and `req()` stores it as one `suppressed` annotation.
- Local runs are saved by `scripts/local-run-reporter.js`, the last reporter in `playwright.config.js`, into
  `reports/local-runs/`. Cypress saves them from its `after:run` hook and from the parallel runner.
- Excluded CI runs moved from `scripts/flaky-suppressions.json` to `scripts/excluded-runs.json` in both repositories,
  and the one-time `npm run report:flaky:migrate` moves an older file's contents, then removes itself (the CLI runs it on setup and update). Here the old file held two Twitter
  test suppressions under BUG-FOOTER-001 and no excluded runs; it was deleted with that bug, since the tests pass.
- The bug log lost BUG-FOOTER-001 (the Twitter link now points to x.com) and BUG-FOOTER-004 (closed). BUG-CART-001 is
  now linked from the empty-cart Checkout test in `playwright/integration/ui/cart-page.ui.spec.js`.

## Not ported

- The parallel-runner module of the scaffolder. Playwright workers and shards replace it; the CLI offers a small
  guidance-check module instead.
- Electron as a browser choice. `BROWSER` accepts chromium, chrome, edge, firefox, and webkit.
