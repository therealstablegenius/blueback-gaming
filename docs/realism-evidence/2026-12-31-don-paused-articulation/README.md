# THE DON — pause releases the recorded mouth pose (reserve only)

**HOLD — do not merge or deploy.** December 29 map expansion pause/stability stop and December 26 release freeze remain binding. Exact child of reserve #732 (parent `36bede466daac3156d3c69217ecf56f8b1e14d75`, tree `c535e70506aed5b325963475e8ca5ef79e117f81`). Dedicated branch unchanged. No map, geographic assets, collision, saves, campaign, shared engine, music, AI speech or original recording changes.

## Verified defect and isolated correction
During the recorded fictional Don check-in (6.68 seconds), pausing the game stopped media but did not update the frozen face. The character remained in a wide, transient speaking mouth pose indefinitely, including the inspection view. The rig now clears only the additive recording-energy contribution, re-samples the three attached mouth surfaces against the *existing* face morph, and renders once only if the seam actually changed. Silent pose, injury, face expression, body orientation, gestures, camera, game time, caption owner and audio position remain intact. Resume continues the same original recording without restarting. No changed triangle or texture budget; no new materials, meshes, dependencies or voice assets. Neither facial energy articulation nor this pause correction is phoneme/viseme alignment.

| Test | Parent | Candidate |
|---|---:|---:|
| Scoped Node suite, including 3 new tests | 163/165 | 165/165 |
| Direct pose aperture at energy 0.25 | 0.0065 (stuck) | 0.0040 |
| Direct pose aperture at energy 0.75 | expected 0.0115 | 0.0040 |
| Direct pose aperture at energy 1.0 | expected 0.0140 | 0.0040 |
| Desktop live original playback, before pause → paused | 0.0108 → 0.0108 | 0.0135 → 0.0040 |
| Emulated touch, before pause → paused | 0.0123 → 0.0123 | 0.0140 → 0.0040 |
| Original recorded MP3 decoded waveform checks | existing 29 | 29/29 |

Aperture is the existing local rig's vertical seam parameter, not a real person's measured mouth geometry. The negative control fails both the missing release and missing pause wiring; candidate checks the full energy range, same lip geometry vertex budget, actual vertex update, unaffected pose, no redundant render, injury and both character types. Initial candidate mock failures exposed that older test-world doubles do not implement the method; optional method guard preserves those mocks and mixed-cache fallback while real renderer browser checks exercise it. No tests weakened. All 165 passed on the final code. No frame rate claim.

## Paired real browser observations
Four actual Chromium 158.0.8127.0 software-WebGL sessions (1100×700 desktop, 390×844 emulated mobile touch) passed. Local original `line-0020.mp3` playback, native currentTime, digital amplitude, keyboard/touch interaction, pause/resume and movement were exercised. Test-only fixture removes unrelated threats; test hook initiates the real pause button's click on a frame with a measured speaking mouth. Real keyboard/touch check-in, inspection, resume, movement and a second pause used browser controls. No altered media timeline, synthetic audio, input-handler replacement or simulation change in delivered source. All observed paused pose components except aperture, simulation positions/time, progress, camera, saved data, media owner and restored caption matched; every session had zero non-aborted failed requests and page errors. Resumed digital peak 0.245–0.248 (not a speaker-listening measurement). The browser inspection screenshots capture the real pose: candidate has a narrow silent seam on both profiles; portrait shoulder cropping and low-poly character style are existing. Unlike a fixed lab render, independently sampled live check-ins can have slightly different head poses, so screenshots are not pixel-identical camera pairs.

Reproduction: Node 24, pinned Three 0.170.0 (local bundled dependency served at `public/casino-floor/three.module.js`; SHA-256 matches prior evidence), copied matching title's `game-input.js`, Python Playwright and FFmpeg. To reproduce baseline JS, export `game.js`, `render.js`, `character-rig.js` from parent commit into a directory, and run:

```sh
node --test the-don-tests/*.test.mjs
python the-don-tests/verify_reconciled_audio.py
python the-don-tests/paused_articulation_browser.py --parent /tmp/don-parent --out /tmp/don-paired --chromium /path/to/chromium
```

Actual browser attempts initially hit unavailable system Chromium wrapper and a test-only route callback signature / overly strict energetic-sample condition. Retried using the verified local Chromium binary, corrected callback and same-frame measured aperture trigger; final paired checks passed. No full campaign, physical GPU/mobile hardware, shared release build/CI, live map boot/movement/context recovery, hardware FPS or production release readiness tested. 29 authorized original clips remain installed only in reserve; 201 of 230 prepared cues remain missing and public manifest contains zero. Production checks read-only; no release, rollback, reconfiguration, expansion or acquisition.
