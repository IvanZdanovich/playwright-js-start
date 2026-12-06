const { callKind, calleePath, describeDepth, isSpecFile, KEYWORD_FOR_HOOK } = require('./_test-blocks.js');

/**
 * ESLint rule: enforce-block-keywords
 *
 * Specs name each requirement level by its keyword, exported from `playwright/support/fixtures.js` and imported through
 * `playwright/support/index.js`:
 * `describe` (Given) at the top of the file, `context` (When) inside it, `it` (Then), and `before` / `after` /
 * `beforeEach` / `afterEach` hooks. The keyword shows the level at a glance and matches the title.
 *
 * Reports Playwright's spelling (`test.describe`, `test(...)`, `test.beforeAll`, `test.describe.configure`) and a
 * keyword at the wrong depth (`describe` nested, `context` at the top). When the spec imports from
 * `support` (or `support/fixtures`), the fix renames the call and adds the keyword to that import. A spec without that import, such
 * as one importing `@playwright/test` in a project that took only the lint rules, is reported but not changed, since
 * the keywords do not exist there. `test.use`, `test.step`, and `test.info` have no keyword and stay as they are.
 *
 * Also reports a second hook of the same kind in one block, which `playwright/no-duplicate-hooks` cannot do for
 * bare `before` / `after` calls (it reads the hook name from `test.<hook>` only).
 */

/** `../../support` (the spec import), `../../support/index.js`, or `../../support/fixtures`. */
const FIXTURES_IMPORT = /(^|\/)support(\/(index|fixtures)(\.js)?)?$/;

/** The keyword a block call should start with. */
function expectedKeyword(kind, depth) {
  if (kind.kind === 'describe') return depth === 0 ? 'describe' : 'context';
  if (kind.kind === 'hook') return KEYWORD_FOR_HOOK[kind.modifier];
  return 'it';
}

/** The callee node chain from the outermost object: `test.describe.skip` → [test, test.describe, test.describe.skip]. */
function calleeChain(callee) {
  const chain = [];
  let current = callee;
  while (current.type === 'MemberExpression') {
    chain.unshift(current);
    current = current.object;
  }
  chain.unshift(current);
  return chain;
}

module.exports = {
  meta: {
    type: 'suggestion',
    fixable: 'code',
    docs: {
      description: 'spec blocks use describe (Given), context (When), it (Then), and before/after hooks from fixtures.js',
      category: 'Best Practices',
      recommended: true,
    },
    schema: [],
    messages: {
      useKeyword: "Use '{{expected}}' instead of '{{actual}}' (import it from playwright/support).",
      duplicateHook: "Only one '{{hook}}' hook is allowed per block; merge them.",
    },
  },
  create(context) {
    if (!isSpecFile(context.filename)) return {};
    const sourceCode = context.sourceCode;
    /** Enclosing describe/context (or the file) → hook names already seen in it. */
    const hooksByBlock = new Map();

    const checkDuplicateHook = (node, kind) => {
      const block = sourceCode.getAncestors(node).findLast((ancestor) => callKind(ancestor)?.kind === 'describe') ?? sourceCode.ast;
      const seen = hooksByBlock.get(block) ?? new Set();
      hooksByBlock.set(block, seen);
      if (seen.has(kind.modifier)) context.report({ node, messageId: 'duplicateHook', data: { hook: KEYWORD_FOR_HOOK[kind.modifier] } });
      seen.add(kind.modifier);
    };

    const fixturesImport = sourceCode.ast.body.find((statement) => statement.type === 'ImportDeclaration' && FIXTURES_IMPORT.test(statement.source.value));
    const importedNames = new Set((fixturesImport?.specifiers ?? []).filter((specifier) => specifier.type === 'ImportSpecifier').map((specifier) => specifier.local.name));

    /**
     * Replaces the first `count` links of the callee (e.g. `test.describe`) with `expected`. The first report of a
     * keyword missing from the fixtures import also adds it there; ESLint applies the overlapping fixes in later passes.
     */
    const report = (node, count, expected) => {
      const chain = calleeChain(node.callee);
      const replaced = chain[count - 1];
      const lastSpecifier = fixturesImport?.specifiers.at(-1);
      const addImport = !importedNames.has(expected);
      importedNames.add(expected);
      context.report({
        node: node.callee,
        messageId: 'useKeyword',
        data: { expected, actual: sourceCode.getText(replaced) },
        fix: lastSpecifier ? (fixer) => [fixer.replaceText(replaced, expected), ...(addImport ? [fixer.insertTextAfter(lastSpecifier, `, ${expected}`)] : [])] : null,
      });
    };

    return {
      CallExpression(node) {
        const parts = calleePath(node.callee);
        if (!parts) return;

        // `test.describe.configure(...)` is not a block but still has a keyword.
        if (parts.length === 3 && parts[0] === 'test' && parts[1] === 'describe' && parts[2] === 'configure') {
          report(node, 2, 'describe');
          return;
        }

        const kind = callKind(node);
        if (!kind) return;
        if (kind.kind === 'hook') checkDuplicateHook(node, kind);
        const expected = expectedKeyword(kind, describeDepth(node, sourceCode));
        if (expected === kind.keyword) return;
        // `test.describe` and `test.beforeAll` replace two links; `test` and `test.skip` replace one.
        const count = kind.keyword === 'test' && kind.kind !== 'it' ? 2 : 1;
        report(node, count, expected);
      },
    };
  },
};
