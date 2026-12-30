# THE DON — preserve a new occurrence of an expired original spoken caption
**Reserve only. Do not merge or deploy.** December 30, 2026. Exact stacked parent #624 `d48de729ef0d53af50753388b82322160b955105`, tree `b49d941f95b55c51f26a07f426f091961ea40c65`, descended from dedicated `the-don-production` `1c87fde006311308057cfebc6186f38cb372e8e6`. Keep #584 natural handoff and #624 honest text-only state; parent’s exact CI [52641801629](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52641801629) passed. Do not overwrite #676 palm geometry, #266 arsenal or #105 original audio.

## Reproduced defect and smallest correction
A new identical caption can arrive in the animation frame in which its prior caption expires, before normal cleanup. The old text remains the narration player's owner even after its MP3 ends. The next occurrence is drawn but `presentGameplayCaption` deduplicates it as stale; the original recording is not requested, and speech articulation stays neutral. A recurring advisory and an identical fictional check-in reproduce the defect using the actual handler source. This does **not** justify restarting a currently visible/playing caption or the bounded natural next-clip handoff.

Only `public/the-don/game.js` runtime is changed. Before refreshing the identical caption, release the previous gameplay caption owner if its display deadline has expired **and** the exact prior occurrence is not held by advancing audio or the existing handoff grace. Use the same monotonic timestamp for expiry and new display budget. Unchanged original recording, caption text, durations, media envelope, scene, rig, geometry, missions, rules, save, routing, engine and preferences. No pronunciation/phoneme alignment claim.

| Actual witness | Parent | Candidate |
|---|---:|---:|
| Full scoped Don native tests (same 135 test groups) | 133/135 (two reproduced failures) | 135/135 |
| Scoped playback/handoff tests | 13/15 | 15/15 |
| Actual browser recorded check-in instances after same-frame recurrence | 1 of 2 (desktop + touch each) | 2 of 2 (desktop + touch each) |
| Replay decoded WebAudio RMS (desktop / touch) | 0 / 0 | 0.244625 / 0.196711 |
| Replay rig mouth aperture (desktop / touch, authored units) | .004 / .004 | .014 / .0133 |
| Reconciled actual MP3 waveform checks | 29 installed | 29/29 pass, untouched |

Both candidate sessions passed pause/resume without a third instance, media time remains within the harness 70 ms hold tolerance, and muting paused the same instance and returned mouth aperture below .005. All four software-WebGL playable cases booted Episode 1 in ally mode, selected the role and launched via real UI, and initiated the first manual check-in with keyboard E or touch. The test appends a loopback-only diagnostic hook to hold the existing active caption until its real 6.68 s MP3 ends, then sets its expiry and calls the real same-caption handler in one JavaScript task. This deterministic expiry stimulus is not a claim that ordinary play naturally repeated the same line at that frame. Real decoded signal and rendered rig sampled, no external playback/auth/prod requests, no physical speaker test; headless Chromium may mute its output. No measured phoneme sync, hardware FPS, full campaign, actual mobile hardware, WebGL context recovery or full shared release test. No visual geometry milestone; no new screenshot/scale claim.

## Provenance and reproducibility
95 exact parent source/test/media/input blobs staged and verified by Git SHA (including all 29 original MP3s); [source-manifest.json](source-manifest.json) lists the expected hashes, pinned Three r170 from cached distribution and actual local Chromium binary. All 29 match original #105 by byte-size and Git blob, including 10 renamed files; original score not ingested or played. 29/230 installed; 201 authored cues still text-only. FFmpeg decoded all 29 and compared duration/energy and both existing 40 ms speech envelopes. No new voice, music, models, or source dependencies.

Use exact parent and candidate trees. For each, place the existing pinned Three r170 module and exact shared input at `public/casino-floor/{three.module.js,game-input.js}` (copy input from `axiom0-casino/floor/game-input.js`). Use the candidate's two expanded test files and paired browser script on both trees. Run native `node --test the-don-tests/*.test.mjs` (parent intentionally fails exactly two new cases); `python the-don-tests/verify_reconciled_audio.py` (unchanged originals); then serve local `public` at 127.0.0.1:8784 and run:
```sh
CHROMIUM_EXECUTABLE=/path/to/chromium EXPECT_REPLAY=0 python the-don-tests/repeated_caption_browser.py # parent
CHROMIUM_EXECUTABLE=/path/to/chromium EXPECT_REPLAY=1 python the-don-tests/repeated_caption_browser.py # candidate
```
Actual Chromium 158.0.8127.0 software renderer, desktop 1366×768 and mobile-emulated 390×844; installed OS Chromium wrapper initially lacked its binary, so an available local Chromium 158 binary was used. Raw native, browser and decoder records are in this folder. Local fixture intentionally excludes the unused regional reference atlas and does not run provider APIs or geospatial tests. No release gate bypass.

## Release protection
Read-only inspection of all 25 main and 8 exact-parent workflow definitions: existing push deployment paths match main/Azure or named release branches, not this unique realism branch. Inherited #584/#624 PR-only checks are tied to their own exact branches; no new deployment/CI workflow, no manual dispatch or merge. Map worker reports disabled_manually. Existing map coverage/geometry/assets unchanged, no new acquisition, activation, rollback or production write. Current main Worker/Azure/monitor success does not establish this reserve's shared release readiness. Full gate HOLD. See [rotating coverage](coverage.md).
