import js from '@eslint/js';
import globals from 'globals';
import playwright from 'eslint-plugin-playwright';
import prettierRecommended from 'eslint-plugin-prettier/recommended';
import sonarjs from 'eslint-plugin-sonarjs';
import customPlugin from './eslint-plugin-custom-rules/index.js';

// Enable every custom rule registered in the plugin's index.js so the config can never drift out of sync with the
// registered rule set. Rules default to 'error'; list only the exceptions here.
const customRuleSeverityOverrides = {
  // A warning, so a project that took only the lint rules and imports @playwright/test is told, not blocked.
  'enforce-block-keywords': 'warn',
  'find-unused-examples': 'warn',
  'verify-req-config': 'warn',
};
const customRules = Object.fromEntries(Object.keys(customPlugin.rules).map((name) => [`custom/${name}`, customRuleSeverityOverrides[name] ?? 'error']));

const SPECS = ['playwright/integration/**/*.spec.js', 'playwright/e2e/**/*.spec.js'];

export default [
  {
    ignores: ['**/node_modules', 'reports/**', 'test-results/**', '**/*.d.ts'],
  },
  js.configs.recommended,
  // The SonarQube JavaScript rules (SonarJS), so lint and the pre-commit hook report what a Sonar scan would.
  sonarjs.configs.recommended,
  prettierRecommended,
  {
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: { ...globals.node },
    },
    plugins: { custom: customPlugin },
    rules: {
      'prettier/prettier': 'warn',
      semi: ['error', 'always'],
      'no-multi-spaces': 'error',
      'no-multiple-empty-lines': 'error',
      'no-unused-vars': 'error',
      'no-use-before-define': ['error', { functions: false }],
      ...customRules,
    },
  },
  {
    files: ['**/*.cjs', 'bin/**/*.js', 'scripts/**/*.js', 'eslint-plugin-custom-rules/**/*.js', 'config/**/*.js', 'playwright.config.js', 'playwright/constants/timeouts.js'],
    languageOptions: { sourceType: 'commonjs' },
  },
  {
    files: ['scripts/report-template/**/*.js', 'scripts/dashboard/app.js'],
    languageOptions: { globals: { ...globals.browser } },
  },
  {
    files: ['playwright/**/*.js'],
    ...playwright.configs['flat/recommended'],
    // Specs use the keywords exported by playwright/support/fixtures.js; map them to the Playwright functions they are.
    settings: { playwright: { globalAliases: { test: ['it'], describe: ['context'], beforeAll: ['before'], afterAll: ['after'] } } },
    rules: {
      ...playwright.configs['flat/recommended'].rules,
      // Skipped tests are deliberate coverage markers for not-yet-automated or bug-blocked requirements.
      'playwright/no-skipped-test': 'off',
      // Empty test.skip placeholders are deliberate; custom/do-not-allow-empty-blocks guards every other test body.
      'playwright/expect-expect': 'off',
      // Layout is owned by custom/enforce-spec-blank-lines (no blank line between tests, one before a context).
      'playwright/consistent-spacing-between-blocks': 'off',
      // Reads hook names from `test.<hook>` only, so it counts bare `before` and `after` as one hook.
      // custom/enforce-block-keywords reports duplicate hooks instead.
      'playwright/no-duplicate-hooks': 'off',
      'playwright/missing-playwright-await': 'error',
      'playwright/no-wait-for-timeout': 'error',
      'playwright/no-networkidle': 'error',
      'playwright/no-force-option': 'warn',
      'playwright/no-element-handle': 'error',
      'playwright/no-page-pause': 'error',
      'playwright/no-focused-test': 'error',
      'playwright/prefer-web-first-assertions': 'error',
      'playwright/no-useless-not': 'error',
    },
  },
  {
    files: SPECS,
    rules: {
      'no-magic-numbers': ['warn', { ignore: [0, 1, -1], ignoreArrayIndexes: true }],
    },
  },
  // SonarJS rules that do not fit this framework, each for the stated reason:
  {
    rules: {
      // Flags every mention of the `it.fixme` modifier; custom/verify-todos-have-links already checks task comments.
      'sonarjs/fixme-tag': 'off',
    },
  },
  {
    // The CLI and the parallel runner start npm, npx, and git by name from the user's PATH on purpose; scripts/git-exec-lib.js
    // resolves git from fixed directories where it matters.
    files: ['bin/**/*.js'],
    rules: { 'sonarjs/no-os-command-from-path': 'off' },
  },
  {
    // Specs assert through commands (verify… helpers), which the rule cannot see, and skip blocked checks with it.skip and
    // req bugs on purpose.
    files: SPECS,
    rules: { 'sonarjs/assertions-in-tests': 'off', 'sonarjs/no-skipped-tests': 'off' },
  },
  {
    // A fixture the spec-reporter test runs: its trivial and skipped tests are the input under test.
    files: ['scripts/__tests__/spec-reporter/**'],
    rules: { 'sonarjs/no-trivial-assertions': 'off', 'sonarjs/no-skipped-tests': 'off', 'sonarjs/assertions-in-tests': 'off' },
  },
];
