# THE DON — Garden vehicle save receipt (reserve only)

2026-12-29 · Arsenal engineering · parent dd6fc5171f1a67e2fadb95afa31d86dff4797f15

## Improvement
A non-throwing localStorage setItem was treated as proof that a completed course or relief best persisted. The previous code acknowledged pending records using its tentative write profile, even if a competing tab immediately replaced the record, the storage adapter discarded the write, or the confirmation read was unavailable. This could display a false saved receipt and lose the only pending score.

The new completion path reads the authoritative profile once after a successful write. It reports persisted only if the pending course/support bests are visible, returns the latest readable profile including independently updated Garden fields, and otherwise retains pending values for explicit retry. No second write is attempted during readback. Once a fresh read confirms the bests, later Garden resets do not resurrect acknowledged scores. The existing preflight guard and bounded retry remain unchanged. No storage schema, score rules, UI markup, character, campaign, dialogue, audio, terrain, or unrelated-game changes.

This is a conservative readback, not an atomic cross-tab transaction. localStorage cannot guarantee that a value remains unchanged after confirmation, or prevent an update in the interval between preflight and write.

## Executed evidence
Native workspace connection failed (Noise relay reset). The JavaScript implementation and exact fetched test source were exercised in the available V8 isolate using individual ESM-to-function scopes and a synchronous test/strict-assertion adapter. No browser or localStorage implementation was emulated beyond the existing test fixtures.
- Parent, existing suite: 20 passed / 0 failed (925 assertions).
- Parent, existing suite plus four new regressions: 20 passed / 4 failed (930 assertions reached).
- Candidate, full suite including new regressions: 24 passed / 0 failed (962 assertions).
- New tests: non-throwing discarded write, immediately competing partial relief save, independently better receipt, denied confirmation and later read-only acknowledgment.
- Existing preflight read-count expectation changes from four to five when a write succeeds, documenting one extra read. All 33 craft, zero-ring records, relief score pairing, forward-compatible data, denied/quota behavior, bounded conflict and reset regressions passed.

The milestone adds no assets or dependencies, one read on successful changed saves, and no extra reads for no-op saves or normal hangar browsing. No frame-time or device performance claim is made. Native Node, actual browser storage/two-tab behavior, GPU frame times, physical device/controller and all-episode integration gates were not executed. 

## Coordination and release
Repository readback: the-don-production 1c87fde006311308057cfebc6186f38cb372e8e6; main 0de1b22e08a82f660b7c8807d7bea73c56a80009. The feature parent is 149 commits ahead / 42 behind production, with separate character/campaign work. Draft PR #266 remains open against the production development branch; do not merge any branch or deploy. All six feature workflow files and 24 main workflow files inspected: none deploy on a push to the-don-arsenal; the established game release gate targets the-don-release. This change is isolated to the vehicle records module, its test file and this evidence.

Prior inventory remains the branch's 58 original catalog entries in 12 domains (33 vehicle operations, 20 selectable utilities, two standard issue and three inspection-only entries), with original two-tier inspection models. These counts are from the established arsenal inventory snapshot, not a new render verification. Next: actual two-tab desktop/mobile browser coverage of write receipts and cross-tab conflict behavior, native suite, and controlled integration with the separately evolved campaign/realism branch. Continue to avoid real-world operational procedures and unrelated systems.
