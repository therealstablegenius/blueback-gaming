# THE DON — existing interaction and companion ring surface contact

**RESERVE ONLY.** December 29 map-expansion pause, stability stop, and December 26 release freeze remain in force. Exact isolated parent [#763 / e3999045](https://github.com/therealstablegenius/blueback-gaming/commit/e3999045dd73b9038ef56915f99d4dcdcb798733) on the dedicated DON development line; the parent and dedicated production branch are retained intact. 141 exact Git blobs (title, tests, package and existing shared Three.js/game-input) verified before editing a copy of the prior authorized title fixture. AXIOM pipeline documentation reviewed: title uses the existing pinned Three.js r170, its own renderer and rigs. No cross-title engine adoption claimed.

## Verified defect and repair

The earlier root-height repair left a remaining edge case: a gold civilian/data marker centered on the sand beside an existing raised road could still disappear under the road. The existing coral recovery ring was fixed at world Y=0.09, hovering 0.150 authored units above flat sand (and 0.045 above an existing road). The title's existing floor and road were already authored, at -0.06 and +0.045. Use a conservative disk/rectangle overlap with those exact existing road dimensions; place the existing horizontal ring 0.03 authored units above the highest surface it can overlap. The civilian/case stays on its own center-sampled surface. Existing colors, mesh vertices, indices, ring radii, road geometry, gameplay recovery distance, UI, performance tier, state, controls, geography, missions, save, character memory, original media and all other games are unchanged.

This is an original interaction-marker presentation repair, not new terrain, geography, map boundary, road geometry, or a new map layer. The overlap test intentionally leaves the existing ring horizontal: when it spans both surfaces, the sand portion can still float by 0.135 units. It is not terrain-conforming mesh deformation, foot IK, surveyed metric accuracy or photorealism. No external assets or code imported; no cost. Existing materials and quality budgets retained (see provenance).

| Metric (fictional arena units) | Exact parent | Candidate |
|---|---:|---:|
| Gold indicator cases, 2 types × 2 episode surfaces × 8 points × 3 headings | 24 failures / 96 | 0 failures / 96 |
| Gold sampled mesh vertices below visible surface | 468 | 0 |
| Worst gold clearance | -0.075 | +0.030 |
| Recovery indicator contact cases, 2 episode surfaces × 2 roles × 2 tiers × 5 points | 40 failures / 40 | 0 failures / 40 |
| Recovery clearance, uniform sand | +0.150 | +0.030 |
| Recovery clearance, uniform road | +0.045 | +0.030 |
| Original rings: gold/coral outer radius | 1.35 / 3.00 | unchanged |
| Native title suite | 177/177 inherited passes | 179/179 including new contact cases |
| Existing original recorded MP3 decoded timing/envelope checks | 29 | 29/29, unchanged |

Two earlier visual assertions that expected the prior fixed coral Y were updated to the exact existing sand-plus-clearance expectation; range, color, visibility, recovery, projection and disposal checks remain. Negative baseline fails both new test groups as intended. Core recovery continues to require actual proximity; the new CPU regression also tests out-of-range and full recovery inside the exact radius.

## Paired native browser evidence

Four successful actual Chromium sessions (baseline/candidate × desktop 1100×700 and mobile-emulated touch 390×844). In every session: selected episode 7, launched, rescued an existing survivor with real mouse/touch or keyboard interaction, played original cue-0215.mp3 (advancing media clock and nonzero decoded PCM, RMS peak 0.156–0.209), moved 6.07–7.53 arena units by real keyboard/CDP touch, and entered the existing recovery range to restore the companion from staged near-complete progress. Both save and simulated memory strings were unchanged; zero page errors or failed requests in the successful sessions. Only test-controlled initial positioning, near-complete recovery progress and suppression of unrelated adversaries were injected. Eight paired fixed-camera stage screenshots and four playable screenshots inspected. The restored gold circle is visibly complete over the existing road edge on both profiles. The coral ring is closer to sand while preserving its range. Fixed camera and captured rectangle dimensions match each pair; fixed fixture HUD remains from the preceding playable session and ordinary play timing may differ.

| Fixed scene | Parent actual draws / triangles | Candidate |
|---|---:|---:|
| desktop edge | 153 / 51,278 | unchanged |
| desktop sand | 158 / 51,338 | unchanged |
| touch edge | 157 / 51,326 | unchanged |
| touch sand | 152 / 51,266 | unchanged |

No extra rendered draw/triangle cost in these four fixed paired scenes. No new meshes, textures, geographic data or cross-title changes.

All tests were local to the exact title fixture and used actual Chromium/SwiftShader rendering. The initial system Chromium shell could not start (missing binary); the available Chromium 158 build was used instead. An exploratory full-duration browser recovery fixture reached the software-renderer wall-clock timeout; the final reproducible browser fixture deliberately starts at 39/40 recovery progress outside the actual radius, then uses real movement to enter it and observes the existing transition to 40 HP and ring disappearance. A subsequent paired session captured both parent profiles but hit an element-stability screenshot timeout on the candidate desktop; the successful candidate run used an explicit measured canvas rectangle screenshot with a longer timeout. Image dimensions, camera and geometry counts match the parent captures. The full unseeded recovery progression is covered by CPU tests. No physical phone/GPU evidence, hardware FPS, full-game campaign, full CI or complete production release gate. Software captures are not performance benchmarks. Runtime changes are title-local.

Reproduce with Node 24 and the same pinned shared runtime aliases at public/casino-floor/three.module.js and game-input.js, all exact original project media:
- node --test the-don-tests/*.test.mjs
- python the-don-tests/verify_reconciled_audio.py
- python the-don-tests/marker_surface_contact_browser.py --before <exact-parent> --after <candidate> --out <evidence-dir> --chromium <working-browser-executable>

## Portfolio / production safeguards

Current main `49719230d0f95686033ebca2dd096922c32c5711`, universe door source (60 unique registered doors, not 60 verified live games), gallery, route file, AXIOM docs and open reserve PRs reviewed. No competing work added to the dedicated `the-don-production` or latest Cave Expedition, civilian aerospace, HHA, SH9, HEAVELL or other title work. Dedicated source branch and approved original audio source unchanged; current main narration manifest is still empty. 29 installed recordings match the earlier approved catalog, 201 prepared text cues remain unrecorded; no new source-matched approved recording has been located. No music or narration substituted. No aerospace code/asset intake or geography acquisition this pass.

All 31 unique workflow files across exact main and parent reviewed; this new stacked branch/pull request is not a production trigger. Current primary casino publish requires manual dispatch with reviewed exact SHA; map-worker is manually disabled; old parent deploy trigger matches main only, not this reserve. Read-only HTTP GETs returned 200 for health, KC 3D, Truth Ave, THE DON and lobby; these do not establish a successful interactive map boot. Prior main Azure workflow failed; no production intervention. Release HOLD.
