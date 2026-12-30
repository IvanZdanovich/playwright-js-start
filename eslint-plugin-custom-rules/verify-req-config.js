/**
 * ESLint rule: verify-req-config
 *
 * When an `it()` / `describe()` / `context()` block (including .skip, .only, .fixme variants) passes requirement metadata as
 * its second argument through `req({...})` from `playwright/support/req.js`, validates every field of that object.
 * `req()` is optional. A Cypress-style `{ req: {...} }` details object is reported: Playwright ignores it.
 *
 * Allowed fields inside `req` (all optional):
 *   - p             — 'P1' | 'P2' | 'P3'  (omit when P2 — that is the default)
 *   - preconditions — non-empty array of non-empty strings.
 *   - refs          — non-empty array of valid HTTP/HTTPS URLs.
 *   - bugs          — non-empty array of BUG-CONTEXT-NNN strings or valid URLs; context is uppercase alphanumeric.
 *   - note          — non-empty string comment about the checks in this block.
 *   - suppressed    — { since: 'YYYY-MM-DD', until: 'YYYY-MM-DD', reason?: string }: a known failure kept out of the
 *                     flaky result rate until `until`, which is required and not before `since`; needs `bugs` in the
 *                     same block.
 *
 * Any field name other than the six above is reported as unknown.
 *
 * Valid examples:
 *   it('title', req({ p: 'P1' }), async () => {})
 *   it('title', req({ p: 'P1', preconditions: ['booking created via POST'] }), async () => {})
 *   it('title', req({ bugs: ['BUG-BOOKING-002'] }), async () => {})
 *   it('title', req({ refs: ['https://jira.example.com/browse/PROJ-123'] }), async () => {})
 *   context('title', req({ note: 'asserts current behaviour pending BUG-BOOKING-002 fix' }), () => {})
 */
const { classify, isSpecFile } = require('./_test-blocks.js');

