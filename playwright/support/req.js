/**
 * Requirement metadata for an `it`, `context`, or `describe`, stored as Playwright annotations so it appears in the
 * HTML and JSON reports and in the sign-off report.
 *
 *   it('Page.ROLE: Then ...', req({ p: 'P1', bugs: ['BUG-LOGIN-001'] }), async () => { ... });
 *
 * Fields: `p` ('P1' | 'P3'; 'P2' is the default and is omitted), `preconditions`, `refs` (URLs),
 * `bugs` (BUG-CONTEXT-NNN ids or tracker URLs), `note` (why the check is shaped this way), `suppressed`
 * ({ since, until, reason? }: a time-boxed known failure the flaky-test report masks; it needs `bugs`). The dashboard and
 * `npm run report:flaky:suppress` write `suppressed` for you.
 * The `custom/verify-req-config` lint rule validates the same schema statically.
 */
const FIELD_TO_TYPE = Object.freeze({
  p: 'priority',
  preconditions: 'precondition',
  refs: 'ref',
  bugs: 'bug',
  note: 'note',
  suppressed: 'suppressed',
});

/** A suppression as one annotation text: "since 2026-12-07 until 2027-01-06: reason". */
const describeSuppression = ({ since, until, reason }) => {
  const span = until ? `since ${since} until ${until}` : `since ${since}`;
  return reason ? `${span}: ${reason}` : span;
};

export function req(fields = {}) {
  const unknown = Object.keys(fields).filter((key) => !(key in FIELD_TO_TYPE));
  if (unknown.length > 0) throw new Error(`req(): unknown field(s) ${unknown.join(', ')}`);

  const annotation = [];
  for (const [field, type] of Object.entries(FIELD_TO_TYPE)) {
    const value = fields[field];
    if (value === undefined) continue;
    const values = field === 'suppressed' ? [describeSuppression(value)] : [value].flat();
    for (const description of values) annotation.push({ type, description });
  }
  return { annotation };
}
