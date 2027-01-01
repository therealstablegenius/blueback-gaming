# THE DON — stable multi-survivor follow spacing (reserve)

**HOLD: no merge, deployment, rollback, geographic expansion or activation.** Howard's December 29 expansion pause/stability stop and December 26 release freeze apply.

Parent: exact [#744 / 86ff1b69](https://github.com/therealstablegenius/blueback-gaming/commit/86ff1b694747f6e951536fae4f5b97c96827f529). All 134 title source/audio/test/package files were acquired from prior authorized workspaces by matching every exact remote Git blob in `verified-parent-files.txt`. Browser uses existing shared pinned Three.js r170 and exact Blueback input source; no dependency, shared engine or map changed. Parent branch stays intact.

## Defect and change

The earlier individual gait milestone identified a remaining follow cluster. In the parent, co-located participants with equal distance from the player chase the exact same coordinate or stop without any separation. This scoped title-local change assigns existing rescue objective indices distinct trailing slots, 2.45 fictional arena units from the player (not surveyed metres). Slots are active only when at least two survivors follow, within 4.2 units, outside the exit vicinity; a single follower, escort, distant follower, obstructed/out-of-bounds slot or evacuation uses original following behavior. Existing collision move, 8-unit/s survivor speed cap and original securing conditions remain. The speed cap and dt clamp are unchanged. No external art/reference imported, no new model geometry, texture, material, collider, geographic asset, route or mission.

## Measured before/after

| Test | Parent | Final |
| --- | --- | --- |
| Minimum stable survivor separation in 48 episode/heading/role/timestep cases | 0 (co-located negative control) | 1.939337 arena units |
| Three-survivor identical-camera fixture | 0 | 2.817526 arena units |
| Fixed-camera draws, desktop / mobile-emulated | 247 / 250 | 247 / 250 |
| Fixed-camera triangles, desktop / mobile-emulated | 83,532 / 83,544 | 83,532 / 83,544 |
| Runtime game-core JS | 9,189 bytes | 10,234 bytes (+1,045) |
| Existing scoped Node checks | 172/172 | 172/172 |
| New scoped Node checks | 2/3 (expected spacing failure) | 3/3 |
| Existing recorded files' decoded timing/waveforms | 29 originals retained | 29/29 verified, unchanged |

New checks also exercise 780 bounded-stride/solid-contact simulation states and 12 actual core evacuation completions across both rescue episodes, both hero roles and three dt settings. Existing mission progress, score, single escort and secured/waiting states remained intact. An initial implementation altered one existing single-follower heading test; restricted formation to multiple actively following survivors, reran and passed all 175 tests. No test removed or weakened.

## Actual browser evidence

Four Chromium 158.0.8127.0 software-WebGL sessions (baseline/candidate, desktop 1100×700 and touch-emulated 390×844). Test-only initial co-location and suppression of unrelated adversaries; real menu, rescue interactions, arrow-key or CDP touch movement, release, pause, original recorded cue-0215.mp3, player movement >7 units, all followers moving, identical save and character-memory strings. Media clock advanced and Web Audio meter observed RMS peaks ~0.198–0.217 with nonzero signal blocks in all four. No page errors or failed requests. Then each arm rendered the same exact initial fixture, 50 fixed core steps and identical per-profile camera. Eight JPEG captures visually inspected (paired screenshots and real-control snapshots). Three former stacked characters are visible individually; some interaction rings crop at the edges of mobile close view, and the central companion can still overlap one survivor. No claim of full dynamic crowd avoidance/collision-free pathfinding, hardware FPS, physical-device controls, full campaign browser, full repo build/CI, or production map boot/recovery. No new audio or generated music.

Reproduce: use exact parent/candidate title snapshots, Node 24, pinned Three.js 0.170.0 (built shared browser module) and existing game-input.js at their expected public paths; run `node --test the-don-tests/*.test.mjs` and `python the-don-tests/verify_reconciled_audio.py` with FFmpeg. The browser harness takes `--before`, `--after`, `--out`, `--chromium`; use Playwright and Chromium with SwiftShader, valid font configuration. This is a local title-specific fixture, not a full site build. Evidence logs contain exact outputs.

## Production and quality gate

Current main separately inspected at 7d62e25a; health/KC3D/Truth Ave/DON/manifest/gallery HTTP 200 by GET (not playable verification); current Azure main run failed. 34 parent/main workflow files reviewed; no production trigger matches the proposed feature branch or exact parent draft PR. No deployment, dispatch, rollback, spend, new geography, or main update. Source-only reserve; prior map-independent work is preserved.
