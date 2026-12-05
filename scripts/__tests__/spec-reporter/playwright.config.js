// A browserless project for scripts/__tests__/spec-reporter.test.js: one passing, skipped, failing, and not-executed test.
const os = require('os');
const path = require('path');
const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: __dirname,
  testMatch: 'sample.spec.js',
  outputDir: path.join(os.tmpdir(), 'spec-reporter-test-results'),
  workers: 1,
  reporter: [[path.join(__dirname, '..', '..', 'spec-reporter.js')]],
  projects: [{ name: 'sample' }],
});
