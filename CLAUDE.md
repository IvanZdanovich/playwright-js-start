# Project notes for Claude

Playwright test framework using Constraints → Examples → Specs: a requirement is a spec title, and every asserted value
traces from `playwright/constants/` through a named example in `playwright/*-examples/` to the spec.

Path-scoped rules in `.claude/rules/` load when you read the files they govern (specs, commands, constraints,
examples, guidance). Skills in `.claude/skills/` load by task: start with `constraints-examples-specs-approach`.

Before finishing a change, run:

```bash
npm run lint && npm run test:rules && npm run test:scripts && npm run validate && npm test
```

Facts that differ from Playwright defaults:

- Specs use `describe` (Given), `context` (When), `it` (Then), `before`, and `after`, not `test.describe`, `test`, or
  `test.beforeAll`. A spec imports them, `expect`, `req`, `l10n`, `colours`, urls, users, and `userRoles` in one line
  from `playwright/support/index.js`; commands and other support files import the exact files instead.
- Specs run in serial mode with one page shared per file; the built-in `page` fixture is not used in UI specs.
- Nothing is global: import selectors, `l10n`, `colours`, urls, and commands by name.
- Files under `playwright/` use `import` syntax in a CommonJS package. Playwright compiles them, so `__dirname` and
  named imports from CommonJS modules work there; plain `node` cannot load them, so scripts must not import them.
- API commands never throw on 4xx or 5xx; assert `response.status` first.
- Requirement metadata goes through `req()` from `playwright/support/req.js`, never through comments.
