// @ts-check
const { defineConfig, devices } = require('@playwright/test');
const { getEnvironment } = require('./config/environments');
const { TIMEOUTS } = require('./playwright/constants/timeouts');

const environment = getEnvironment();
const browserProjects = {
  chromium: devices['Desktop Chrome'],
  chrome: { ...devices['Desktop Chrome'], channel: 'chrome' },
  edge: { ...devices['Desktop Edge'], channel: 'msedge' },
  firefox: devices['Desktop Firefox'],
  webkit: devices['Desktop Safari'],
};
const browser = process.env.BROWSER || 'chromium';
if (!browserProjects[browser]) {
  throw new Error(`Invalid BROWSER "${browser}". Valid options: ${Object.keys(browserProjects).join(', ')}`);
}
const browserUse = { ...browserProjects[browser], viewport: { width: 1600, height: 1200 } };

module.exports = defineConfig({
  testDir: './playwright',
  // Files run in parallel across workers; tests inside one file run in order in one worker.
  // Every spec also declares `mode: 'serial'`, because contexts build on each other's state.
  fullyParallel: false,
  workers: process.env.PARALLEL_STREAMS ? Number(process.env.PARALLEL_STREAMS) : undefined,
  forbidOnly: Boolean(process.env.CI),
  // No retries, as in the Cypress source: a passing retry would turn the run green and keep its failure out of the
  // results. Flakiness is measured across runs. If retries are ever enabled, the CI collector records the tests that
  // needed one under `retried`.
  retries: 0,
  timeout: 60_000,
  expect: { timeout: TIMEOUTS.uiAssertion },
  outputDir: 'test-results',
  // spec-reporter prints each file as a describe/context/it tree; pass --reporter=list for live per-test lines.
  // local-run-reporter saves each local run for the dashboard's Local runs tab, after the JSON report is written.
  reporter: [['./scripts/spec-reporter.js'], ['json', { outputFile: 'reports/results.json' }], ['html', { outputFolder: 'reports/html', open: 'never' }], ['./scripts/local-run-reporter.js']],
  use: {
    baseURL: environment.baseUrl,
    testIdAttribute: 'data-test',
    actionTimeout: TIMEOUTS.uiCommand,
    navigationTimeout: TIMEOUTS.pageLoad,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'integration-api', testMatch: /integration\/api\/.*\.api\.spec\.js$/ },
    { name: 'integration-ui', testMatch: /integration\/ui\/.*\.ui\.spec\.js$/, use: browserUse },
    { name: 'e2e-ui', testMatch: /e2e\/ui\/.*\.ui\.spec\.js$/, use: browserUse },
  ],
});
