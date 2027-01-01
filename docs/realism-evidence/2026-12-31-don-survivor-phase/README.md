# THE DON — individualized survivor presentation (reserve only)

**Baseline:** exact #737 child candidate, 772572bc9569976e3db29e7db19f1c24b12a1a00. Main inspected at 9370347818cb25626e27bdc4d5f7c46e62cb0c01. Dedicated branch the-don-production remains separate and unchanged. Dec 29 map expansion pause/stability stop and Dec 26 release freeze remain binding. No map, geography, file acquisition, production write, deployment, rollback, payment or shared-engine modification.

## Verified defect and repair
All existing rescue civilians previously initialized the same blink clock and gait phase. Under the same elapsed time and equal displacement, three or four survivors blinked and planted the same foot together. Existing game-core objective IDs o0–o3 now select staggered blink and gait start phases in the title-local render rig only. No new state in game-core; existing geometry, rig topology, materials, scale, body-grounding calculation, interaction ring, objective positions, follow controller, camera, scores and saves retain their original code. The first/only survivor and both hero rigs retain original phase and pose. No actual motion-capture or calibrated human anatomy claim.

| Test | Parent | Candidate |
|---|---:|---:|
| Episode 1 equal-clock shared closed-eye frames (420 samples) | 6 | 0 |
| Episode 7 equal-clock shared closed-eye frames (420 samples) | 6 | 0 |
| Distinct gait samples across both episodes at dt 1/60, .04, .08 | 0/678 | 678/678 |
| Lowest boot Y, tested steady gait | ~.00800004 | ~.00800002 |
| Maximum lower boot Y | .008822 | .008825 |
| Meshes / triangles per civilian marker | 52 / 16,144 | 52 / 16,144 |
| Actual Chromium desktop draws / triangles | 280 / 97,932 | 280 / 97,932 |
| Actual Chromium touch draws / triangles | 251 / 83,580 | 251 / 83,580 |
| New regression cases | 1/3 (2 expected failures) | 3/3 |

Actual Node tests use original Three 0.170.0 and actual geometry bounds, deterministic replay and real game-core interaction/escort ticks; 270 actual core ticks across six episode/time-step cases remained unmodified by presentation. The final scoped suite was 172/172; 29/29 original MP3 waveform checks also reexecuted. Previously approved source branch b29972b48883e69d31aa88e2a543b91ae6cc2338 remains unchanged. No newer approved clips found. 29/230 present in reserve, 201 unrecorded; production GET manifest still empty.

## Browser
Chromium 158.0.8127.0 software WebGL, actual desktop 1100×700 and emulated touch 390×844. Real page and real input, with explicit fixture placing existing three survivor objectives near the player and excluding unrelated adversaries. Actual three interactions switched each to following; keyboard/touch movement advanced player and all survivors; actual original cue-0215.mp3 decoded and advanced with nonzero PCM signal (meter peaks 0.19–0.22); no page/request errors, no campaign or character-memory save changes. Separate fixed-time/fixed-camera rendering uses fresh actual marker rigs at matched coordinates to expose pose differences; 6→0 simultaneous blink samples, 0→55/55 different-stride samples on each viewport. Draw and triangle counts are actual matching-pose scene render statistics, not hardware FPS. Hero figures behind the three posed survivors and HUD/radar may differ slightly because the preceding real gameplay ran at variable elapsed time; camera and three test survivor poses use the same frame, placement and controls. The four paired and four playable captures were visually inspected. The existing core follow behavior can bunch survivors together (visible in playable captures); not repaired because changing objectives/pathing requires a separate mission-safe scope. Existing stylized body meshes, clothing and geometry remain simplified; no photorealism claim.

Reproduce from built title or use pinned Three dependency in Node: `node --test --test-concurrency=2 the-don-tests/*.test.mjs`; `python the-don-tests/verify_reconciled_audio.py`; local paired built directories and Playwright browser: `python the-don-tests/civilian_phase_browser.py --before /path/to/parent --after /path/to/candidate --out /tmp/don-phase --chromium /path/to/chromium`. Browser build fixture used branch-matched game-input.js and package-pinned Three; 100 local source/test/media files matched exact parent blob hashes before edits. Full repo build/CI, physical phone/GPU, whole nine-episode browser campaign, native context-loss browser rerun and production playable map boot not asserted.

## Release disposition
No shared runtime or production release. See workflow review and GET-only checks. Latest Azure main run 53085867495 remains failed; main Worker is manual-only and no dispatch requested. Stacked parent branch has main-only deploy and scoped PR triggers, none matching this isolated child. Draft for review, **HOLD — no merge/deploy**. See coverage.md for portfolio rotation.
