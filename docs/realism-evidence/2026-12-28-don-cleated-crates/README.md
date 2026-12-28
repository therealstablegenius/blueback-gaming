# THE DON — original grounded cleated cargo crate

Reserve milestone, December 28, 2026 CST; parent `31e042f57a09a113cd9ebe2149b812ed5a609d2e`, dedicated `the-don-production`. No release authorization. No change to story, combat systems, geographic map, collision, save, objective, character rig, palm, original recordings or UI/input code.

## Design, provenance and asset limits
The prior two-box props had a flat untextured exterior and lower bound y=0.02 while the arena floor is y=-0.06: a nominal 0.08-unit gap. Replaced them with an original fictional civilian cargo crate: two grounded skids, a backed panel, separated directional-grain boards, framing cleats, supported lid and optional high-tier fastener heads. Structural vocabulary references the U.S. Forest Products Laboratory *Wood Crate Design Manual*, Agriculture Handbook 252, figs. 16, 18, 39, [source PDF](https://www.fpl.fs.usda.gov/documnts/usda/ah252.pdf#page=37). No reference imagery, scan, model, texture, drawing, or engineering design was imported or redistributed. Dimensions are original nominal metric-equivalent game units, not a measured real-world object or a calibrated full-arena metre conversion. This is decorative, not a functional load-rated crate.

`environment-crate.js` creates original direction-mapped UV grain procedurally (sRGB RGBA, mipmapped, no remote request). Wood is nonmetallic roughness .86; tiny high-detail dark fasteners roughness .68, metalness .58. Same renderer and lighting; no new post effects or shader dependencies. A per-arena factory shares immutable geometry, materials and the grain map between crates and creates fresh resources on each setup. No global disposed-resource cache; existing renderer disposal workflow remains unchanged. No new physics/collision or sound; no normal/height/AO texture or photographic realism claim. Existing terrain overlap, shadows, and contact on raised pavement or shoreline outside this Episode 1 test remain unverified. Medium is an asset factory option not automatically selected by the existing two-tier renderer.

| Asset metric | Before | High | Medium | Mobile |
|---|---:|---:|---:|---:|
| Nominal exterior width × depth | 1.4 × 1.3 | 1.4 × 1.3 | 1.4 × 1.3 | 1.4 × 1.3 |
| Bottom y / top y | .02 / 1.29 | -.075 / 1.29 | -.075 / 1.29 | -.075 / 1.29 |
| Floor contact gap (negative = embed) | +.08 | -.015 | -.015 | -.015 |
| Geometric support skids | 0 | 2 | 2 | 2 |
| Meshes per crate | 2 | 2 | 1 | 1 |
| Triangles per crate | 24 | 732 | 528 | 468 |
| Wood + metal members | 2 | 61 | 44 | 39 |
| Original grain dimensions | None | 128² | 64² | 32² |
| Base RGBA texture bytes, shared once per arena | 0 | 65,536 | 16,384 | 4,096 |

Original visual assets: code-generated geometry and albedo; origin Blueback original; no external asset dependencies; no third-party asset license added. Three.js exact 0.170.0 upstream dependency already in the project. Intended for THE DON's fictional crate-bearing scenes only; no cross-game compatibility or reusable SDK adoption claimed. All 12 paired positions in Episode 1 are unchanged within each quality profile; six authored crate-bearing themes use the same code path, only the coast-themed Episode 1 was browser-tested. Generic arena terrain/rock geometry remains stylized.

## Executed test evidence
Replicated 105 pinned original files and verified each Git blob SHA individually, including all 29 existing original MP3s, shared game-input, manifests and tests. Local fixture only, exact Three.js 0.170.0 from cached pinned npm package; no full site build, CI or production.

- Native Node v24.24.0: **121/121 baseline → 124/124 candidate** scoped `node --test the-don-tests/*.test.mjs`. New groups cover all three tiers, dimensions/contact, finite nondegenerate geometry, deterministic material/grain, distinct transforms, shared resources within arena and new resources across factory creation.
- JS syntax, Python harness compile, **29/29 FFmpeg waveform checks**, no changed audio blobs. 29 original recordings of 230 authored cues, 201 outstanding. Opening audio was actually requested using the user-facing button and measured by diagnostic Web Audio analyser (not speaker-loopback, no claim of full spoken transcript correctness).
- Actual loopback-only Chromium 158.0.8127.0 software WebGL: four paired sessions (baseline / candidate × desktop alongside Don and touch-emulated phone playing Don). In each, Episode 1 loaded, explicit audio opening produced nonzero signal, actual keyboard/touch moved player >0.75 units, pause/character inspection and resume preserved player/ally/score/progress, zero uncaught page errors. The subsequent fixed-camera fixture uses each profile's same episode seed, placements, camera and target; all pair comparisons passed on the collected records. Same-camera snapshots reviewed; portrait captures include full crate. No full nine-episode browser playthrough or real phone/controller tests, physical hardware FPS, dense-scene frame-time or repeated GPU lifetime profiling.

| Fixed camera | Before / after scene calls | Before / after scene triangles | Distinct crate geometries | Opening RMS candidate | Candidate motion |
|---|---:|---:|---:|---:|---:|
| 1366×768 desktop | 70 → 70 | 14,520 → 18,060 | 24 → 2 | .0099988 | 1.267 |
| 390×844 touch | 29 → 28 | 7,388 → 7,832 | 24 → 1 | .2558359 | .833 |

These are instantaneous actual renderer counters at the evidence camera, not performance benchmarks, and the angle does not see all props. Candidate crate textures: one unique map in each profile. The geometry detail has an explicit added triangle cost; frame pacing on actual devices is unknown. Preserve release HOLD.

## Before / after evidence
| Profile | Pinned parent | Reserve candidate |
|---|---|---|
| Desktop | ![Before desktop](shots/before-desktop.jpg) | ![After desktop](shots/after-desktop.jpg) |
| Touch | ![Before touch](shots/before-touch.jpg) | ![After touch](shots/after-touch.jpg) |

[Actual case data](browser-results.json), [portfolio rotation](coverage.md). Reproduce tests from the branch with pinned Three.js and shared input copied through the existing build or into a static fixture. Run `python the-don-tests/crate_environment_browser.py --before /path/to/parent/public --after /path/to/candidate/public --output /tmp/don-crates --chromium /path/to/chromium`. Both roots need the original narration folder and the exact built Three/input files. The updated harness also asserts the pair data; the same assertions were executed directly on the four collected records after capture. Run `python the-don-tests/verify_reconciled_audio.py` (FFmpeg required). Do not use production URLs.

## Coordination and next steps
PR #105 original approved narration catalogue unchanged, no newly approved source recordings identified. #266 arsenal child branch modifies renderer separately and must reconcile the utility presentation with the latest dedicated branch without erasing character/scene work; no changes to that branch. Existing main/azure and deployment workflows inspected; dedicated branch does not match production push filters. Keep unrelated map, casino, character, voices and aerospace workers separate. Next portfolio: standalone cabinet visual realism, without payout/RNG/account changes; next Don: remaining approved narration assets, then rock/shore contact or character material. 
