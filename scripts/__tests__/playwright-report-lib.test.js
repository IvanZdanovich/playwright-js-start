const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { readPlaywrightReports } = require('../playwright-report-lib');

/** The one failed test of a report written by a checkout at `root`. */
function failedTest(root, attachmentPath) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'playwright-report-'));
  try {
    const result = { status: 'failed', attachments: [{ contentType: 'image/png', path: attachmentPath }] };
    const spec = { title: 'fails', tests: [{ status: 'unexpected', results: [result] }] };
    const report = { config: { configFile: path.join(root, 'playwright.config.js'), rootDir: path.join(root, 'playwright') }, suites: [{ file: 'a.spec.js', title: 'a.spec.js', specs: [spec] }] };
    fs.writeFileSync(path.join(dir, 'results.json'), JSON.stringify(report));
    const [{ file, tests }] = readPlaywrightReports(dir);
    return { file, attachment: tests[0].attachments[0].path };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

test('a report of another checkout, such as a CI container, points at the same files in this one', () => {
  const here = path.resolve('test-results/a/shot.png');
  const expected = { file: 'playwright/a.spec.js', attachment: here };
  assert.deepEqual(failedTest('/__w/repo/repo', '/__w/repo/repo/test-results/a/shot.png'), expected);
  assert.deepEqual(failedTest(process.cwd(), here), expected);
  assert.equal(failedTest('/__w/repo/repo', '/elsewhere/shot.png').attachment, '/elsewhere/shot.png');
});
