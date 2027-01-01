# THE DON — native graphics-loss safeguard (reserve only)

**HOLD: DO NOT MERGE OR DEPLOY.** Exact child of #734, commit `77ba9a7892cfe87670bf4813b716d0206a437ce7`, tree `af87e707af02cebfeb6d8c11db38b6ad9b4b9f4f`. Howard's Dec 29 map expansion pause, map stability stop and Dec 26 release freeze remain binding. The dedicated the-don-production branch stays unchanged. This correction concerns the existing fictional arena; no geographic expansion or atlas edits, no new content, no protected music or audio synthesis.

## Verified defect
The existing renderer dispatched a **non-bubbling** `don-context-lost` event to `document`, while the game subscribed at `window`. Actual native `WEBGL_lose_context` on the parent left the screen logically playing, the original fictional companion's recording advancing, and simulation time accumulating even though the rendered world was gone. This was not a live-map incident or a diagnosis of KC3D.

The renderer now latches loss, the gameplay listener receives the event on the actual target, and the existing pause path halts time/recorded speech. While the context is lost, the game cannot silently resume or open a new episode; inspection and camera controls are disabled, renderer frame/resize and repeat loss are guarded, and one persistent accessible alert instructs an explicit reload (the disabled pause control reads Paused rather than Resume, and disabled controls are visibly dimmed). Normal game inputs, companion rig, camera configuration, narrative catalog, geometry, materials, collision, missions, save schema and audio assets remain unchanged. Existing local completed campaign/memory data survives reload; this does **not** add mid-mission restoration or automatic GPU context recovery. Menu/briefing text and narrative playback outside active gameplay remain available.

## Exact paired results

| Check | Parent | Candidate |
|---|---:|---:|
| Native event targeted at document, scoped test suite | 166/169 | 169/169 |
| Original decoded MP3 waveform checks | 29 original unchanged | 29/29 |
| Desktop simulation-time advance after loss (first actual pair) | 0.7767 s | 0 s |
| Touch simulation-time advance after loss (first actual pair) | 0.7933 s | 0 s |
| Desktop original cue after loss | 2.602667 → 3.322667 s | 2.683873 → 2.683873 s |
| Touch original cue after loss | 1.722667 → 2.432000 s | 1.294874 → 1.294874 s |
| Explicit reload and actual controls | 2/2 | 2/2 |
| Existing save and character memory unchanged | 2/2 | 2/2 |
| Model, texture, geometry, audio and runtime dependency changes | 0 | 0 |

The 4 new Node regression cases use the exact renderer event callback and game handler/tick/pause source, real Node EventTarget semantics, original manifest and NarrationPlayer, simulated media objects, and a no-loss control. The negative control has three expected failures; the existing 165 cases remain green. All 29 original MP3 Git blobs were retrieved from the exact branch, verified by Git object hashes, and decoded by the inherited FFmpeg waveform regression; no original recordings were altered.

Paired loopback Chromium 158.0.8127.0, software WebGL, 1100×700 desktop and 390×844 emulated touch: the actual native loss extension produced the event, original recording advanced with digital RMS above 0.005, both parent fixtures continued, both candidates froze simulation and media at loss, candidate positions/progress/score/camera unchanged after loss, Escape could not resume, pre-launch loss blocked launch, explicit reload recovered fresh rendering, keyboard/touch movement exceeded .4 arena units, unchanged local campaign and character-memory strings, no page errors or non-aborted failed requests in the first four cases. The test-only eligibility fixture removes unrelated adversaries; the media clock, input, loss mechanism and gameplay state are actual. The browser's expected context-loss warnings are retained.

The initial system Chromium wrapper pointed to an absent binary; installed a pinned test-only browser package via npm, corrected an initial import path and system fontconfig. First 4/4 functional browser cases passed but initial screenshots lacked system-font glyphs; readable paired captures were produced using system fontconfig. Visual review found disabled controls could look active; the last UI-only refinement labels the control Paused and visibly dims disabled controls, followed by two final exact candidate browser passes. The final desktop recording remained at 5.040326 s and touch at 2.670006 s, both with zero simulation advance and successful real movement after reload. Eight readable matched profile captures were visually examined; the disabled controls and loss notice are legible at both target sizes. Browser samples are real separately run camera states, not a fixed pixel-perfect render benchmark. No hardware FPS, physical phone/GPU, physical listening, complete campaign, shared build, CI or KC3D boot/context-recovery claim. No new models or environment assets; visual scope is the loss notice only.

Reproduce from current candidate and export identical baseline directory (including the parent public/the-don source and unchanged installed recordings; copy the exact pinned Three 0.170.0 distribution and parent game-input.js into each public/casino-floor folder for standalone local testing):
```sh
node --test the-don-tests/*.test.mjs
python the-don-tests/verify_reconciled_audio.py
FONTCONFIG_PATH=/etc/fonts FONTCONFIG_FILE=/etc/fonts/fonts.conf \
 python the-don-tests/context_loss_browser.py --before /path/to/parent --after /path/to/candidate --out /tmp/don-context-loss --chromium /path/to/chromium
```

Read-only production GET health, KC3D, Truth Ave, THE DON and narration manifest all reached 200 following redirects. Public manifest 0, reserve 29/230, 201 prepared cues missing. Main inspected at 12a6cf30144a4c5c1bedd165365af19d0e9b09eb; prior Worker run success and Azure run failure at 2b898fc0, main test-full-casino still an unconditional placeholder, map worker disabled manually. HTTP availability is not a playable map check. No production write, deployment, rollback, workflow dispatch or expansion.
