# Cabinet machine switching: stale narration (2026-12-29)

## Evidence
At exact main `2aa1d743569ecb0082b68a746a154d8cfb7dbff6`, `public/app.js` selectGame resets the receipt, S.last and verification display, but leaves the mixer cached result and queued decode. The real mixer `public/casino-audio.js` replays its cached line when master is restored or voice is enabled. The V8 source harness runs the actual selectGame, receipt, announce and mixer code with a mock DOM, mock audio graph and deterministic simulated result fixtures. No external requests, real stakes or production accounts. Verification dispatch is not altered; fixtures exercise post-verification display/announcement code only.

| Check | Baseline | Candidate |
|---|---:|---:|
| All directed transitions between the four cabinets × four result types | 48 | 48 |
| Old result requests after master/host re-enable | 96 | 0 |
| Old result buffer starts after delayed decoding | 48 | 0 |
| Cleared receipts | 48 | 48 |
| New result requests | 48 | 48 |
| Unchanged-selection result replay | 48 | 48 |
| Initial welcome remains available | 4 | 4 |

Repair: immediately before discarding an existing S.last, use existing BBAudio.speak('') clearing mechanism; same mechanism as spin start. Does not change rules, odds, receipts or verifier. Does not clear the initial welcome when no prior result exists. The explicit switch/reset can also dismiss a currently selected aside if a result was recorded. Existing new-spin behavior already clears the same shared cache. Test `node test-cabinet-narration-switch.mjs` (optional app source argument for negative control). This source replay is not browser speaker evidence. New draft CI runs native Node, sequential full gates and actual local browser/demo machine switches. No production action. Current public monitor 52455416236 saw 403 from its runner and 0/5 browser checks; access does not establish universal outage. Cloudflare run 52455186370 failed two unrelated existing Paramotor release checks before deployment. Existing draft #462 already owns the stale folded-dock browser assertion; no edits to its files. #413 is separate operator-policy cache behavior, #404 is persisted host preference, #393 delayed Studio tone. #454 Studio meter and #447 TV independent. Hold all work in reserve; browser and device playback must be distinguished.
