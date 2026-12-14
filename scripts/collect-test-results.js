#!/usr/bin/env node
/**
 * Collect Test Results
 *
 * Reads the Playwright JSON report (merged across shards in CI),
 * extracts per-test outcomes, and appends a single run entry to the
 * persistent JSONL ledger on the orphan `test-results` branch.
 *
 * Runs only in CI (process.env.CI === 'true'). Local runs are skipped
 * to keep the ledger free of non-reproducible local data.
 *
 * The ledger lives on a dedicated orphan branch so it never touches
 * the working tree or protected branches.
 *
 * Usage (CI):
 *   node scripts/collect-test-results.js [--reports <file-or-dir>]
 *
 * Defaults:
 *   --reports  reports/results.json
 */

const { readPlaywrightReports } = require('./playwright-report-lib');
const fs = require('fs');
const path = require('path');
const { gitExecFileSync } = require('./git-exec-lib');

const WORKSPACE = process.cwd();
const RESULTS_BRANCH = 'test-results';
const LEDGER_FILENAME = 'test-run-history.jsonl';
const PUSH_MAX_RETRIES = 3;
const DEFAULT_MAX_RUNS = 100;

const args = process.argv.slice(2);

function argValue(flag, fallback) {
  const idx = args.indexOf(flag);
  return idx !== -1 && idx + 1 < args.length ? args[idx + 1] : fallback;
}

const REPORTS_PATH = path.resolve(WORKSPACE, argValue('--reports', 'reports/results.json'));

/**
 * Rolling-window retention: keep at most this many of the most recent runs in
 * the ledger. The newest run plus the previous (MAX_RUNS - 1) are retained;
 * older lines are dropped on every append. A value <= 0 disables retention
 * (unbounded ledger). Configurable via --max-runs flag or RESULTS_MAX_RUNS env.
 */
const MAX_RUNS = (() => {
  const parsed = parseInt(argValue('--max-runs', process.env.RESULTS_MAX_RUNS || String(DEFAULT_MAX_RUNS)), 10);
  return Number.isNaN(parsed) ? DEFAULT_MAX_RUNS : parsed;
})();

/**
 * Run a git command via execFileSync, returning stdout. Returns null on failure.
 * Avoids shell-injection: args are passed as an array, never interpolated.
 */
// GitHub workflow commands end at a newline and decode %-escapes, so a raw message could break the annotation or
// inject another command. Escape the three characters GitHub documents for command data.
function escapeWorkflowCommand(text) {
  return String(text).replaceAll('%', '%25').replaceAll('\r', '%0D').replaceAll('\n', '%0A');
}

// stderr of the last failed git call, so a hard failure can name its real cause.
let lastGitError = '';

function git(args) {
  try {
    // Capture stderr (stdio pipe) rather than letting it inherit the parent's:
    // this helper intentionally swallows failures and returns null, so probes
    // against a not-yet-created branch (fetch/show/rev-parse on first run)
    // shouldn't spill benign `fatal:` lines into the build log. Genuine push
    // failures are surfaced separately by appendToLedger.
    return gitExecFileSync(args, {
      cwd: WORKSPACE,
      encoding: 'utf8',
      stdio: ['pipe', 'pipe', 'pipe'],
    }).trim();
  } catch (error) {
    lastGitError = String(error.stderr || error.message || '')
      .trim()
      .split('\n')[0];
    return null;
  }
}

/**
 * Resolve the branch name from the CI environment.
 *
 * CI checks out a specific commit in a DETACHED HEAD state, so
 * `git rev-parse --abbrev-ref HEAD` returns the literal `HEAD` rather than the
 * branch. Each provider exposes the true ref via env vars instead. Azure's
 * `BUILD_SOURCEBRANCH` is the full ref (`refs/heads/feature/x`), so the
 * `refs/heads/` prefix is stripped; PR builds fall back to the source branch.
 * Returns an empty string when no CI branch var is set (local runs).
 */
