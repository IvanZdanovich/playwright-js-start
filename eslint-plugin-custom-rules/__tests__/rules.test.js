/**
 * One valid and at least one invalid case per custom rule, so every rule is seen failing ("red first").
 * Run: npm run test:rules
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('node:assert/strict');
const { describe, it, before, after } = require('node:test');
const { Linter, RuleTester } = require('eslint');
const plugin = require('../index.js');
const { useStagedSnapshot } = require('../_scan-cache.js');

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ROOT = path.resolve(__dirname, '..', '..');
const at = (relative) => path.join(ROOT, relative);
const UI_SPEC = at('playwright/integration/ui/cart-page.ui.spec.js');

const tester = new RuleTester({ languageOptions: { ecmaVersion: 'latest', sourceType: 'module' } });
// Spec rules run only on Playwright spec files, so a case without its own filename is linted as a UI spec.
const asSpec = (item) => ({ filename: UI_SPEC, ...item });
const run = (name, cases) => tester.run(name, plugin.rules[name], { valid: cases.valid.map(asSpec), invalid: cases.invalid.map(asSpec) });

const spec = (body) => `describe('CartPage: Given a cart', () => {\n${body}\n});`;

run('verify-test-title-pattern', {
  valid: [
    { code: spec("  context('CartPage.STANDARD: When user opens it', () => {\n    it('CartPage.STANDARD: Then title is shown', async () => {});\n  });") },
    { code: spec('  it(`CartPage.STANDARD: Then ${name} is displayed`, async () => {});') },
    // The start of the title is unknown until run time, so the pattern cannot be checked.
    { code: spec('  it(`${page}: anything`, async () => {});') },
  ],
  invalid: [
    { code: "context('cart page', () => {});", errors: 1 },
    { code: spec('  it(`wrong title ${name}`, async () => {});'), errors: 1 },
    { code: spec("  it.skip('wrong title', async () => {});"), errors: 1 },
    { code: spec("  it.only('wrong title', async () => {});"), errors: 1 },
    { code: spec("  context('CartPage.STANDARD: Then wrong keyword', () => {});"), errors: 1 },
    { code: spec("  it('CartPage.STANDARD: When wrong keyword', async () => {});"), errors: 1 },
  ],
});

run('verify-test-title-without-forbidden-symbols', {
  valid: [{ code: "describe('CartPage: Given a cart', () => {});" }],
  invalid: [
    { code: "describe('CartPage: Given a cart!', () => {});", errors: 1 },
    { code: "context(' CartPage: Given a cart', () => {});", errors: 1 },
    { code: 'describe(`CartPage: Given ${name}!`, () => {});', errors: 1 },
  ],
});

run('prevent-duplicated-titles', {
  valid: [{ code: spec("  context('CartPage.STANDARD: When A', () => {});\n  context('CartPage.STANDARD: When B', () => {});") }],
  invalid: [{ code: spec("  context('CartPage.STANDARD: When A', () => {});\n  context('CartPage.STANDARD: When A', () => {});"), errors: 1 }],
});

run('do-not-allow-empty-blocks', {
  valid: [{ code: spec("  it.skip('CartPage.STANDARD: Then later', async () => {});") }, { code: spec("  it('CartPage.STANDARD: Then x', async () => { await check(); });") }],
  invalid: [
    { code: spec("  it('CartPage.STANDARD: Then x', async () => {});"), errors: 1 },
    { code: spec("  context('CartPage.STANDARD: When y', () => {});"), errors: 1 },
  ],
});

run('enforce-spec-blank-lines', {
  valid: [{ code: spec("  it('A.B.R: Then a', async () => { a(); });\n  it('A.B.R: Then b', async () => { b(); });\n\n  context('A.B.R: When c', () => {});"), filename: UI_SPEC }],
  invalid: [
    {
      code: spec("  it('A.B.R: Then a', async () => { a(); });\n\n  it('A.B.R: Then b', async () => { b(); });"),
      output: spec("  it('A.B.R: Then a', async () => { a(); });\n  it('A.B.R: Then b', async () => { b(); });"),
      filename: UI_SPEC,
      errors: 1,
    },
    {
      code: spec("  it('A.B.R: Then a', async () => { a(); });\n  context('A.B.R: When c', () => {});"),
      output: spec("  it('A.B.R: Then a', async () => { a(); });\n\n  context('A.B.R: When c', () => {});"),
      filename: UI_SPEC,
      errors: 1,
    },
  ],
});

run('standardize-test-titles', {
  valid: [{ code: "it('CartPage.STANDARD: Then button is displayed', async () => { a(); });", filename: UI_SPEC }],
  invalid: [
    { code: "it('CartPage.STANDARD: Then btn is shown', async () => { a(); });", output: "it('CartPage.STANDARD: Then button is displayed', async () => { a(); });", filename: UI_SPEC, errors: 1 },
    { code: "it('CartPage.STANDARD: Then a [b] {c} is enabled', async () => { a(); });", output: "it('CartPage.STANDARD: Then a b c is enabled', async () => { a(); });", errors: 1 },
    {
      code: "it('CartPage.STANDARD: Then title is shown', async () => { a(); });",
      output: "it('CartPage.STANDARD: Then title is displayed', async () => { a(); });",
      filename: String.raw`C:\app\playwright\integration\ui\cart-page.ui.spec.js`,
      errors: 1,
    },
  ],
});

run('prevent-examples-loops', {
  valid: [{ code: spec('  before(async () => { for (const item of examples.validItems) await create(item); });') }],
  invalid: [{ code: spec("  it('A.B.R: Then x', async () => { examples.validItems.forEach((item) => check(item)); });"), errors: 1 }],
});

run('verify-req-config', {
  valid: [
    { code: "it('A.B.R: Then x', req({ p: 'P1', bugs: ['BUG-CART-001'] }), async () => { a(); });" },
    { code: "it('A.B.R: Then x', req({ bugs: ['BUG-CART-001'], suppressed: { since: '2026-12-07', until: '2027-01-06', reason: 'known' } }), async () => { a(); });" },
    // A spread may hold any field, so nothing is reported as missing next to it.
    { code: "it('A.B.R: Then x', req({ ...known, p: 'P1' }), async () => { a(); });" },
    { code: "it('A.B.R: Then x', req({ ...known, suppressed: { ...dates } }), async () => { a(); });" },
  ],
  invalid: [
    { code: "it('A.B.R: Then x', req({ suppressed: { since: '2026-12-07', until: '2027-01-06' } }), async () => { a(); });", errors: 1 },
    { code: "it('A.B.R: Then x', req({ bugs: ['BUG-CART-001'], suppressed: { since: '2026-12-07' } }), async () => { a(); });", errors: [{ message: /req\.suppressed\.until is required/ }] },
    { code: "it('A.B.R: Then x', req({ bugs: ['BUG-CART-001'], suppressed: { until: '2027-01-06' } }), async () => { a(); });", errors: 1 },
    { code: "it('A.B.R: Then x', req({ bugs: ['BUG-CART-001'], suppressed: { since: '2026-12-07', until: '2026-12-01' } }), async () => { a(); });", errors: 1 },
    { code: "it('A.B.R: Then x', req({ bugs: ['BUG-CART-001'], suppressed: { since: '7 Dec', owner: 'me' } }), async () => { a(); });", errors: 3 },
    { code: "it('A.B.R: Then x', req({ p: 'P4' }), async () => { a(); });", errors: 1 },
    { code: "it('A.B.R: Then x', req({ ...known, p: 'P4' }), async () => { a(); });", errors: 1 },
    { code: "it('A.B.R: Then x', req({ refs: [,] }), async () => { a(); });", errors: 1 },
    { code: "it('A.B.R: Then x', req({ bugs: ['BUG-CART-001'], suppressed: { since: '2026-02-01', until: '2026-02-31' } }), async () => { a(); });", errors: [{ message: /req\.suppressed\.until must be a date/ }] },
    { code: "it('A.B.R: Then x', req({ owner: 'me' }), async () => { a(); });", errors: 1 },
    { code: "it('A.B.R: Then x', req({ bugs: ['bug-1'] }), async () => { a(); });", errors: 1 },
    { code: "it('A.B.R: Then x', { req: { p: 'P1' } }, async () => { a(); });", errors: 1 },
  ],
});

run('verify-api-command-naming', {
  valid: [{ code: 'export async function booking__create__POST(request, example) {}\nconst helper = () => {};', filename: at('playwright/commands/api/booking.api.commands.js') }],
  invalid: [
    { code: 'export async function createBooking(request, example) {}', filename: at('playwright/commands/api/booking.api.commands.js'), errors: 1 },
    { code: 'export async function createBooking(request, example) {}', filename: String.raw`C:\app\playwright\commands\api\booking.api.commands.js`, errors: 1 },
    { code: 'export async function booking__create__SEND(request, example) {}', filename: at('playwright/commands/api/booking.api.commands.js'), errors: 1 },
  ],
});

run('verify-ui-command-naming', {
  valid: [{ code: 'export async function loginPage__logIn(page, user) {}', filename: at('playwright/commands/ui/login-page.ui.commands.js') }],
  invalid: [
    { code: 'export async function logIn(page, user) {}', filename: at('playwright/commands/ui/login-page.ui.commands.js'), errors: 1 },
    { code: 'export async function logIn(page, user) {}', filename: String.raw`C:\app\playwright\commands\ui\login-page.ui.commands.js`, errors: 1 },
    { code: 'export const loginPage__log__In = async (page) => {};', filename: at('playwright/commands/ui/login-page.ui.commands.js'), errors: 1 },
  ],
});

run('verify-todos-have-links', {
  // Lowercase `fixme` in a comment names Playwright's it.fixme, not a task.
  valid: [{ code: '// TODO: fix - https://company.atlassian.net/browse/PROJ-123\nit.fixme();' }, { code: '// it.fixme marks the check as unfinished' }],
  invalid: [
    { code: '// TODO: fix later', errors: 1 },
    { code: '// Todo: fix later', errors: 1 },
    { code: '// Fixme: later', errors: 1 },
  ],
});

// These rules scan the project under the working directory. They run in a fixture project with its own specs and
// app-structure files, so the tests hold after the sample specs are replaced or a project ships without them. The
// fixture folder name contains "e2e" to prove a spec's type comes from its test folder, not from the absolute path.
// App structure is built from the Then titles; a top-level Given describe contributes nothing.
const BOOKING_SPEC = spec("  context('RestfulBooker.Booking.Create.POST: When a booking is sent', () => {\n    it('RestfulBooker.Booking.Create.POST: Then return 200', async () => {});\n  });");

describe('rules that scan the project', () => {
  const fixtureRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'custom-rules-e2e-'));
  const inFixture = (relative) => path.join(fixtureRoot, relative);
  const originalCwd = process.cwd();

  before(() => {
    fs.mkdirSync(inFixture('playwright/integration/ui'), { recursive: true });
    fs.writeFileSync(inFixture('playwright/integration/ui/cart-page.ui.spec.js'), 'use(cartPage__examples.indicesOfProducts, cartPage.title);\n');
    fs.mkdirSync(inFixture('playwright/integration/api'), { recursive: true });
    fs.writeFileSync(inFixture('playwright/integration/api/restful-booker.booking.api.spec.js'), BOOKING_SPEC);
    fs.mkdirSync(inFixture('eslint-plugin-custom-rules/app-structure'), { recursive: true });
    fs.writeFileSync(inFixture('eslint-plugin-custom-rules/app-structure/modules.json'), JSON.stringify({ RestfulBooker: { Booking: { Create: { POST: {} } } } }));
    // The fixture's only UI spec has no titles, so a CartPage entry is stale.
    fs.writeFileSync(inFixture('eslint-plugin-custom-rules/app-structure/components.json'), JSON.stringify({ CartPage: {} }));
    process.chdir(fixtureRoot);
  });

  after(() => {
    process.chdir(originalCwd);
    fs.rmSync(fixtureRoot, { recursive: true, force: true });
  });

  run('find-unused-examples', {
    valid: [
      { code: 'export const cartPage__examples = {\n  indicesOfProducts: [],\n};', filename: inFixture('playwright/integration-examples/ui/cart-page.ui.examples.js') },
      // Keys inside getter, setter and method bodies are code, not example data.
      {
        code: 'export const cartPage__examples = {\n  indicesOfProducts: [],\n  get computed() {\n    const built = {\n      neverReferencedAnywhere: 1,\n    };\n    return built;\n  },\n  set computed(value) {\n    this.store = {\n      neverReferencedAnywhere: value,\n    };\n  },\n  build(overrides) {\n    return {\n      neverReferencedAnywhere: 2,\n      ...overrides,\n    };\n  },\n};',
        filename: inFixture('playwright/integration-examples/ui/cart-page.ui.examples.js'),
      },
    ],
    invalid: [
      {
        code: 'export const cartPage__examples = {\n  neverReferencedAnywhere: 1,\n};',
        output: 'export const cartPage__examples = {\n};',
        filename: inFixture('playwright/integration-examples/ui/cart-page.ui.examples.js'),
        errors: 1,
      },
      // A multi-line value is reported without a fix: removing its first line would leave a file that does not parse.
      {
        code: 'export const cartPage__examples = {\n  neverReferencedAnywhere: [\n    1,\n  ],\n};',
        output: null,
        filename: inFixture('playwright/integration-examples/ui/cart-page.ui.examples.js'),
        errors: 1,
      },
    ],
  });

  run('find-unused-selectors', {
    valid: [{ code: 'export const cartPage = {\n  title: \'[data-test="title"]\',\n};', filename: inFixture('playwright/selectors/selectors.js') }],
    invalid: [
      {
        code: "export const cartPage = {\n  title: '[data-test=\"title\"]',\n  neverReferencedAnywhere: '.x',\n};",
        output: 'export const cartPage = {\n  title: \'[data-test="title"]\',\n};',
        filename: inFixture('playwright/selectors/selectors.js'),
        errors: 1,
      },
      {
        code: 'export const cartPage = {\n  neverReferencedAnywhere: (index) => {\n    return index;\n  },\n};',
        output: null,
        filename: inFixture('playwright/selectors/selectors.js'),
        errors: 1,
      },
    ],
  });

  run('verify-test-title-against-structure', {
    valid: [{ code: BOOKING_SPEC, filename: inFixture('playwright/integration/api/restful-booker.booking.api.spec.js') }],
    invalid: [{ code: spec(''), filename: inFixture('playwright/integration/ui/cart-page.ui.spec.js'), errors: 1 }],
  });

  // Linting from a subfolder used to find no specs, report every selector as unused, and delete them with --fix.
  it('finds the project files from any working directory', () => {
    const lint = (rule, file, code) => lintMessages(rule, inFixture(file), code);
    process.chdir(inFixture('playwright/integration'));
    try {
      assert.deepEqual(lint('find-unused-selectors', 'playwright/selectors/selectors.js', "export const cartPage = {\n  title: '.x',\n};"), []);
      assert.deepEqual(lint('find-unused-examples', 'playwright/integration-examples/ui/cart-page.ui.examples.js', 'export const cartPage__examples = {\n  indicesOfProducts: [],\n};'), []);
      assert.deepEqual(lint('verify-test-title-against-structure', 'playwright/integration/api/restful-booker.booking.api.spec.js', BOOKING_SPEC), []);
      assert.equal(lint('verify-spec-file-paths', 'playwright/integration/ui/x.api.spec.js', '').length, 1);
    } finally {
      process.chdir(fixtureRoot);
    }
  });
});

/** Messages of one rule for `code`, linted as `filename`. */
function lintMessages(rule, filename, code) {
  const config = { files: ['**/*.js'], plugins: { custom: plugin }, rules: { [`custom/${rule}`]: 'error' } };
  return new Linter({ cwd: path.parse(ROOT).root }).verify(code, [config], { filename }).map(({ message }) => message);
}

