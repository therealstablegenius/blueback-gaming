# THE DON — rejected shield input preserves original narration (reserve only)

**December 31, 2026 Central.** Candidate branch `realism/don-shield-feedback-20261231-0947`, exact stacked parent #714 `125f9486877d9e1b8080a8d943d9c1d03cdb60b2` (dedicated `the-don-production` remains `1c87fde006311308057cfebc6186f38cb372e8e6`). Existing approved original media, not a new recording or imitation. The title-local change touches only `public/the-don/game.js`, `index.html` and `the-don.css`, the two focused tests and these evidence files. No game-core, animation, mesh, materials, texture, LOD, shared input, mission/counter, save schema, map, licensed media, expenditure, workflow or production change.

## Verified defect and design

When the shield is recharging, a rejected Q / Shield command previously called the ordinary caption handler directly. Even while an exact, original 6.68-second fictional Don check-in or a recorded field-activation cue was advancing, this replaced the dialogue with an unrecorded recharge hint and stopped/reset its media clock. The change presents the existing hint in a separate polite `role=status` immediately below the shield energy gauge for 2.5 seconds, **only** while the current recorded caption owns playback (including its bounded natural handoff). The existing text caption behavior is retained in silence, mute, buffering or after the recording ends. A successful field activation still uses the original core and event priority. Repeated rejected inputs extend one feedback timer, not an audio queue. The feedback clears on a successful activation, pause, or scene transition. Font size is 12 CSS pixels in both verified viewports; no audio setting or save preference is changed. This is a chosen UI separation, not a new action or speech behavior. Full screen-reader hardware testing was not performed.

## Reproducible native checks and provenance

- 97 exact input blobs verified against previously recorded/pinned Git SHA-1 bytes; the current parent's game.js and two new #714 test files were checked against their actual remote blob IDs. The build-served Three.js 0.170 and game-input files retain their original pinned SHA IDs; see [input manifest](input-manifest.json). No new artifact acquisition, external imagery, recording, license or music.
- The added actual-handler tests against the real core/caption/narration modules reproduce on parent: **2/5** passing (three expected regression failures). Candidate **5/5**. Both original companion and field-activation audio retain the owner/time; real successful activation consumes the original 30 energy and queues the original event. Muted, stalled, and ended media retain the historical status text. Timer expiry, extension and accessible status are checked.
- Full inherited scoped native suite **150/150** parent; **155/155** candidate with new groups. **29/29** existing original MP3 waveform checks. The 29 installed recordings remain untouched and **201/230** authored cues remain text-only; two check-ins have existing energy-driven facial envelopes, not phoneme-level lip sync. No new assets or code dependencies.
- First candidate diagnostic: one assertion sampled the known quiet 1.2-second waveform region; existing extracted pause fixtures could not access the initial helper placement. The helper was moved inside the shared caption section and the test samples a voiced 0.52-second point; inherited assertions were not weakened. First logs preserved. The mobile initial-font image was visually inspected and the inherited 9px feedback was increased to 12px; reran final browser profiles. The earlier desktop screenshot action timed out after already confirming caption/media ownership; retained that log and used actual compositor capture instead. No failed final gate hidden.

## Actual Chromium desktop / emulated touch evidence

Chromium 158.0.8127.0, software WebGL/SwiftShader, loopback only, actual original media elements and keyboard/touch actions. Test-only fixture sets existing shield energy to zero and suppresses unrelated fictional encounters to reproduce the recharging state deterministically. The test does **not** alter the handler, caption, media currentTime, rendering pipeline or save. It waits for decoded nonzero audio, issues actual E/Interact and Q/Shield, checks caption and accessible status, checks natural or prematurely stopped audio history, verifies layout boxes, then uses actual Pause. The analyzer samples decoded RMS digitally; not loudspeaker listening or a physical device benchmark.

| Profile | Parent interruption | Candidate natural end | Candidate feedback box | Digital peak normalized RMS |
|---|---:|---:|---|---:|
| Desktop 1100x700 | paused at 2.853333s; reset to 0 | 6.68s; ended event | 167x15.59 px, y 156 through 171.59; caption y 570.5 | .260855 |
| Emulated touch 390x844 | paused at 4.816s; reset to 0 | 6.68s; ended event | 99x31.19 px, y 180 through 211.19; caption y 578.22 | .244721 |

Parent **0/2** natural endings; candidate **2/2**. Both candidate boxes below shield and entirely above caption, within viewport; CSS font confirmed 12px and `role=status`. Same close camera and player position (x=0, z=31) by profile; captured ordinary scene views, not a pixel-identical character pose or new geometry comparison. All four completed paired cases report unchanged fictional save, successful UI pause, no page or non-aborted request errors. State energy remains below activation threshold on rejected commands; visible gauge may lag the controlled fixture until the next simulated HUD refresh. No gameplay frame-rate or hardware-device claim.

- Desktop: [parent screenshot](interrupt-desktop.jpg) · [candidate screenshot](finish-desktop.jpg) · [parent log](browser-parent-desktop.log) · [candidate log](browser-candidate-desktop.log)
- Touch: [parent screenshot](interrupt-touch.jpg) · [candidate screenshot](finish-touch.jpg) · [parent log](browser-parent-touch.log) · [candidate log](browser-candidate-touch.log)
- Earlier diagnostic [desktop screenshot timeout](browser-candidate-desktop-screenshot-timeout.log), [native first](native-candidate-first.log), [inherited fixture first](all-candidate-first.log), [initial desktop font pass](browser-candidate-desktop-initial-font.log), [initial touch font pass](browser-candidate-touch-initial-font.log). Initial-font captures retained for audit; final captures use corrected 12px font.
- [Native parent](native-parent.log), [native candidate](native-candidate.log), [inherited parent](all-parent-existing.log), [full candidate](all-candidate.log), [waveforms](audio.log).

## Read-only production and release stop

Main `c945bf4fe3e63882c06e586489df43d79c5c4762`: read-only redirected GET /health, /kc-3d, /truth-ave and /the-don returned HTTP 200. [Worker 52988635613](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52988635613) success; [Azure 52988635606](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52988635606) failure. Map worker remains disabled_manually. Main's [test-full-casino.mjs](https://github.com/therealstablegenius/blueback-gaming/blob/c945bf4fe3e63882c06e586489df43d79c5c4762/test-full-casino.mjs) remains an unconditional assert.ok(true) placeholder, not a substantive release gate. [Trigger inventory](workflow-triggers.json) shows no matching production push trigger in current main or actual isolated parent; new draft child must not be merged. No actual main write, deployment, workflow dispatch, rollback, map expansion or production data acquisition. HTTP is availability only, not interactive map boot.

## Reproduction

Stage exact parent and candidate files with the build-served inputs listed in the manifest; preserve package module mode. Use local Chromium and Python Playwright.

```
node --test the-don-tests/*.test.mjs
python the-don-tests/verify_reconciled_audio.py
CHROMIUM_EXECUTABLE=/path/to/chromium python the-don-tests/shield_feedback_browser.py --root PARENT --expect interrupt --profile desktop --shots SHOTS
CHROMIUM_EXECUTABLE=/path/to/chromium python the-don-tests/shield_feedback_browser.py --root CANDIDATE --expect finish --profile desktop --shots SHOTS
```

Repeat for `--profile touch`. Browser test file is run from candidate for both roots. Source-ledger and next priority in [coverage.md](coverage.md). No complete campaign, full shared build, hardware GPU, screen reader, physical phone/audio environment, production map boot, WebGL recovery or full CI gate executed; **not release-ready**.
