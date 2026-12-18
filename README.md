# Playwright Testing Framework

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/IvanZdanovich/playwright-js-start/main/assets/playwright-logo-dark.png">
    <img alt="Playwright logo" src="https://raw.githubusercontent.com/IvanZdanovich/playwright-js-start/main/assets/playwright-logo-light.png" width="300">
  </picture>
</p>

A Playwright starter built on the Constraints → Examples → Specs approach: every requirement is an executable
Given/When/Then spec whose asserted values trace back to one named constraint. It is a port of
[cypress-start](https://github.com/IvanZdanovich/cypress-start).

## Quick Start

Prerequisites: Node.js 26.15.1 or newer, npm, Git.

### Create a project with the CLI

```bash
npx playwright-js-start my-project
```

- **Full setup** clones the template, starts a fresh git history, seeds `dev-users.json` and `qa-users.json` from the
  example, and runs `npm install`.
- **Specific files** copies only the modules you select (core framework, ESLint rules, docs, Claude skills, guidance
  check, GitHub workflows, test reports, Docker) into a new or existing folder. A module's prerequisites are added for
  you: most need the core framework, unless the folder already has a `playwright/` suite. Scripts and dependencies are
  merged into `package.json`, keeping any script name the project already uses; with the core framework, credentials
  are seeded and the template's ignore rules are appended to `.gitignore`. Selecting every module equals Full setup.
  Answers can be piped, for example `printf '2\ny\nn\n…' | npx playwright-js-start .`.
- **Update** in an existing project applies the latest template, removes files the template dropped, and keeps your
  credentials and project data files. A `.playwright-start-manifest.json` file records what the template installed.
  Template scripts in `package.json` are refreshed too, so give your own variant of `test` or `lint` its own name.

Set `PLAYWRIGHT_START_TEMPLATE_URL` to scaffold from a fork or a local clone. In the template repository the CLI lives
in `bin/` and its tests run with `node --test 'bin/__tests__/*.test.js'`; scaffolded projects do not include it.

### Clone directly

```bash
npm install
npx playwright install --with-deps chromium
cp playwright/sensitive-data/env-users.example.json playwright/sensitive-data/dev-users.json
npm test
```

`npm install` also installs the pre-commit hook (`npm run hooks:setup` installs it again).

## Overview

The framework includes example tests for two public demo applications:

- Integration and E2E UI tests for the [Swag Labs demo application](https://www.saucedemo.com/).
- Integration API tests for the [Restful Booker API playground](https://restful-booker.herokuapp.com/apidoc/).

The whole suite, 225 checks across UI and API, runs in about 13 seconds on 8 workers (recorded at real speed):

![Playwright run of the example suite](https://raw.githubusercontent.com/IvanZdanovich/playwright-js-start/main/assets/execution-example.gif)

## See It in Action

The **test dashboard** (`npm run dashboard`) puts CI health, flaky tests, saved local runs, and the work plan on one
page, in light and dark themes ([docs](docs/dashboard.md)).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/IvanZdanovich/playwright-js-start/main/assets/dashboard-overview-dark.png">
  <img alt="Dashboard overview: pass rates, flaky result rate, latest CI and local runs, coverage, and open bugs" src="https://raw.githubusercontent.com/IvanZdanovich/playwright-js-start/main/assets/dashboard-overview-light.png">
</picture>

<table>
  <tr>
    <th>Flaky tests: fail rate, history, errors, and suppression</th>
    <th>Planning: work grouped by spec file and priority</th>
  </tr>
  <tr>
    <td>
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/IvanZdanovich/playwright-js-start/main/assets/dashboard-flaky-dark.png">
        <img alt="Flaky tests tab with a failing test, its 40-run history, and grouped errors" src="https://raw.githubusercontent.com/IvanZdanovich/playwright-js-start/main/assets/dashboard-flaky-light.png">
      </picture>
    </td>
    <td>
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/IvanZdanovich/playwright-js-start/main/assets/dashboard-plan-dark.png">
        <img alt="Planning tab listing spec files with skipped checks and open bugs" src="https://raw.githubusercontent.com/IvanZdanovich/playwright-js-start/main/assets/dashboard-plan-light.png">
      </picture>
    </td>
  </tr>
</table>

The **sign-off report** (`npm run report:signoff`) turns the last run into a checklist for release sign-off: coverage,
specs ordered by risk, failures with screenshots, and the bugs each check references
([docs](docs/signoff-report.md)).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/IvanZdanovich/playwright-js-start/main/assets/signoff-report-dark.png">
  <img alt="Sign-off report: run summary and coverage overview" src="https://raw.githubusercontent.com/IvanZdanovich/playwright-js-start/main/assets/signoff-report.png">
</picture>

## Project Structure

```text
playwright/
  constants/{api,ui}/          # *.constraints.js — boundaries, formats, enums; timeouts.js, user-roles.js
  integration-examples/        # *.examples.js — named test data for integration specs
  e2e-examples/                # *.examples.js — named test data for E2E specs
  integration/{api,ui}/        # integration specs (*.api.spec.js, *.ui.spec.js)
  e2e/ui/                      # E2E specs (*.ui.spec.js)
  commands/{api,ui}/           # exported command functions for reused flows
  selectors/                   # selector objects
  localization/                # locale files (<lang>-localization.json)
  colours/                     # theme files (<theme>-theme-colours.json)
  sensitive-data/              # per-environment users (not committed)
  support/                     # fixtures, req(), l10n and colours loaders, urls, users, utils
config/environments.js         # dev and qa targets
playwright.config.js           # projects, workers, reporters, timeouts
eslint-plugin-custom-rules/    # project ESLint rules and their tests
scripts/                       # reports, l10n, colours, guidance check, git hooks
bin/                           # playwright-js-start CLI and its tests
bug-log/                       # logged product bugs referenced from specs
docs/                          # feature and convention docs
.claude/                       # Claude Code skills and path-scoped rules
```

## What Makes This Framework Different

- **The spec is the requirement.** Boundary values live in constraint files, named data in example files, and
  requirements as Given/When/Then titles in spec files. No separate requirement documents or mapping matrices.
  ([docs](docs/constraints-examples-specs-approach.md))
- **No extra abstraction layers.** No Page Object Model and no BDD framework. Selectors are plain objects, reused flows
  are exported functions, and Given/When/Then lives in test titles. The reasons are in the [FAQ](docs/faq.md).
- **Conventions enforced by tools.** Custom ESLint rules check title grammar, spec paths, command names, and `req()`
  metadata. Each rule has a test that proves it can fail. `npm run validate` fails when guidance or docs cite a path,
  script, or command the repository does not have.
- **Fast feedback.** Setup runs once per block in `before`, and spec files run in parallel workers inside one CI container.
- **AI-ready.** [Claude Code](https://claude.ai/code) skills under `.claude/skills/` and path-scoped rules under
  `.claude/rules/` teach an agent the project conventions.
  Testing skills cover the running app from outside: business logic, UX, security, accessibility, performance, and a
  combined audit. Each traces a confirmed finding into a spec.

## Running Tests

```bash
npm test                                   # all projects
npm run test:api                           # integration API only
npm run test:ui                            # integration UI and E2E
npm run debug                              # Playwright UI mode
npx playwright show-report reports/html    # open the last HTML report
```

The console output is a tree, as in Mocha: each spec file prints once its tests end, with every `describe` and
`context` title shown once and its `it` results under it (`✓` passed, `-` skipped, `✗ n)` failed, `○` not executed
after an earlier failure in the file). Failures are listed in full after the summary. `scripts/spec-reporter.js`
prints it; add `--reporter=list` for one live line per test.

Environment variables:

- `TARGET_ENV` — `dev` (default) or `qa`, from `config/environments.js`.
- `LANGUAGE` — locale file code, default `en`.
- `COLOUR_THEME` — theme file code, default `default`.
- `BROWSER` — `chromium` (default), `chrome`, `edge`, `firefox`, or `webkit`.
- `PARALLEL_STREAMS` — worker count; unset, Playwright uses half the CPU cores.

```bash
TARGET_ENV=qa LANGUAGE=en BROWSER=firefox npm test
```

## Reports

```bash
npm run report:coverage    # coverage gaps against app-structure → reports/coverage-gaps.md
npm run report:signoff     # manual sign-off checklist from the last run → reports/*_signoff-report_*.html
npm run report:flaky       # flaky-test analysis from the CI ledger → reports/flaky-tests.md
npm run report:flaky:manage -- --json list   # non-interactive suppress/exclude commands for scripts and agents
npm run dashboard          # live test dashboard on http://127.0.0.1:4173: local and CI runs, flaky tests, plan
npm run dashboard:build    # read-only test dashboard → reports/dashboard.html (in CI, only when a manual run asks for it)
npm run dashboard:multi:build  # one read-only dashboard for several repositories → reports/multi-dashboard.html
npm run dashboard:summary  # Markdown summary of the latest CI run (the GitHub job summary in CI)
npm run local-runs         # list the saved local runs (the last 20); -- --delete <id>... or -- --keep <n> deletes
npm run check:references   # fails when bug-log/bug-log.json and the specs' req({ bugs }) disagree
```

## Other Commands

```bash
npm run lint               # ESLint with auto-fix
npm run test:rules         # custom lint rule tests
npm run test:scripts       # spec reporter and dashboard tests
npm run validate           # guidance and docs reference only existing things
npm run l10n -- help       # localization CLI
npm run colours -- help    # colour theme CLI
```

## Documentation

- [Constraints → Examples → Specs](docs/constraints-examples-specs-approach.md)
- [CES vs. traditional RM tools](docs/comparison-spec-vs-rm-tool.md)
- [FAQ](docs/faq.md)
- [Parallel execution](docs/parallel-execution.md)
- [Timeouts](docs/timeouts.md)
- [Localization](docs/localization-testing.md)
- [Colour theme testing](docs/colour-theme-testing.md)
- [Coverage gap analysis](docs/coverage-gap-analysis.md)
- [Flaky test analysis](docs/flaky-test-analysis.md)
- [Sign-off report](docs/signoff-report.md)
- [Test dashboard](docs/dashboard.md)
- [Consolidated multi-project dashboard](docs/multi-dashboard.md)
- [Custom ESLint rules](docs/eslint-custom-rules.md)
- [Pre-commit check](docs/pre-commit-check.md)
- [Git strategy](docs/git-strategy.md)

## Troubleshooting

- **Sensitive data not provided** — copy `playwright/sensitive-data/env-users.example.json` to `<TARGET_ENV>-users.json`.
- **Many tests did not run after one failure** — specs run in serial mode; fix the first failure in the file.
- **`Unknown key` error** — a spec reads an `l10n` or `colours` key that the reference file does not declare.
- **Lint errors** — run `npm run lint` to see and auto-fix them.

## License

MIT
