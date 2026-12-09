/**
 * Runs a browserless sample project through scripts/spec-reporter.js and checks the printed tree.
 * Run: npm run test:scripts
 */
const path = require('path');
const { spawnSync } = require('child_process');
const { test } = require('node:test');
const assert = require('node:assert/strict');

const ROOT = path.resolve(__dirname, '..', '..');
const CONFIG = path.join(__dirname, 'spec-reporter', 'playwright.config.js');

const run = spawnSync(process.execPath, [require.resolve('@playwright/test/cli'), 'test', '-c', CONFIG], {
  cwd: ROOT,
  encoding: 'utf8',
  env: { ...process.env, FORCE_COLOR: '0', CI: '' },
});
const output = run.stdout;
const [tree, details = ''] = output.split(/\n {2}\d+ passing/);
const lines = tree.split('\n');

test('the run fails because the sample has a failing test', () => {
  assert.equal(run.status, 1, output + run.stderr);
});

test('each describe and context title is printed once, with its tests indented under it', () => {
  assert.equal(lines.filter((line) => line.includes('Cart: Given a cart')).length, 1);
  assert.equal(lines.filter((line) => line.includes('Cart.R: When it opens')).length, 1);
  assert.ok(lines.includes('  sample › scripts/__tests__/spec-reporter/sample.spec.js'), tree);
  assert.ok(lines.includes('    Cart: Given a cart'), tree);
  assert.ok(lines.includes('      Cart.R: When it opens'), tree);
  assert.ok(lines.includes('        ✓ Cart.R: Then the title shows'), tree);
});

test('a declared skip, a failure, and tests stopped by the failure are told apart', () => {
  assert.ok(lines.includes('        - Cart.R: Then a later check'), tree);
  assert.ok(lines.includes('        ✗ 1) Cart.R: Then the total is right'), tree);
  assert.ok(lines.includes('        ○ Cart.R: Then the badge shows (not executed)'), tree);
  assert.ok(lines.includes('        ○ Cart.R: Then it is empty (not executed)'), tree);
});

test('the summary counts each state and the failure is listed in full', () => {
  assert.match(output, /\n {2}1 passing \(/);
  assert.match(details, /\n {2}1 pending\n {2}1 failing\n {2}2 not executed\n/);
  assert.match(details, /\n {2}1\) sample › scripts\/__tests__\/spec-reporter\/sample\.spec\.js\n/);
  assert.match(details, /Cart\.R: Then the total is right:\n/);
  assert.match(details, /Expected: 3/);
  assert.match(details, /at scripts\/__tests__\/spec-reporter\/sample\.spec\.js:13:/);
  assert.doesNotMatch(details, /> 13 \|/, 'the source excerpt is left out; the location points to the line');
});
