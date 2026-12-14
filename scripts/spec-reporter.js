/**
 * Mocha-style "spec" reporter for Playwright: each spec file prints as a tree, so every `describe` and `context`
 * title appears once, with its `it` results indented under it. Failures are numbered in the tree and listed in full
 * after the summary, as the error message and its `at file:line:col` location (no source excerpt).
 *
 *   integration-ui › playwright/integration/ui/cart-page.ui.spec.js
 *     CartPage: Given STANDARD user on Cart page ...
 *       CartPage.STANDARD: When user visits the page
 *         ✓ CartPage.STANDARD: Then Cart page URL should be displayed
 *         - CartPage.Footer.STANDARD: Then Terms Of Service link should be displayed
 *         ✗ 1) CartPage.STANDARD: Then Checkout button is displayed
 *         ○ CartPage.STANDARD: Then ... (not executed)
 *
 * Files run in parallel workers, so a file prints when its last test ends; its lines never interleave with another
 * file's. `- ` marks a declared skip; `○` marks a test that did not run because an earlier test in its serial file
 * failed (the sign-off report's "Not Executed"). Durations are shown for tests slower than SLOW_MS.
 *
 * Used by playwright.config.js. For live per-test output while debugging, run with `--reporter=list`.
 */
const path = require('path');

const SLOW_MS = 1000;
/** ANSI colour codes, stripped from Playwright's error messages when colour is off. */
const ANSI = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, 'g');

function colourEnabled() {
  if ('NO_COLOR' in process.env) return false;
  if (process.env.FORCE_COLOR !== undefined) return process.env.FORCE_COLOR !== '0' && process.env.FORCE_COLOR !== 'false';
  return Boolean(process.stdout.isTTY) || process.env.GITHUB_ACTIONS === 'true';
}