/** The same while the cross-file rules read `files` (relative path to content) instead of the disk. */
function lintWithFiles(rule, filename, code, files) {
  const contents = new Map(Object.entries(files).map(([file, content]) => [at(file), content]));
  useStagedSnapshot({ files: new Set(contents.keys()), contentOf: (file) => contents.get(file) ?? null });
  try {
    return lintMessages(rule, filename, code);
  } finally {
    useStagedSnapshot(null);
  }
}

describe('cross-file rules', () => {
  const COMPONENTS = 'eslint-plugin-custom-rules/app-structure/components.json';
  const newSpec = "describe('NewPage: Given a', () => {\n  context('NewPage.STANDARD: When b', () => {});\n});";
  const lintStructure = (file) => lintWithFiles('verify-test-title-against-structure', at(file), newSpec, { [COMPONENTS]: '{}', [file]: newSpec }).join();

  it('reports a title missing from the structure file', () => {
    assert.match(lintStructure('playwright/integration/ui/new.ui.spec.js'), /Missing paths to add: NewPage/);
  });
  it('reports it for a spec in a nested folder', () => {
    assert.match(lintStructure('playwright/integration/ui/nested/new.ui.spec.js'), /Missing paths to add: NewPage/);
  });

  const selectors = "export const newPage = {\n  title: '.t',\n  rows: '.r',\n};";
  const lintSelectors = (usage) => lintWithFiles('find-unused-selectors', at('playwright/selectors/selectors.js'), selectors, { 'playwright/commands/ui/new.ui.commands.js': usage });
  const examples = 'export const newPage__examples = {\n  title: 1,\n  rows: 2,\n};';
  const lintExamples = (usage) => lintWithFiles('find-unused-examples', at('playwright/integration-examples/ui/new.ui.examples.js'), examples, { 'playwright/integration/ui/new.ui.spec.js': usage });

  it('counts every way to read a selector as usage', () => {
    for (const usage of ['newPage.title; newPage.rows;', 'const { title, rows: r } = newPage;', "newPage['title']; newPage?.rows;", 'const { title, ...rest } = newPage;', 'newPage[key];']) {
      assert.deepEqual(lintSelectors(usage), [], usage);
    }
    assert.deepEqual(lintSelectors('const { title } = newPage;'), ['Unused selector: newPage.rows']);
  });
  it('counts every way to read an example as usage', () => {
    const imported = "import { newPage__examples as examples } from 'new-page.ui.examples';\n";
    for (const usage of ['const { title, rows = 1 } = examples;', "examples['title']; examples.rows;", 'examples[key];']) {
      assert.deepEqual(lintExamples(imported + usage), [], usage);
    }
    assert.deepEqual(lintExamples(`${imported}const { title } = examples;`), ['Unused example instance: newPage__examples.rows']);
  });
});

