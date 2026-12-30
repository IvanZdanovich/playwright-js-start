const path = require('path');

/**
 * Classifies spec calls into the three requirement levels the rules check. Specs use the keywords exported by
 * `playwright/support/fixtures.js`:
 *
 *   describe(...) at the top of the file          → 'describe'  (Given)
 *   context(...) nested in a describe              → 'context'   (When)
 *   it(...), it.skip/only/fixme/fail(title)        → 'it'        (Then)
 *   before/after/beforeEach/afterEach(...)         → 'hook'
 *
 * The level comes from the nesting depth, not the keyword, so a misplaced keyword is still classified and
 * `custom/enforce-block-keywords` reports it. Playwright's own spelling (`test.describe`, `test(...)`,
 * `test.beforeAll`) is classified the same way, so that rule can report and fix it.
 *
 * `describe.configure(...)`, `test.use(...)`, `test.step(...)`, and a conditional `it.skip(condition)` without a title
 * are not blocks and return null.
 */
const MODIFIERS = new Set(['skip', 'only', 'fixme', 'fail', 'serial', 'parallel']);
const HOOKS = new Set(['beforeAll', 'afterAll', 'beforeEach', 'afterEach']);
/** Spec keyword → Playwright hook it stands for. */
const HOOK_KEYWORDS = { before: 'beforeAll', after: 'afterAll', beforeEach: 'beforeEach', afterEach: 'afterEach' };
/** Playwright hook → spec keyword. */
const KEYWORD_FOR_HOOK = Object.fromEntries(Object.entries(HOOK_KEYWORDS).map(([keyword, hook]) => [hook, keyword]));
const DESCRIBE_KEYWORDS = new Set(['describe', 'context']);
const TEST_OBJECT = 'test';

/** Returns the dotted callee path, e.g. ['test', 'describe', 'skip'], or null. */
function calleePath(callee) {
  const parts = [];
  let node = callee;
  while (node && node.type === 'MemberExpression' && !node.computed && node.property.type === 'Identifier') {
    parts.unshift(node.property.name);
    node = node.object;
  }
  if (!node || node.type !== 'Identifier') return null;
  parts.unshift(node.name);
  return parts;
}

function hasTitle(node) {
  const arg = node.arguments[0];
  return Boolean(arg) && (arg.type === 'Literal' ? typeof arg.value === 'string' : arg.type === 'TemplateLiteral');
}

/** `describe` / `it` call shape after the keyword: [] or [modifier] with a title. */
function blockKind(kind, rest, node) {
  if (rest.length === 0) return kind === 'it' && !hasTitle(node) ? null : { kind, modifier: null };
  if (rest.length === 1 && MODIFIERS.has(rest[0]) && hasTitle(node)) return { kind, modifier: rest[0] };
  return null;
}

/** Playwright's spelling: test(...), test.skip(...), test.describe(...), test.beforeAll(...). */
function playwrightKind(rest, node) {
  const [first, ...others] = rest;
  if (first === undefined) return blockKind('it', [], node);
  if (first === 'describe') return blockKind('describe', others, node);
  if (others.length === 0 && HOOKS.has(first)) return { kind: 'hook', modifier: first };
  return others.length === 0 ? blockKind('it', [first], node) : null;
}

/**
 * Raw call kind without depth: { kind: 'describe' | 'it' | 'hook', modifier, keyword } or null. `keyword` is the
 * name the call starts with (`describe`, `context`, `it`, `before`, ..., or `test`); a hook's modifier is the
 * Playwright hook name (`beforeAll`, ...).
 */
function callKind(node) {
  if (!node || node.type !== 'CallExpression') return null;
  const parts = calleePath(node.callee);
  if (!parts) return null;
  const [keyword, ...rest] = parts;
  let kind = null;
  if (keyword === TEST_OBJECT) kind = playwrightKind(rest, node);
  else if (DESCRIBE_KEYWORDS.has(keyword)) kind = blockKind('describe', rest, node);
  else if (keyword === 'it') kind = blockKind('it', rest, node);
  else if (rest.length === 0 && HOOK_KEYWORDS[keyword]) kind = { kind: 'hook', modifier: HOOK_KEYWORDS[keyword] };
  return kind && { ...kind, keyword };
}

/** Number of enclosing `describe` / `context` blocks around `node`. */
function describeDepth(node, sourceCode) {
  return sourceCode.getAncestors(node).filter((ancestor) => callKind(ancestor)?.kind === 'describe').length;
}

/**
 * Full classification with depth: { level: 'describe' | 'context' | 'it' | 'hook', modifier } or null.
 * @param {import('eslint').Rule.Node} node
 * @param {import('eslint').SourceCode} sourceCode
 */
function classify(node, sourceCode) {
  const kind = callKind(node);
  if (!kind) return null;
  if (kind.kind === 'describe') {
    return { level: describeDepth(node, sourceCode) === 0 ? 'describe' : 'context', modifier: kind.modifier };
  }
  return { level: kind.kind, modifier: kind.modifier };
}

/** The test body: the last function argument. */
function callbackOf(node) {
  const last = node.arguments[node.arguments.length - 1];
  return last && (last.type === 'ArrowFunctionExpression' || last.type === 'FunctionExpression') ? last : null;
}

function getNodeTitle(node) {
  const arg = node.arguments[0];
  if (!arg) return null;
  if (arg.type === 'Literal' && typeof arg.value === 'string') return arg.value;
  if (arg.type === 'TemplateLiteral' && arg.expressions.length === 0) return arg.quasis[0].value.cooked;
  return null;
}

/**
 * The title of a block for a pattern check, with each `${…}` replaced by `XX`, which is valid in every title part.
 * Null when the title is not text or opens with `${…}`, because its Module.Sub part is then unknown until run time.
 */
function titlePattern(node) {
  const title = node.arguments[0];
  if (title?.type !== 'TemplateLiteral' || title.expressions.length === 0) return getNodeTitle(node);
  const parts = title.quasis.map((quasi) => quasi.value.cooked);
  return parts[0] === '' ? null : parts.join('XX');
}

/**
 * The project a file under `playwright/` belongs to, read from its path. Never the working directory: ESLint may run
 * from a subfolder, where every selector and example would look unused and `--fix` would remove it.
 */
const PROJECT_FILE = /^(.*)[\\/]playwright[\\/](?:integration|e2e|integration-examples|e2e-examples|selectors)[\\/]/s;
function projectRootOf(filename) {
  return PROJECT_FILE.exec(filename || '')?.[1] ?? path.resolve(__dirname, '..');
}

/**
 * Spec rules apply only to Playwright spec files. Other files may call functions named `describe`, `it`, or `test` too, such as
 * `node:test` suites in `bin/__tests__/`, and their titles are not requirements.
 */
const SPEC_FILE = /[\\/]playwright[\\/](integration|e2e)[\\/].*\.spec\.js$/;
function isSpecFile(filename) {
  return SPEC_FILE.test(filename || '');
}

module.exports = { classify, callKind, callbackOf, getNodeTitle, titlePattern, projectRootOf, calleePath, isSpecFile, describeDepth, KEYWORD_FOR_HOOK };
