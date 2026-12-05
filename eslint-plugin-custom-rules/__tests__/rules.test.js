/**
 * One valid and at least one invalid case per custom rule, so every rule is seen failing ("red first").
 * Run: npm run test:rules
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { describe, it, before, after } = require('node:test');
const { RuleTester } = require('eslint');
const plugin = require('../index.js');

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
  valid: [{ code: spec("  context('CartPage.STANDARD: When user opens it', () => {\n    it('CartPage.STANDARD: Then title is shown', async () => {});\n  });") }],
  invalid: [
    { code: "context('cart page', () => {});", errors: 1 },
    { code: spec("  context('CartPage.STANDARD: Then wrong keyword', () => {});"), errors: 1 },
    { code: spec("  it('CartPage.STANDARD: When wrong keyword', async () => {});"), errors: 1 },
  ],
});

run('verify-test-title-without-forbidden-symbols', {
  valid: [{ code: "describe('CartPage: Given a cart', () => {});" }],
  invalid: [
    { code: "describe('CartPage: Given a cart!', () => {});", errors: 1 },
    { code: "context(' CartPage: Given a cart', () => {});", errors: 1 },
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
  invalid: [{ code: "it('CartPage.STANDARD: Then btn is shown', async () => { a(); });", output: "it('CartPage.STANDARD: Then button is displayed', async () => { a(); });", filename: UI_SPEC, errors: 1 }],
});

run('prevent-examples-loops', {
  valid: [{ code: spec('  before(async () => { for (const item of examples.validItems) await create(item); });') }],
  invalid: [{ code: spec("  it('A.B.R: Then x', async () => { examples.validItems.forEach((item) => check(item)); });"), errors: 1 }],
});

run('verify-req-config', {
  valid: [{ code: "it('A.B.R: Then x', req({ p: 'P1', bugs: ['BUG-CART-001'] }), async () => { a(); });" }],
  invalid: [
    { code: "it('A.B.R: Then x', req({ p: 'P4' }), async () => { a(); });", errors: 1 },
    { code: "it('A.B.R: Then x', req({ owner: 'me' }), async () => { a(); });", errors: 1 },
    { code: "it('A.B.R: Then x', req({ bugs: ['bug-1'] }), async () => { a(); });", errors: 1 },
    { code: "it('A.B.R: Then x', { req: { p: 'P1' } }, async () => { a(); });", errors: 1 },
  ],
});

run('verify-api-command-naming', {
  valid: [{ code: 'export async function booking__create__POST(request, example) {}\nconst helper = () => {};', filename: at('playwright/commands/api/booking.api.commands.js') }],
  invalid: [
    { code: 'export async function createBooking(request, example) {}', filename: at('playwright/commands/api/booking.api.commands.js'), errors: 1 },
    { code: 'export async function booking__create__SEND(request, example) {}', filename: at('playwright/commands/api/booking.api.commands.js'), errors: 1 },
  ],
});

run('verify-ui-command-naming', {
  valid: [{ code: 'export async function loginPage__logIn(page, user) {}', filename: at('playwright/commands/ui/login-page.ui.commands.js') }],
  invalid: [
    { code: 'export async function logIn(page, user) {}', filename: at('playwright/commands/ui/login-page.ui.commands.js'), errors: 1 },
    { code: 'export const loginPage__log__In = async (page) => {};', filename: at('playwright/commands/ui/login-page.ui.commands.js'), errors: 1 },
  ],
});

run('verify-todos-have-links', {
  valid: [{ code: '// TODO: fix - https://company.atlassian.net/browse/PROJ-123\nit.fixme();' }],
  invalid: [{ code: '// TODO: fix later', errors: 1 }],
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
    valid: [{ code: 'export const cartPage__examples = {\n  indicesOfProducts: [],\n};', filename: inFixture('playwright/integration-examples/ui/cart-page.ui.examples.js') }],
    invalid: [
      {
        code: 'export const cartPage__examples = {\n  neverReferencedAnywhere: 1,\n};',
        output: 'export const cartPage__examples = {\n};',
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
    ],
  });

  run('verify-test-title-against-structure', {
    valid: [{ code: BOOKING_SPEC, filename: inFixture('playwright/integration/api/restful-booker.booking.api.spec.js') }],
    invalid: [{ code: spec(''), filename: inFixture('playwright/integration/ui/cart-page.ui.spec.js'), errors: 1 }],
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
    { code: "test.describe('A: Given a', () => {});", output: "describe('A: Given a', () => {});", errors: [{ messageId: 'useKeyword' }] },
    { code: spec("  test.describe.configure({ mode: 'serial' });"), output: spec("  describe.configure({ mode: 'serial' });"), errors: 1 },
    { code: spec('  test.beforeAll(async () => {});\n  test.afterAll(async () => {});'), output: spec('  before(async () => {});\n  after(async () => {});'), errors: 2 },
    {
      code: spec("  test.describe.skip('A.B.R: When c', () => {\n    test('A.B.R: Then d', async () => {});\n    test.skip('A.B.R: Then e', async () => {});\n  });"),
      output: spec("  context.skip('A.B.R: When c', () => {\n    it('A.B.R: Then d', async () => {});\n    it.skip('A.B.R: Then e', async () => {});\n  });"),
      errors: 3,
    },
    { code: spec("  describe('A.B.R: When c', () => {});"), output: spec("  context('A.B.R: When c', () => {});"), errors: 1 },
    { code: "context('A: Given a', () => {});", output: "describe('A: Given a', () => {});", errors: 1 },
    { code: spec('  before(async () => {});\n  before(async () => {});'), errors: [{ messageId: 'duplicateHook' }] },
  ],
});

run('verify-test-title-pattern', {
  // Outside playwright/{integration,e2e}/ an `it()` call (for example a node:test suite) is not a spec block.
  valid: [{ code: "it('any free-form title', async () => {});", filename: at('bin/__tests__/playwright-start.test.js') }],
  invalid: [{ code: "it('any free-form title', async () => {});", errors: 1 }],
});
