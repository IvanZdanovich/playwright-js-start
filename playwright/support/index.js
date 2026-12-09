/**
 * The single import for specs: a spec imports `describe`, `it`, `req`, `l10n`, and the rest from `../../support`.
 *
 * Each name still lives in its own file, and commands, fixtures, and scripts import those files directly. Only specs
 * import this one, so nothing it re-exports can import it back. Examples and constraints are not re-exported: a spec
 * imports them by file, which shows where each asserted value comes from.
 */
export { describe, context, it, before, after, beforeEach, afterEach, expect } from './fixtures';
export { req } from './req';
export { l10n } from './l10n';
export { colours } from './colours';
export { api, pages, external } from './urls';
export { getUserDataByRole } from './users';
export { userRoles } from '../constants/user-roles';
