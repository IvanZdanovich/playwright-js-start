/**
 * Playwright reporter that saves each local run for the dashboard's Local runs tab (scripts/local-runs-lib.js): when
 * every reporter has finished, it copies reports/results.json and the run's test-results/ files into
 * reports/local-runs/<run>/. It saves nothing in CI (CI=true), with LOCAL_RUN_ARCHIVE=off, or when no test ran
 * (`--list`, or a filter that matched nothing).
 *
 * Used by playwright.config.js. Delete saved runs from the dashboard or with `npm run local-runs`.
 */
const localRuns = require('./local-runs-lib');

class LocalRunReporter {
  constructor() {
    this.startedAt = Date.now();
    this.stats = { passed: 0, failed: 0, pending: 0 };
  }

  onBegin(config) {
    this.startedAt = Date.now();
    // The browser the UI projects use (a channel such as "chrome" names it more exactly than "chromium").
    // Device presets name the browser as defaultBrowserType; an explicit browserName overrides it.
    const use = config.projects.map((project) => project.use || {}).find((options) => options.browserName || options.defaultBrowserType);
    this.browser = use ? use.channel || use.browserName || use.defaultBrowserType : '';
  }

  onTestEnd(test, result) {
    // Count each test once, by its final result (a retried test ends more than once).
    if (result.retry < test.retries && result.status !== 'passed' && result.status !== 'skipped') return;
    if (result.status === 'passed') this.stats.passed += 1;
    else if (result.status === 'skipped') this.stats.pending += 1;
    else this.stats.failed += 1;
  }

  onExit() {
    const ran = this.stats.passed + this.stats.failed + this.stats.pending;
    if (ran === 0 || !localRuns.archivingEnabled()) return;
    try {
      const id = localRuns.archiveLocalRun({ startedAt: this.startedAt, env: process.env.TARGET_ENV || 'dev', browser: this.browser, stats: this.stats });
      if (id) console.log(`Saved local run ${id} (npm run dashboard, Local runs tab).`);
    } catch (error) {
      console.warn(`Could not save the local run: ${error.message}`);
    }
  }

  printsToStdio() {
    return false;
  }
}

module.exports = LocalRunReporter;