run('verify-spec-file-paths', {
  valid: [{ code: 'export {};', filename: UI_SPEC }],
  invalid: [{ code: 'export {};', filename: at('playwright/integration/ui/cart-page.api.spec.js'), errors: 1 }],
});

run('enforce-single-describe', {
  valid: [{ code: spec("  context('CartPage.STANDARD: When a', () => {\n    it('CartPage.STANDARD: Then b', async () => { a(); });\n  });"), filename: UI_SPEC }],
  invalid: [
    { code: `${spec('')}\n${spec('')}`, filename: UI_SPEC, errors: [{ messageId: 'secondDescribe' }] },
    { code: spec("  it('CartPage.STANDARD: Then b', async () => { a(); });"), filename: UI_SPEC, errors: [{ messageId: 'testOutsideDescribe' }] },
  ],
});

// Spec source that imports from the template's fixtures. The path is a constant so the CLI's module import check does
// not read these code samples as imports of this file.
const FIXTURES = '../../support';
const imported = (code) => `import { describe, context, it, before, after, test } from '${FIXTURES}';\n${code}`;

run('enforce-block-keywords', {
  valid: [
    {
      code: spec(
        "  describe.configure({ mode: 'serial' });\n  before(async () => {});\n  after(async () => {});\n\n  context('A.B.R: When c', () => {\n    before(async () => {});\n    it('A.B.R: Then d', async () => { a(); });\n    it.skip('A.B.R: Then e', async () => {});\n  });",
      ),
    },
    // test.use, test.step, and test.info have no keyword.
    { code: spec("  test.use({ locale: 'en' });") },
  ],
  invalid: [
    { code: imported("test.describe('A: Given a', () => {});"), output: imported("describe('A: Given a', () => {});"), errors: [{ messageId: 'useKeyword' }] },
    { code: imported(spec("  test.describe.configure({ mode: 'serial' });")), output: imported(spec("  describe.configure({ mode: 'serial' });")), errors: 1 },
    { code: imported(spec('  test.beforeAll(async () => {});\n  test.afterAll(async () => {});')), output: imported(spec('  before(async () => {});\n  after(async () => {});')), errors: 2 },
    {
      code: imported(spec("  test.describe.skip('A.B.R: When c', () => {\n    test('A.B.R: Then d', async () => {});\n    test.skip('A.B.R: Then e', async () => {});\n  });")),
      output: imported(spec("  context.skip('A.B.R: When c', () => {\n    it('A.B.R: Then d', async () => {});\n    it.skip('A.B.R: Then e', async () => {});\n  });")),
      errors: 3,
    },
    { code: imported(spec("  describe('A.B.R: When c', () => {});")), output: imported(spec("  context('A.B.R: When c', () => {});")), errors: 1 },
    { code: imported("context('A: Given a', () => {});"), output: imported("describe('A: Given a', () => {});"), errors: 1 },
    // A keyword missing from the fixtures import is added to it; the overlapping second fix waits for the next pass.
    {
      code: `import { test, expect } from '${FIXTURES}';\ntest.describe('A: Given a', () => {\n  test.beforeAll(async () => {});\n});`,
      output: `import { test, expect, describe } from '${FIXTURES}';\ndescribe('A: Given a', () => {\n  test.beforeAll(async () => {});\n});`,
      errors: 2,
    },
    // Importing support/fixtures directly works too.
    {
      code: `import { describe } from '${FIXTURES}/fixtures';\ndescribe('A: Given a', () => {\n  test('A.B.R: Then d', async () => {});\n});`,
      output: `import { describe, it } from '${FIXTURES}/fixtures';\ndescribe('A: Given a', () => {\n  it('A.B.R: Then d', async () => {});\n});`,
      errors: 1,
    },
    // Without the fixtures import (a project that took only the lint rules) the keywords do not exist: report only.
    { code: "import { test } from '@playwright/test';\ntest.describe('A: Given a', () => {});", output: null, errors: 1 },
    { code: spec('  before(async () => {});\n  before(async () => {});'), errors: [{ messageId: 'duplicateHook' }] },
  ],
});

run('verify-test-title-pattern', {
  // Outside playwright/{integration,e2e}/ an `it()` call (for example a node:test suite) is not a spec block.
  valid: [{ code: "it('any free-form title', async () => {});", filename: at('bin/__tests__/playwright-start.test.js') }],
  invalid: [{ code: "it('any free-form title', async () => {});", errors: 1 }],
});