function ciBranch() {
  const strip = (ref) => (ref ? ref.replace(/^refs\/heads\//, '').replace(/^refs\/pull\//, 'pull/') : '');

  return (
    strip(process.env.SYSTEM_PULLREQUEST_SOURCEBRANCH) || // Azure DevOps (PR builds)
    strip(process.env.BUILD_SOURCEBRANCH) || // Azure DevOps (full ref)
    process.env.GITHUB_HEAD_REF || // GitHub Actions (PR source)
    process.env.GITHUB_REF_NAME || // GitHub Actions (push/ref name)
    process.env.CI_COMMIT_REF_NAME || // GitLab CI
    process.env.CIRCLE_BRANCH || // CircleCI
    process.env.BRANCH_NAME || // Jenkins (multibranch)
    ''
  );
}

/**
 * Recover the branch name from git when HEAD is detached.
 *
 * CI checks out a detached commit but still fetches the branch into
 * `refs/remotes/origin/<branch>`, so a remote ref usually points exactly at
 * HEAD. This works even when the CI branch env vars are unavailable — e.g. when
 * the collector runs inside a Docker container that doesn't forward them.
 * Returns an empty string when no remote ref points at HEAD (e.g. a synthetic
 * PR merge commit).
 */
function gitBranchFromRef() {
  const refs = git(['for-each-ref', '--points-at', 'HEAD', '--format=%(refname:short)', 'refs/remotes/origin']);
  if (!refs) return '';
  return (
    refs
      .split('\n')
      .map((r) => r.trim())
      // Keep only real branches (origin/<name>); this drops the symbolic
      // `origin/HEAD` ref, whose short form is the bare remote name `origin`.
      .filter((r) => r.startsWith('origin/'))
      .map((r) => r.replace(/^origin\//, ''))
      .find((r) => r && r !== 'HEAD') || ''
  );
}

/**
 * Read git metadata for the current HEAD.
 *
 * Prefers the local branch name; when git reports a detached `HEAD` (the CI
 * checkout default), falls back to the CI-provided branch, then to a git remote
 * ref that points at HEAD, so feature/PR runs are recorded with their real
 * branch rather than a useless `HEAD`. Only records `unknown` when every source
 * fails — never the literal `HEAD`.
 */
function gitMeta() {
  const localBranch = git(['rev-parse', '--abbrev-ref', 'HEAD']);
  const branch = (localBranch && localBranch !== 'HEAD' && localBranch) || ciBranch() || gitBranchFromRef() || 'unknown';

  return {
    branch,
    commit: git(['rev-parse', '--short', 'HEAD']) || 'unknown',
  };
}

/**
 * Read the existing ledger content directly from the remote orphan branch.
 * Returns empty string if the branch or file doesn't exist yet.
 */
function readLedgerFromBranch() {
  git(['fetch', 'origin', RESULTS_BRANCH]);
  return git(['show', `origin/${RESULTS_BRANCH}:${LEDGER_FILENAME}`]) || '';
}

/**
 * Resolve a unique per-execution build identifier from the CI environment.
 *
 * Uniqueness must survive two scenarios that otherwise collide:
 *   1. Two distinct executions of the same commit/env (e.g. a PR run and the
 *      daily scheduled run landing in the same minute).
 *   2. A re-run of the same pipeline. Providers reuse the base build id across
 *      re-runs, so the *attempt* number is folded in to keep each re-run
 *      distinct — repeated executions are precisely the flaky-test signal.
 *
 * Returns an empty string only when no CI build id is exposed at all, in which
 * case resolveRunId() falls back to a high-entropy timestamp.
 */
function ciBuildId() {
  const attempt = (base, n) => (base ? `${base}-${n || '1'}` : '');

  return (
    attempt(process.env.BUILD_BUILDID, process.env.SYSTEM_JOBATTEMPT) || // Azure DevOps
    attempt(process.env.GITHUB_RUN_ID, process.env.GITHUB_RUN_ATTEMPT) || // GitHub Actions
    process.env.CI_PIPELINE_ID || // GitLab CI
    process.env.CIRCLE_WORKFLOW_ID || // CircleCI
    process.env.BUILD_NUMBER || // Jenkins
    ''
  );
}

/**
 * Build the per-execution runId used for ledger deduplication.
 *
 * The runId must be identical across retries of THIS collection process (so a
 * retried step never double-records) yet distinct across separate executions
 * (so no real run is ever dropped as a false duplicate).
 *
 * Precedence:
 *   1. RESULTS_RUN_ID — explicit override; the single source of truth when CI
 *      can inject a guaranteed-unique, retry-stable id.
 *   2. CI build id — unique per execution and stable across step retries, so it,
 *      not the timestamp, guarantees uniqueness.
 *   3. No build id — fall back to a millisecond-precision timestamp plus process
 *      id so two distinct executions on the same commit/env cannot collide.
 */
function resolveRunId({ commit, env, timestamp }) {
  if (process.env.RESULTS_RUN_ID) return process.env.RESULTS_RUN_ID;

  const buildId = ciBuildId();
  if (buildId) return `${timestamp.slice(0, 10)}-${commit}-${env}-${buildId}`;

  const stamp = timestamp.replace(/[-:.TZ]/g, ''); // YYYYMMDDHHMMSSmmm (millis kept for entropy)
  return `${stamp}-${commit}-${env}-p${process.pid}`;
}

/**
 * Check whether any ledger entry already carries this runId.
 *
 * Dedup is keyed on the per-execution runId — NOT on commit + env — so that
 * repeated runs of the same commit (e.g. daily scheduled runs against an
 * unchanged main, or manual re-runs) are each recorded. Those repeated
 * executions are exactly the signal flaky-test detection depends on.
 */
function isDuplicate(ledgerContent, runId) {
  const lines = ledgerContent.split('\n').filter(Boolean);
  for (const line of lines) {
    try {
      if (JSON.parse(line).runId === runId) return true;
    } catch {
      /* skip malformed line */
    }
  }
  return false;
}

/**
 * Apply rolling-window retention: keep only the most recent MAX_RUNS lines.
 * Returns the retained lines together with the number of dropped lines so the
 * caller can report on pruning. Retention is disabled when MAX_RUNS <= 0.
 */
function applyRetention(lines) {
  if (MAX_RUNS <= 0 || lines.length <= MAX_RUNS) {
    return { retained: lines, dropped: 0 };
  }
  return { retained: lines.slice(-MAX_RUNS), dropped: lines.length - MAX_RUNS };
}

/**
 * Builds a git blob → tree → orphan commit and pushes it to RESULTS_BRANCH.
 * Extracted so that the throws propagate up to the retry-loop catch in
 * appendToLedger rather than being caught in the same try block (which would
 * trigger an "exception caught locally" IDE warning).
 *
 * @param {string} tmpFile   - Path to the file whose content becomes the ledger blob.
 * @param {string} message   - Commit message for the orphan commit.
 * @returns {string} The full SHA of the newly created commit.
 */
function buildAndPushCommit(tmpFile, message) {
  const blobSha = git(['hash-object', '-w', tmpFile]);
  if (!blobSha) throw new Error(`Failed to create blob: ${lastGitError}`);

  const treeInput = `100644 blob ${blobSha}\t${LEDGER_FILENAME}\n`;
  const treeSha = gitExecFileSync(['mktree'], {
    cwd: WORKSPACE,
    encoding: 'utf8',
    input: treeInput,
    stdio: ['pipe', 'pipe', 'pipe'],
  }).trim();

  const parentSha = git(['rev-parse', `origin/${RESULTS_BRANCH}`]);

  // Orphan commit (no -p parent) keeps the branch at a single commit.
  const commitSha = git(['commit-tree', treeSha, '-m', message]);
  if (!commitSha) throw new Error('Failed to create commit');

  // Replace the branch tip with the new orphan commit. force-with-lease is a
  // compare-and-swap against the fetched tip, so concurrent pushes are
  // rejected (then retried) instead of silently overwritten. The lease is
  // only needed when the branch already exists.
  const pushArgs = ['push', 'origin', `${commitSha}:refs/heads/${RESULTS_BRANCH}`];
  if (parentSha) {
    pushArgs.push(`--force-with-lease=refs/heads/${RESULTS_BRANCH}:${parentSha}`);
  }

  gitExecFileSync(pushArgs, {
    cwd: WORKSPACE,
    encoding: 'utf8',
    stdio: ['pipe', 'pipe', 'pipe'],
  });

  return commitSha;
}

/** The ledger text with the new entry appended and the retention applied, logging the entries it prunes. */
function ledgerWith(existing, newEntryLine) {
  const { retained, dropped } = applyRetention([...existing.split('\n').filter(Boolean), newEntryLine]);
  if (dropped > 0) {
    const entries = dropped === 1 ? 'entry' : 'entries';
    console.log(`  Retention: keeping last ${MAX_RUNS} run(s), pruning ${dropped} older ${entries}.`);
  }
  return retained.join('\n') + '\n';
}

/** Log a failed push: a retry notice, or after the last attempt a warning that the run was not recorded. */
function reportPushFailure(err, attempt) {
  if (attempt < PUSH_MAX_RETRIES) {
    console.log(`  Push failed on attempt ${attempt}/${PUSH_MAX_RETRIES} (${err.message}); retrying…`);
  } else {
    console.warn(`  WARNING: failed to push ledger after ${PUSH_MAX_RETRIES} attempts: ${err.message}`);
    console.warn('  Results not recorded. Continuing without failing the build.');
    // Surface it on the run summary page too: a log line alone stays hidden behind a green job.
    if (process.env.GITHUB_ACTIONS) console.log(`::warning title=Flaky ledger not updated::${escapeWorkflowCommand(err.message)}`);
  }
}

/**
 * Append newEntryLine to the orphan ledger branch.
 *
 * The branch is kept as a SINGLE rolling orphan commit (no parent chain), so
 * commit history is permanently bounded to one commit no matter how many runs
 * accumulate. No data is lost: the ledger file already holds the last MAX_RUNS
 * runs, and each entry is self-describing (runId, timestamp, commit, buildId).
 *
 * Concurrency is preserved via `--force-with-lease`, a compare-and-swap on the
 * remote ref: the push only succeeds if the branch tip still matches the value
 * we just fetched. If a parallel pipeline pushed in between, the lease is
 * rejected and the retry loop re-fetches, re-applies retention, and rebuilds.
 *
 * Retries up to PUSH_MAX_RETRIES times. On push failure after all retries, logs
 * a warning but does NOT exit — the test verdict must not depend on ledger
 * collection success.
 */
function appendToLedger(newEntryLine, message) {
  const tmpFile = path.join(WORKSPACE, '.tmp-ledger-content');
  const newEntry = JSON.parse(newEntryLine);

  for (let attempt = 1; attempt <= PUSH_MAX_RETRIES; attempt++) {
    git(['fetch', 'origin', RESULTS_BRANCH]);
    const existing = git(['show', `origin/${RESULTS_BRANCH}:${LEDGER_FILENAME}`]) || '';

    // Guard: another parallel stream may have already pushed this run
    if (isDuplicate(existing, newEntry.runId)) {
      console.log('  Entry already pushed by a parallel stream. Skipping.');
      return true;
    }

    fs.writeFileSync(tmpFile, ledgerWith(existing, newEntryLine));

    try {
      const commitSha = buildAndPushCommit(tmpFile, message);
      console.log(`  Pushed to ${RESULTS_BRANCH} (${commitSha.slice(0, 7)}, single-commit, attempt ${attempt})`);
      return true;
    } catch (err) {
      reportPushFailure(err, attempt);
    } finally {
      if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
    }
  }

  return false;
}

/** Log the first failure of each failed spec file. */
function printFailures(failures) {
  if (failures.length === 0) return;
  console.log(`  First failure per failed spec file (${failures.length}):`);
  for (const f of failures) {
    console.log(`    - ${f.file}`);
    console.log(`      context: ${f.context.join(' > ')}`);
    console.log(`      it: ${f.it}`);
    if (f.error) console.log(`      error: ${f.error.slice(0, 120)}`);
  }
}

function main() {
  if (process.env.CI !== 'true') {
    console.log('Skipping results collection: not a CI run (CI !== "true").');
    return;
  }

  console.log('Collecting test results...');
  console.log(`  Report: ${REPORTS_PATH}`);
  console.log(`  Target branch: ${RESULTS_BRANCH}`);
  const retention = MAX_RUNS > 0 ? `last ${MAX_RUNS} run(s)` : 'unbounded';
  console.log(`  Retention: ${retention}`);

  // Collection is auxiliary telemetry gated by `always()` in CI: it runs even
  // when the test step produced no reports (crashed early, ran elsewhere, or
  // was skipped). A missing report set means "nothing to record", not a build
  // failure — mirror the non-blocking contract of appendToLedger and exit 0.
  if (!fs.existsSync(REPORTS_PATH)) {
    console.warn(`  WARNING: report not found: ${REPORTS_PATH}`);
    console.warn('  Nothing to collect (tests produced no Playwright JSON report). Skipping without failing the build.');
    return;
  }

  const specs = readPlaywrightReports(REPORTS_PATH);
  if (specs.length === 0) {
    console.warn('  WARNING: the JSON report holds no spec results.');
    console.warn('  Nothing to collect. Skipping without failing the build.');
    return;
  }

  console.log(`  Found ${specs.length} spec file(s)`);

  const env = process.env.TARGET_ENV || 'unknown';
  const { branch, commit } = gitMeta();
  const buildId = ciBuildId();
  const timestamp = new Date().toISOString();
  const runId = resolveRunId({ commit, env, timestamp });

  const existingLedger = readLedgerFromBranch();

  if (isDuplicate(existingLedger, runId)) {
    console.log(`  Run ${runId} already recorded. Skipping.`);
    return;
  }

  const aggregatedStats = { total: 0, passed: 0, failed: 0, pending: 0, skipped: 0, duration: 0 };
  const failures = [];
  const retried = [];
  const specDurations = {};
  let specCount = 0;

  for (const parsed of specs) {
    specCount++;
    aggregatedStats.total += parsed.stats.total;
    aggregatedStats.passed += parsed.stats.passed;
    aggregatedStats.failed += parsed.stats.failed;
    aggregatedStats.pending += parsed.stats.pending;
    aggregatedStats.skipped += parsed.stats.skipped;
    aggregatedStats.duration += parsed.stats.duration;
    specDurations[parsed.file] = (specDurations[parsed.file] || 0) + parsed.stats.duration;
    for (const test of parsed.tests.filter((entry) => entry.attempts > 1)) {
      retried.push({ file: parsed.file, context: test.context, it: test.it, attempts: test.attempts, state: test.state === 'passed' ? 'passed' : 'failed' });
    }

    const firstFailure = parsed.tests.find((t) => t.state === 'failed');
    if (firstFailure) {
      failures.push({
        file: parsed.file,
        context: firstFailure.context,
        it: firstFailure.it,
        duration: firstFailure.duration,
        error: firstFailure.err,
      });
    }
  }

  const entry = {
    runId,
    timestamp,
    branch,
    commit,
    buildId,
    env,
    specFiles: specCount,
    stats: aggregatedStats,
    failures,
    // Since 2.0.0, for the dashboard: tests that needed a retry, and how long each spec file ran (ms).
    retried,
    specDurations,
  };

  const newEntryLine = JSON.stringify(entry);
  const commitMsg = `chore: collect results ${runId}`;

  appendToLedger(newEntryLine, commitMsg);

  console.log('');
  console.log(`  Run recorded: ${runId}`);
  console.log(`  Spec files:        ${specCount}`);
  console.log(`  Failed spec files: ${failures.length}`);
  console.log(`  Tests total:       ${aggregatedStats.total}`);
  console.log(`  Tests passed:      ${aggregatedStats.passed}`);
  console.log(`  Tests failed:      ${aggregatedStats.failed}`);
  console.log(`  Tests pending:     ${aggregatedStats.pending}`);
  console.log(`  Needed a retry:    ${retried.length}`);
  printFailures(failures);
}

if (require.main === module) {
  main();
}

module.exports = { ciBranch, gitBranchFromRef, gitMeta, ciBuildId, escapeWorkflowCommand };