module.exports = {
  meta: {
    type: 'problem',
    docs: {
      description: 'When req({...}) is passed to a describe, context, or it block, validates p, preconditions, refs, bugs and rejects unknown fields',
      category: 'Best Practices',
      recommended: true,
    },
    schema: [],
  },
  create(context) {
    if (!isSpecFile(context.filename)) return {};
    const VALID_PRIORITIES = ['P1', 'P2', 'P3'];
    const KNOWN_FIELDS = ['p', 'preconditions', 'refs', 'bugs', 'note', 'suppressed'];
    const SUPPRESSED_FIELDS = ['since', 'until', 'reason'];
    const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
    const BUG_ID_PATTERN = /^BUG-[A-Z0-9]+-\d{3}$/;
    const URL_PATTERN = /^https?:\/\/.+/;

    function getStaticValue(node) {
      if (!node) return undefined;
      if (node.type === 'Literal') return node.value;
      return undefined;
    }

    const report = (node, message) => context.report({ node, message });
    // A spread (`...common`) may hold any field, so nothing is reported as missing next to one.
    const isSpread = (property) => property.type === 'SpreadElement';
    const isStringLiteral = (node) => node?.type === 'Literal' && typeof node.value === 'string';

    /** A non-empty array literal, each of its entries checked by `checkEntry`; `shape` is the message for a non-array. */
    function checkArray(prop, name, shape, checkEntry) {
      const node = prop.value;
      if (node.type !== 'ArrayExpression') return report(prop, shape);
      if (node.elements.length === 0) return report(prop, `req.${name} must not be an empty array.`);
      // A hole such as [,] has no node of its own, so it is reported on the array.
      node.elements.forEach((element) => (element ? checkEntry(element) : report(prop, `req.${name} must not have empty entries.`)));
    }

    function checkPriority(prop) {
      const pVal = getStaticValue(prop.value);
      if (pVal !== undefined && !VALID_PRIORITIES.includes(pVal)) report(prop, `req.p must be one of: ${VALID_PRIORITIES.join(', ')}. Got: "${pVal}".`);
    }

    function checkPreconditions(prop) {
      checkArray(prop, 'preconditions', "req.preconditions must be an array of strings, e.g. preconditions: ['booking created via POST'].", (element) => {
        if (!isStringLiteral(element)) report(element, 'Each entry in req.preconditions must be a string literal.');
        else if (element.value.trim() === '') report(element, 'req.preconditions entries must not be empty strings.');
      });
    }

    function checkRefs(prop) {
      checkArray(prop, 'refs', "req.refs must be an array of URLs, e.g. refs: ['https://jira.example.com/browse/PROJ-123'].", (element) => {
        if (!isStringLiteral(element)) report(element, 'Each entry in req.refs must be a string literal URL.');
        else if (!URL_PATTERN.test(element.value)) report(element, `req.refs entries must be valid HTTP/HTTPS URLs. Got: "${element.value}".`);
      });
    }

    function checkBugs(prop) {
      checkArray(prop, 'bugs', "req.bugs must be an array, e.g. bugs: ['BUG-BOOKING-002'].", (element) => {
        const val = getStaticValue(element);
        if (val !== undefined && !BUG_ID_PATTERN.test(val) && !URL_PATTERN.test(val)) {
          report(element, `req.bugs entries must match BUG-CONTEXT-NNN format, where CONTEXT is uppercase alphanumeric, or be a valid URL. Got: "${val}".`);
        }
      });
    }

    function checkNote(prop) {
      if (!isStringLiteral(prop.value)) report(prop, "req.note must be a string literal, e.g. note: 'asserts current behaviour pending fix'.");
      else if (prop.value.value.trim() === '') report(prop, 'req.note must not be an empty string.');
    }

    /** True for a real calendar date: Date.parse alone accepts 2026-02-31 and reads it as 3 March. */
    function isCalendarDate(value) {
      const time = DATE_PATTERN.test(value) ? Date.parse(value) : NaN;
      return !Number.isNaN(time) && new Date(time).toISOString().startsWith(value);
    }

    /** The `YYYY-MM-DD` value of a suppressed date field, reporting one that is not a date; undefined when absent or invalid. */
    function suppressedDate(fields, key) {
      if (!fields[key]) return undefined;
      const value = getStaticValue(fields[key].value);
      if (typeof value === 'string' && isCalendarDate(value)) return value;
      report(fields[key], `req.suppressed.${key} must be a date string 'YYYY-MM-DD'.`);
      return undefined;
    }

    /** A known failure kept out of the flaky report: dated, time-boxed by a required `until`, and explained by `bugs`. */
    function checkSuppressed(prop, reqProps, reqHasSpread) {
      if (prop.value.type !== 'ObjectExpression') {
        report(prop, "req.suppressed must be an object, e.g. suppressed: { since: '2026-12-07', until: '2027-01-06', reason: '...' }.");
        return;
      }
      const fields = Object.fromEntries(prop.value.properties.filter((field) => field.key).map((field) => [field.key.name || field.key.value, field]));
      for (const key of Object.keys(fields).filter((name) => !SUPPRESSED_FIELDS.includes(name))) {
        report(fields[key], `Unknown field "${key}" in req.suppressed. Allowed fields: ${SUPPRESSED_FIELDS.join(', ')}.`);
      }
      const hasSpread = prop.value.properties.some(isSpread);
      const since = suppressedDate(fields, 'since');
      const until = suppressedDate(fields, 'until');
      if (!fields.since && !hasSpread) report(prop, "req.suppressed.since is required: the date the failure was suppressed, 'YYYY-MM-DD'.");
      if (!fields.until && !hasSpread) report(prop, "req.suppressed.until is required: a suppression is time-boxed, so give the date its bug should be fixed by, 'YYYY-MM-DD'.");
      if (since && until && until < since) report(fields.until, 'req.suppressed.until must not be before req.suppressed.since.');
      const reason = fields.reason && getStaticValue(fields.reason.value);
      if (fields.reason && (typeof reason !== 'string' || reason.trim() === '')) report(fields.reason, 'req.suppressed.reason must be a non-empty string literal.');
      if (!reqProps.bugs && !reqHasSpread) report(prop, "req.suppressed needs req.bugs in the same block: name the bug that makes the test fail, e.g. bugs: ['BUG-CART-001'].");
    }

    const FIELD_CHECKS = { p: checkPriority, preconditions: checkPreconditions, refs: checkRefs, bugs: checkBugs, note: checkNote, suppressed: checkSuppressed };

    /** Validate each field of a req object literal and reject unknown ones. */
    function checkReqFields(reqObject) {
      const reqProps = Object.fromEntries(reqObject.properties.filter((prop) => !isSpread(prop)).map((prop) => [prop.key.name || prop.key.value, prop]));
      for (const [key, prop] of Object.entries(reqProps)) {
        if (FIELD_CHECKS[key]) FIELD_CHECKS[key](prop, reqProps, reqObject.properties.some(isSpread));
        else report(prop, `Unknown field "${key}" in req. Allowed fields: ${KNOWN_FIELDS.join(', ')}.`);
      }
    }

    function checkReqConfigBlock(node) {
      const args = node.arguments;
      // Playwright signature: block(title, [details], fn); details is req({...}) or a TestDetails object.
      const details = args.length >= 3 ? args[1] : null;
      if (!details) return;

      if (details.type === 'ObjectExpression') {
        const legacy = details.properties.find((prop) => prop.key && (prop.key.name === 'req' || prop.key.value === 'req'));
        if (legacy) context.report({ node: legacy, message: 'Pass requirement metadata as req({...}) — Playwright ignores a { req: {...} } details key.' });
        return;
      }
      if (details.type !== 'CallExpression' || details.callee.type !== 'Identifier' || details.callee.name !== 'req') return;

      const reqProp = { value: details.arguments[0] || { type: 'ObjectExpression', properties: [] } };

      // ── req() takes one object literal ─────────────────────────────────────
      if (reqProp.value.type !== 'ObjectExpression') {
        context.report({
          node: details,
          message: "req() takes one object literal, e.g. req({ p: 'P1' }).",
        });
        return;
      }

      checkReqFields(reqProp.value);
    }

    return {
      CallExpression(node) {
        const block = classify(node, context.sourceCode);
        if (block && block.level !== 'hook') checkReqConfigBlock(node);
      },
    };
  },
};
