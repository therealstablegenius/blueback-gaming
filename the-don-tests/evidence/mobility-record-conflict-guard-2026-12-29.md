# THE DON — Garden vehicle record conflict guard (reserve only)
2026-12-29 · Arsenal engineering · base acc98dad4501d3f5577fcb329f9e9ec7dc70a119

## Verified improvement
A course completion or explicit save retry used to patch the latest raw Garden profile read and then write it immediately. A different tab's newer meal, visit, extension data or vehicle best could be overwritten if it landed before that write. The new preflight compares the current serialized value with the value read to build the patch. When they differ, it rebuilds once from a fresh read. If conflict persists, it leaves the newer Garden untouched, keeps the pending score pair available, and returns a read-only snapshot. A denied preflight also leaves the pending attempt available for explicit retry. If the other tab already saved equal-or-better relief and ring bests, the fresh read acknowledges them without rewriting.
This is best-effort conflict detection: browser localStorage offers no atomic compare-and-set, so the small interval between preflight and setItem remains. No storage schema, scoring, campaign, character, audio, rendering or unrelated game changes.

## Executed evidence
The execution environment could not connect (Noise relay reset); native Node, browser/device and GPU tests could not be run. Used the available V8 JavaScript isolate to evaluate the exact fetched mobility core, Garden profile, hangar, and records logic in separate module scopes, removing only ESM import/export declarations and supplying the imported functions plus a synchronous test and strict-assertion adapter. Ran the actual 20-test source against both parent and candidate:
- Parent: 16 passed / 4 failed (903 assertions reached). All four new regressions demonstrated the issue.
- Candidate: 20 passed / 0 failed (925 assertions).
- Existing coverage includes 33 craft, zero records, denial/quota failures, relief score pairing, reset, retry and forward-compatible fields.
- New coverage: change between read and preflight, independently saved better relief scores, bounded repeated conflicts, preflight denied and later recovery.

No new assets or dependencies; preflight adds at most one extra synchronous read for an uncontended changed save, and at most two attempted patches before a read-only fallback. No additional reads for normal hangar browsing or no-op saves. No frame-time or GPU benchmark was performed.

## Coordination/release
Read-only repository snapshot: production development 1c87fde006311308057cfebc6186f38cb372e8e6; main 0de1b22e08a82f660b7c8807d7bea73c56a80009. Feature and production split at 1eb618f910fb102f66a0f7b66dd0f7a9237a9ce1 (parent 148 ahead / 42 behind). All six feature-branch workflow trigger files inspected; push-triggered jobs are restricted to main, azure-**, or voices. Main's THE DON release gate targets the-don-release only. Existing draft review #266 remains reserve; no merge or production deploy.
Next: native Node suite and cross-tab desktop/mobile browser tests, GPU and physical controller tests, and review integration with the separately evolved campaign/realism branch before any release.
