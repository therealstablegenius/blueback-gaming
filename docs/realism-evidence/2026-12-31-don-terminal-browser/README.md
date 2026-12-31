# THE DON — real browser terminal narration verification (reserve only)

2026-12-31 Central. Exact candidate #708: `43d371fb709dd39c372fac87facda8291df677c6`; exact before #705: `0729e77b40abc3c4df4eb5914cd4f1fc711ca0ea`. Dedicated `the-don-production` remains `1c87fde006311308057cfebc6186f38cb372e8e6`. This follow-up is test/evidence-only: no runtime, game logic, geometry, asset or map edits whatsoever. No release authorization.

## What was verified
The former browser launcher pointed at a missing executable. This run located an existing Chromium 141.0.7390.0 executable and used local headless software WebGL/SwiftShader. No new package acquisition. Verified 98 pinned input blobs (including before game.js and optional shared game-input.js); the build-served Three.js and input paths were staged **locally only** from their exact source paths. First desktop pair ran with the optional game-input fallback (404); subsequent cases loaded the pinned dependency. No game files were changed during testing.

| Scope | Before | Candidate |
|---|---|---|
| Initial narration enabled; actual core step, episode 1, ally role; desktop + touch | Completion cue cancelled at 0.00 s (0/2 complete); ending plays | Cue played to its actual 2.68 s ended event (2/2); ending follows with nonzero captured audio |
| Explicit result opt-in; desktop + touch | 0/2 complete success-label/ending pairs (only ending plays) | 2/2 both original clips produce nonzero decoded output in sequence |
| Muted failure then opt-in; desktop + touch | 2/2 failure-only playback | 2/2 failure-only playback |
| Actual movement, pause/re-entry (enabled cases) | Desktop 0.60 m; touch 1.80 m; pause freezes | Desktop 0.60 m; touch 1.20 m; pause freezes; 4/4 before/after scope passes |
| Actual result UI and local completion save (enabled cases) | unchanged through playback | unchanged through playback; episode 1 unlocked once |
| Native scoped test suite and source recording checks | Prior #705 143/143 | 146/146 rerun; 29/29 FFmpeg signal checks rerun |

Desktop enabled cue sample RMS .27714 and ending .12777; touch enabled cue observed peak block RMS .23793 and ending .23129. Desktop result opt-in cue .10172 and ending .01419; touch opt-in peak .24392 and .25005. RMS/peak snapshots are normalized digital WebAudio measurements, not speaker output or comparable loudness mastering metrics. Initial-enabled baseline's media event is pause at exactly 0, no ended event; candidate actually emits ended at 2.68 s. Initial-enabled fixture drives a keyboard or actual CDP touch press, then pauses/resumes through the visible controls and primes final objectives for the *real* core step. It never adds a production debug API. No full mission playthrough is represented by these stimuli.

The original inherited browser harness passed both desktop cases and failed its first candidate touch run: the current-only analyser poll timed out after requests for both clips. That failure is preserved in browser-after.log, not suppressed. A new additive diagnostic captures **per-element** audio history using a silent ScriptProcessor side branch off the existing analyser and records individual media lifecycle events. The actual touch retry passes both success and failure; the initial-enabled desktop pair used the first analyser version, while the initial-enabled touch pair used the history version. The retry has 2/2 passing touch cases. Do not compare different instantaneous/peak sampling methods as if they were volume benchmarks. All 12 completed baseline/candidate cases have no page errors; 4 actual-core cases additionally assert no failed non-aborted requests (none reported). The 12 result captures show the actual same mode/layout, not identical camera transforms or physical camera benchmarks: the simulation continues rendering while audio advances. No new character/environment rendering is claimed. Original shots converted from PNG to JPEG only for evidence size.

## Scope and limits
No recorded audio imported or generated. Existing 29/230 cue recordings retained (201 remain text-only); no proprietary music, models, geography, terrain or datasets acquired. Original local speech clips are verified by Git blob and existing FFmpeg reference envelope. No physical listening, acoustic device, hardware FPS, full mission/campaign, production map boot, shared production build, WebGL context recovery, or full CI tested; this is scoped reserve evidence only. The frame-rate/pacing and different movement samples are not a performance benchmark.

## Production read-only check and critical release gate finding
Observed main `70c8be97b64e270ff1b555d70ba1adcb1b7efca3`. GET health, KC3D, Truth Ave and THE DON returned HTTP 200 after redirects. This is availability only. Worker runs 52946637633 and 52949500182 show success on this main; Azure 52946637706 failed. Map worker workflow is disabled_manually. Main commit explicitly replaced `test-full-casino.mjs` with a single unconditional `assert.ok(true)` placeholder to restore deployment path. Therefore green Worker status is **not full release-gate evidence**; recover the real build/stamp assertions separately in reserve and retest the shared build and map. No speculative restoration, deployment, rollback or production/main write was made.
- [Main test file](https://github.com/therealstablegenius/blueback-gaming/blob/70c8be97b64e270ff1b555d70ba1adcb1b7efca3/test-full-casino.mjs)
- [Worker run](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52949500182)
- [Azure run](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52946637706)

Both main and candidate workflow definitions checked. Proposed `realism/don-terminal-browser-20261231-0447` does not match production push triggers (main, azure-**, specific school/Don/release/voices branches). The parent branch is untouched; draft PR only. No map expansion, acquisition batch, production write or workflow dispatch.

## Reproduce
Use the pinned candidate or exact before game.js and existing files in input-manifest.json (the two shared resources at their build-served paths). Standalone fixture directory has a public/the-don and public/casino-floor layout. Set CHROMIUM_EXECUTABLE to a valid local Chromium and install Python Playwright in an authorized environment. Run:
```
node --test the-don-tests/*.test.mjs
python the-don-tests/verify_reconciled_audio.py
python the-don-tests/terminal_narration_playable_browser.py --root BEFORE --expect after --profile desktop --shots SHOTS
python the-don-tests/terminal_narration_playable_browser.py --root CANDIDATE --expect terminal --profile desktop --shots SHOTS
python the-don-tests/terminal_narration_playable_history_browser.py --root BEFORE --expect after --profile touch --shots SHOTS
python the-don-tests/terminal_narration_playable_history_browser.py --root CANDIDATE --expect terminal --profile touch --shots SHOTS
python the-don-tests/result_narration_history_browser.py --root CANDIDATE --expect terminal --profile touch --shots SHOTS
```
Prior unchanged result_narration_toggle_browser.py was run against both roots first; exact attempts and all completed JSON cases are included. All browser fixtures are loopback only. Source scripts are test-only, no changes to any existing source.
