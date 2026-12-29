# Casino mixer restored preferences (2026-12-29)

Reserve only; implements the bounded source defect reported in #404, based on main `958da5fbdb6e71c58cf9a2c241d584d047e04043`. The document restores master sound from storage on persisted pageshow but did not restore host preference if no storage event reached it while cached. In addition, when storage was unavailable, its master fallback could override a cached mute. Restore both with current in-memory choices as conservative fallback when storage access fails or keys are absent. No writes occur during restored pageshow; regular explicit controls and nonpersisted events retain existing behavior. No changes to clip content, receipts, odds, credentials, or account data.

Actual main / candidate mixer code executed in V8 with disposable DOM, WebAudio and storage doubles:

| Checks | Main | Candidate |
|---|---:|---:|
| Independent initial/restored master and host choices | 16 | 16 |
| Master mismatch | 0 | 0 |
| Incorrect host label/pressed state | 8 | 0 |
| Incorrect recording request/start count | 4 | 0 |
| Nonpersisted events retain old state | 16/16 | 16/16 |
| Storage denial preserves last known choices | 2/4 | 4/4 |

Run `node test-casino-bfcache-voice.mjs`; optionally pass previous mixer path as negative control. Browser gate uses the built mixer and authorized existing welcome sample on a loopback fixture, tests synthetic persisted lifecycle without storage events and real history navigation with actual pageshow.persisted observation. Browser signal/source start does not establish physical-device audibility. Actual real BFCache misses are reported, not counted as hits. Full repository and audio gates run sequentially in the dedicated draft workflow, pending; previously #462 identified the existing folded radio gate defect. No deployment. Current public monitor run 52467289482 saw HTTP 403 and 0/5 actual browser checks on its vantage; public hashes and audio unverified. No changes outside mixer/QA/docs.

Initial CI [52472902256](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52472902256) passed the exact source negative control and candidate, built assets and SaaS. Shared root and release gates failed, and full audio diagnostic failed at known folded radio assertion. The dedicated browser fixture timed out on the visible static `#host` control after `go_back(wait_until='commit')`, before returned-page preference assertions; no actual BFCache claim. The harness-only correction completes synthetic persisted cases first and logs them independently, explicitly navigates to the other fixture and selects the previous Chromium history entry via CDP, captures returned URL/DOM/driver state if blocked, and keeps any failed history validation release-blocking. Mixer source byte-identical to the original candidate; rerun only once, no production actions.
