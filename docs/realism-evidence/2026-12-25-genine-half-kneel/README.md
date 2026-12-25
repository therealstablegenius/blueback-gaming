# GENINE — grounded half-kneel · 25 December 2026

**Isolated candidate, hold for release.** Branch `realism/genine-half-kneel-20261225-0247`, parent `91ba501f869ad3e615541a05702962fdc4bd6b13`. Initial source snapshot `b802c97602e306cebf52e9d21337d34d385e9d38`. The parent advanced by one commit (only `reserve/infinite-queen`, `reserve/werewolf`, `reserve/test` and `reserve/PLAN.md`); no selected Genine, route, gallery, source asset or tests changed. GitHub source blobs matched 30/30 unchanged text fixtures, original `cast.js` blob `6e21215a47158db6b1de3cbd5f8477fb2d0aa1a6` and 5/5 existing original audio/preview media blobs. No external assets added. Existing `genine-81-real-streets` lacks the current `cast.js`; no competing write to it. THE DON isolated narration branch remains separate at the previously observed `3c733e5f91278e55f8f64594b7575380b902d237`.

## Verified defect and correction

All twelve original character rigs had a shared knee angle and direct hip drop for a half-kneel. The rear shoe could penetrate the scene floor by **26.82 cm**; the front supporting foot also ended below it. Fourteen authored cues use this gesture (Alex, David, Emily, the fictional Passenger and Witness). Correct only this gesture: independently blend the forward supporting leg and rear bent knee/toe; solve pelvis-local vertical support from actual baked leg mesh vertices; keep lengths, root, stage blocking, actor cache and normal action semantics unchanged. Tuck the hem on long-skirt rigs as an original procedural clothing approximation; restore scale when standing. The settled kneel caches its local support height, avoiding repeated scans while the dialogue continues. No extra draw calls, new meshes or dependencies at runtime; no GPU timing claim. The 2D fallback, dialogue, captions, route navigation, car, save data, input, age gate, sound controls and all other game files are untouched.

## Reproducible evidence

Exact before and after tests used Node 24.24.0, existing Three.js r170 (cached `three@0.170.0`), and a pinned source/media subset rather than a full checkout. `node --test tests/genine/cast-grounding.test.mjs` on the baseline, then on this candidate. `node --test tests/genine/*.test.mjs` includes all 20 pre-existing Genine checks and the three new checks. To reproduce the paired failure, restore the parent `public/genine/cast.js` in a disposable checkout while retaining the new test; do not overwrite a shared branch.

| Measurement | Before | After |
|---|---:|---:|
| 12 actors × 101 phase samples (0–100%): floor penetration beyond 5 mm or sole hover above 5 mm | 1,177/1,212 | 0/1,212 |
| Worst mesh vertex below reference floor | 268.21 mm | 3.88 mm (initial standing sample; positive kneel floor clearance after transition starts) |
| Settled front-sole worst absolute separation | 41.20 mm | 1.13 mm |
| Settled rear-shin/knee worst absolute separation | 70.88 mm | 5.02 mm |
| Worst long-hem floor clearance (negative means penetration) | −112.88 mm | +31.24 mm |
| 14 authored cues × 2 camera aspect profiles, floor/support criterion (actual stage + CPU geometry, mock renderer) | 0/28 | 28/28 |
| New regression groups | 1/3 | 3/3 |
| Total Genine test groups | 20/20 pre-existing passed | 23/23 passed |

Before/after matrix comparison for 18 non-kneeling actions × 12 roles × 4 progress samples: **864/864 identical local matrix snapshots**. Candidate test also verifies returning from kneel to other actions, two existing leg lengths and the unchanged stage root. All Genine JS and test modules passed `node --check`. Existing full scoped tests include 81 chapters, 100 named streets, signs/source credit, GPS lanes, brake/pause, chapter and route saves, all four testimony/bargain combinations, entry gating, voice-file presence, autoplay guard and route security. They do not certify real-world GPS, audible playback, or production operation.

## Release blockers

Playwright attempted the local Chromium launch but `/usr/bin/chromium` points to absent `/usr/lib/chromium/chromium` (the configured browser cache is also empty). Browser WebGL screenshots, desktop keyboard play, mobile emulated touch, spoken audio and physical handset tests were therefore **not executed**. The two profiles (1280×720 normal and 390×844 reduced effects) exercise the actual stage and camera matrices against a mock renderer, not a browser or touch test. Whole-repository build, broad integration suite, exact-head CI, actual frame timing, 2D visual parity and full-game playback remain unchecked. Foot locking under lateral movement, pose-to-pose animation blending and cloth occlusion are not claimed; this candidate only resolves the documented half-kneel contact. Ordinary recoil and seated-drive pose contact were separately observed as future candidates; not modified here.

Before release: run the exact-head build and tests, use fresh disposable desktop and phone-size/touch Chromium contexts to open `/genine/index.html?chapter=4` and chapter 19, confirm mature warning/explicit sound choice, watch the kneel in WebGL and fallback, pause/resume, skip to the road, steer and brake by keyboard/touch, verify caption/sound choices and local progress preservation. Check all 14 scripted kneels (including mid-scene cues), run responsive visual comparisons and physical device validation. Do not merge or deploy without Howard's gate. No production, casino, finance, authorization, audio asset or shared runtime changes.

Next rotation: Slaughterhouse 9, then Keeper of the Rage. See [coverage](coverage.md).