function formatDuration(ms) {
  if (ms < 1000) return `${Math.round(ms)}ms`;
  const seconds = Math.round(ms / 1000);
  return seconds < 60 ? `${seconds}s` : `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
}

function fileSuiteOf(test) {
  let suite = test.parent;
  while (suite && suite.type !== 'file') suite = suite.parent;
  return suite;
}

/** A test result is final when no retry follows it. */
function isFinal(test, result) {
  return result.status === 'skipped' || result.status === test.expectedStatus || result.retry >= test.retries;
}

/** passed | failed | flaky | skipped (declared) | notRun (not executed: an earlier serial test failed, or the run stopped). */
function stateOf(test, result) {
  if (!result) return 'notRun';
  const outcome = test.outcome();
  if (outcome === 'unexpected') return 'failed';
  if (outcome === 'flaky') return 'flaky';
  if (outcome === 'skipped') {
    const annotations = [...test.annotations, ...(result.annotations ?? [])];
    return annotations.some((annotation) => annotation.type === 'skip' || annotation.type === 'fixme') ? 'skipped' : 'notRun';
  }
  return 'passed';
}

class SpecReporter {
  constructor() {
    const enabled = colourEnabled();
    const paint = (code) => (text) => (enabled ? `\x1b[${code}m${text}\x1b[0m` : text);
    this.colour = { green: paint(32), red: paint(31), yellow: paint(33), cyan: paint(36), grey: paint(90), bold: paint(1) };
    this.plain = (text) => (enabled ? text : String(text).replace(ANSI, ''));
    this.files = new Map();
    this.failures = [];
    this.counts = { passed: 0, failed: 0, flaky: 0, skipped: 0, notRun: 0 };
  }

  printsToStdio() {
    return true;
  }

  write(text = '') {
    process.stdout.write(`${text}\n`);
  }

  onBegin(config, suite) {
    for (const project of suite.suites) {
      for (const file of project.suites) this.files.set(file, { remaining: file.allTests().length, results: new Map(), printed: false });
    }
    const total = suite.allTests().length;
    const shard = config.shard ? `, shard ${config.shard.current} of ${config.shard.total}` : '';
    this.write();
    this.write(`  Running ${total} test${total === 1 ? '' : 's'} using ${config.workers} worker${config.workers === 1 ? '' : 's'}${shard}`);
  }

  onTestEnd(test, result) {
    if (!isFinal(test, result)) return;
    const file = this.files.get(fileSuiteOf(test));
    if (!file || file.results.has(test)) return;
    file.results.set(test, result);
    file.remaining -= 1;
    if (file.remaining === 0) this.printFile(fileSuiteOf(test));
  }

  onError(error) {
    this.write();
    this.write(this.colour.red(`  Error: ${this.plain(error.message ?? error.value ?? 'unknown error')}`));
    if (error.location) this.write(this.colour.grey(`  at ${this.location(error.location)}`));
  }

  onEnd(result) {
    for (const [file, entry] of this.files) if (!entry.printed && file.allTests().length > 0) this.printFile(file);
    const { green, red, yellow, cyan, grey } = this.colour;
    this.write();
    this.write(green(`  ${this.counts.passed + this.counts.flaky} passing`) + grey(` (${formatDuration(result.duration)})`));
    if (this.counts.skipped) this.write(cyan(`  ${this.counts.skipped} pending`));
    if (this.counts.failed) this.write(red(`  ${this.counts.failed} failing`));
    if (this.counts.notRun) this.write(grey(`  ${this.counts.notRun} not executed`));
    if (this.counts.flaky) this.write(yellow(`  ${this.counts.flaky} flaky (passed on retry)`));
    if (result.status === 'interrupted') this.write(yellow('  Run interrupted'));
    if (result.status === 'timedout') this.write(red('  Global timeout reached'));
    this.failures.forEach((failure, index) => this.printFailure(failure, index + 1));
    this.write();
  }

  /** Relative to the working directory when inside it, absolute otherwise. */
  displayPath(file) {
    const relative = path.relative(process.cwd(), file);
    return relative.startsWith('..') || path.isAbsolute(relative) ? file : relative;
  }

  location(location) {
    return `${this.displayPath(location.file)}:${location.line}:${location.column}`;
  }

  printFile(fileSuite) {
    const entry = this.files.get(fileSuite);
    entry.printed = true;
    const project = fileSuite.parent?.title;
    const file = this.displayPath(fileSuite.location?.file ?? fileSuite.title);
    this.write();
    const projectPrefix = project ? project + ' › ' : '';
    this.write(this.colour.bold(`  ${projectPrefix}${file}`));
    this.printSuite(fileSuite, entry, 2);
  }

  printSuite(suite, entry, depth) {
    for (const child of suite.entries()) {
      if (child.type === 'test') this.printTest(child, entry.results.get(child), depth);
      else {
        this.write(`${'  '.repeat(depth)}${child.title}`);
        this.printSuite(child, entry, depth + 1);
      }
    }
  }

  printTest(test, result, depth) {
    const { green, red, yellow, cyan, grey } = this.colour;
    const indent = '  '.repeat(depth);
    const state = stateOf(test, result);
    this.counts[state] += 1;
    const slow = result && result.duration >= SLOW_MS ? yellow(` (${formatDuration(result.duration)})`) : '';
    if (state === 'passed') this.write(`${indent}${green('✓')} ${grey(test.title)}${slow}`);
    if (state === 'flaky') this.write(`${indent}${yellow('✓')} ${test.title}${yellow(' (flaky, passed on retry ' + result.retry + ')')}${slow}`);
    if (state === 'skipped') this.write(`${indent}${cyan('- ' + test.title)}`);
    if (state === 'notRun') this.write(`${indent}${grey('○ ' + test.title + ' (not executed)')}`);
    if (state === 'failed') {
      this.failures.push({ test, result });
      this.write(`${indent}${red('✗ ' + this.failures.length + ') ' + test.title)}${slow}`);
    }
  }

  printFailure({ test, result }, number) {
    const { red, grey, bold } = this.colour;
    const file = fileSuiteOf(test);
    const project = file.parent?.title;
    // titlePath: ['', project, file title, ...describe/context titles, test title]
    const titles = test.titlePath().slice(3);
    this.write();
    const projectPrefix = project ? project + ' › ' : '';
    this.write(bold(`  ${number}) ${projectPrefix}${this.displayPath(file.location?.file ?? file.title)}`));
    titles.forEach((title, index) => this.write(`${'  '.repeat(index + 2)} ${index === titles.length - 1 ? title + ':' : title}`));
    const errors = result.errors?.length ? result.errors : [result.error].filter(Boolean);
    const pad = (text) =>
      this.plain(text)
        .split('\n')
        .map((line) => (line.trim() ? `     ${line}` : ''))
        .join('\n');
    for (const error of errors) {
      this.write();
      this.write(red(pad(error.message ?? error.value ?? 'Test failed')));
      if (error.location) this.write(grey(`     at ${this.location(error.location)}`));
    }
    const files = (result.attachments ?? []).filter((attachment) => attachment.path);
    for (const attachment of files) this.write(grey(`     ${attachment.name}: ${this.displayPath(attachment.path)}`));
  }
}

module.exports = SpecReporter;
