# University catalog audit — 2026-12-30

## Scope

This is a school-only documentation correction on commit `c03f56fcc8f6fb823c441367560754b3be5655e6`. It does not alter maps, simulator runtime, enrollment storage, learner records, or production deployment.

## Evidence

- The eight curriculum sources contain 9, 9, 9, 9, 9, 9, 9 and 4 headings respectively: 67 plans total.
- The seven named tracks therefore contain 63 plans; Extra credit contains 4.
- `institute/coursework/catalog.mjs` parses each subject source, rejects duplicate IDs, requires 19 numbered rows per plan, checks four distinct choices per question, and enforces the 80% mastery threshold.
- The public practice module supplies five ungraded checks per plan (335 checks total) and returns explanations for every attempted item. Scores are not persisted.
- The existing 154-question practice bank remains a separate legacy surface.

## Release status

- Branch: `school/catalog-audit-20261230-1558`
- Source baseline: `c03f56fcc8f6fb823c441367560754b3be5655e6` (branch tip is the audit result)
- Published: no
- Main merge: held
- Reason: standing release freeze; independent school/gallery gates are not all green, and shared main workflows previously failed. This branch is documentation-only and does not qualify for a production release by itself.

## Next validation

Run the repository’s school test suite and the independent simulator/browser gate from the current main before any school-only publication. Preserve the private Site and do not represent catalog counts as learner outcomes, accreditation, or credentials.
