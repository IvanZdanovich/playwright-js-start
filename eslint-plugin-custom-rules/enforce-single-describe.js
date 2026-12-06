const { classify, isSpecFile } = require('./_test-blocks.js');

/**
 * ESLint rule: enforce-single-describe
 *
 * A spec file holds exactly one top-level `describe` (the Given). Its `context` blocks are the When steps and
 * `it` blocks the Then outcomes. A second top-level describe is a second scenario with its own
 * state and setup: it belongs in its own spec file, so each file stays one live requirement with one owner.
 */
module.exports = {
  meta: {
    type: 'problem',
    docs: {
      description: 'allow exactly one top-level describe (Given) per spec file, with context (When) and it (Then) blocks',
      category: 'Best Practices',
      recommended: true,
    },
    schema: [],
    messages: {
      secondDescribe: 'Only one top-level describe is allowed per spec file. Move "{{title}}" to its own spec file.',
      testOutsideDescribe: 'Place it "{{title}}" inside a context (When) under the top-level describe (Given).',
    },
  },
  create(context) {
    if (!isSpecFile(context.filename)) return {};
    let topLevelCount = 0;
    return {
      CallExpression(node) {
        const block = classify(node, context.sourceCode);
        if (!block) return;
        const title = node.arguments[0]?.value ?? node.arguments[0]?.quasis?.[0]?.value.cooked ?? '';
        if (block.level === 'describe') {
          topLevelCount += 1;
          if (topLevelCount > 1) context.report({ node, messageId: 'secondDescribe', data: { title } });
        }
        if (block.level === 'it') {
          const depth = context.sourceCode.getAncestors(node).filter((ancestor) => classify(ancestor, context.sourceCode)?.level === 'describe' || classify(ancestor, context.sourceCode)?.level === 'context').length;
          if (depth < 2) context.report({ node, messageId: 'testOutsideDescribe', data: { title } });
        }
      },
    };
  },
};
