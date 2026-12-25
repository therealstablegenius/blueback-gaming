# Infinite Queen — metric visual sole contact (isolated candidate; RELEASE HOLD)

**Date:** 2026-12-25 CST. Parent: `afe6fecad57ffba3fde4c8cfc81c4ca44759d235` (main). Branch: `realism/queen-sole-contact-20261225-1547`. Two game-source edits only: `axiom0-casino/floor/queen-rig.js` and `queen.js`. Exact parent blobs respectively `7f2523db923d0ed53e8a0435d7e1a93704cec48e` and `07800bf79ca2a7b1fdf2defe8d0a5585f6da4b4b`. Both historical Queen branches (`queen-episode-1`, `graphics/queen-20261222-2350`) are ancestors of main; no independent active Queen PR identified. Latest Mall realism ledger carried forward in [coverage.md](coverage.md). No main merge, live deploy, wagering, payment, ledger, account, map or shared-engine edits.

## Defect and scope

Arrion's existing articulated original character has 0.102 × 0.028 × 0.262 m sole meshes. The previous animation filtered the pelvis height independently of actual sole geometry. In idle this puts visible shoe edges below the root support plane; during ordinary run both shoes can float above it, even when the game's rules mark her grounded. These are visible pose defects, not errors in the collision floor. No new character geometry, texture, third-party art, licensed model, audio or copyrighted music added. Existing skin/hair, clothing, palette, scale, accessories, joint rotations and all current materials are retained. Original materials (e.g. sole 0xb3243c, roughness .7, stock metalness .04) remain unchanged; existing low/high mesh and hair tiers, textures, loader and lighting remain in place. No new network, texture or geometry memory costs; one reusable Matrix4, two computed sole bounds and cached chains.

The original procedural rig remains the same. The post-pose calculation finds the exact lowest rendered sole corner in root-local metres via the affine joint-chain transforms. Only the visual pelvis Y is adjusted, bounded to ±0.12 m; the filtered uncorrected animation height remains separate so the correction cannot leak into later non-ground pose states. Ordinary walking/running or standing opts in only when the rules say grounded and not running along a wall; the title-screen idle explicitly opts in. Car/boat lane modes, wall-running, vault, roll, riding, fall, climb, slide, hook, glide and airborne states do not opt in. Gameplay position, collision, mission/save state, input, gear geometry, dialogue, narrator and audio are untouched. Effects anchored to the rig follow its visual body as before. This is a local vertical support approximation, not world-space stance locking, slope/step IK, motion capture or a biomechanical running simulation. The ±0.12 m cap can leave residual contact error during unusual transitions; no claim that all transitions or surfaces are solved.

Reference for physical principle only: [NIA gait variables, stance/heel/toe phases](https://agingresearchbiobank.nia.nih.gov/studies/most/documents/download/Variable_Guides/MOST_GaitBalanceActivityOutcomeVariables.pdf/#page=9), [peer-reviewed walking gait overview](https://pmc.ncbi.nlm.nih.gov/articles/PMC6169210/). Real walking alternates stance and swing; source text/images not reused, and the game does not model running flight phases. This is original game-specific correction, not recreation of a real person or medical/physical gait assessment.

## Measured before/after

All geometry checks use exact current Queen source and Three r170. The CPU test samples actual rendered sole vertices under transformed root, not a hypothetical ankle approximation. 4,200 measured samples per tier (five speeds 0/1.7/3.4/6.6/8 m/s, 30/60/120 Hz, warmup excluded). Both tiers have the same sole geometry. Numbers at floating-point tolerance represent mathematical fixture results, not real-world measurement.

| Metric | Parent | Candidate |
|---|---:|---:|
| Samples with support error greater than 5 mm, both tiers | 7,920 / 8,400 | 0 / 8,400 |
| Lowest penetration (root-local, settled samples) | -25.756 mm | < 1e-9 m absolute |
| Maximum hovering gap (root-local, settled samples) | 109.482 mm | < 1e-9 m absolute |
| Exact fixed camera run pose, 218th tick at 120 Hz, 6.6 m/s | 83.312 mm gap | < 1e-9 m |
| Actual local desktop low gameplay support probe | 57.210 mm gap | < 1e-9 m |
| Actual local touch low gameplay support probe | 79.867 mm gap | < 1e-9 m |
| Mesh count / per-geometry vertex/index counts / material choices | Original | Identical |
| New assets/downloads/textures | 0 | 0 |

Five paired Node groups passed: two quality profiles, three step rates, root transforms, full geometry count identity, non-contact states including transitions after grounded animation, bound check and exact caller delta; see support-results.log. Original Queen rules `test-queen.mjs` **7/7 on both parent and candidate** including all nine normal and nine hard simulated challenge completions, traversal, enemy/rule checks and all 18 authored recording files present. Exact source hashes for core `468e1683081344338b32b77a346dca29444e443f`, gear `82e43c0fac1210210e91b1a778aa0e9fa2e98cef`, tests `6b55ebbf97dae968b0e8334970d74e7b9f02fc6a`, deployment narration indexing script and all 18 audio blob SHA-1s matched current main. This last check establishes file presence and parity, not audible review. Earlier partial check omitted required files; dependencies were supplied and final paired run passed fully. Syntax checks on both modified modules passed.

## Identical-camera WebGL evidence

Four real local software-WebGL renders of the exact Queen rig, original material and original animations with a neutral fixture ground plane, fixed seeded randomness, identical per-profile cameras and original low/default tier. These are **isolated character diagnostics**, not full game scene images. Matched pose 218 updates at 120 Hz; desktop 640×420 close-up and touch 390×600 full body. Camera and lighting rig are fixed per profile; not different angles between parent and candidate. No external artwork. Chrome 158 SwiftShader. Images reviewed; floating sole is now in contact. Desktop cropped-frame draw count 59→63 / triangles 62,144→65,684 because the camera sees more of the shifted original character; the full-body low/touch counts 76→76 / 34,698→34,698. No geometry added; full-scene timing unmeasured.

| Parent | Candidate |
|---|---|
| ![Desktop parent](fixture-parent-desktop.jpg) | ![Desktop candidate](fixture-candidate-desktop.jpg) |
| ![Touch parent](fixture-parent-touch.jpg) | ![Touch candidate](fixture-candidate-touch.jpg) |

## Actual local application interaction

Four paired isolated sessions (both revisions × desktop/touch, reduced-motion, explicit low quality) used the exact source Queen HTML, game module, rig, core, gear, kit and all direct Queen runtime module source blobs matched main. Pinned shared Three r170 and built static dependencies from a prior local build are not an exact-current whole-repo build; no injected lobby/radio script in the raw source page. Only localhost requests allowed, test-only isolated local save unlocks challenge 2 (the first roof on-foot segment), audio switched off. Actual DOM menu, level button, keyboard or CDP touch joystick; paused/resumed by buttons. Actual WebGL frames before and after movement, with intermediate 1/60 manual game-frame steps holding only renderer.render to avoid software GPU saturation. The original game loop, state, rig and input handlers ran; pointer lock stubbed in test only. No full continuous-render trial claimed.

Results: 4/4 passed, no page errors; desktop z=4→1.15222677 m, touch z=4→1.62685564 m, exactly identical parent/candidate. Ground flag true; support results above. Desktop actual scene renderer calls 251→251, touch second frame 245→245 across revisions. Touch joystick transform cleared on actual release. No physical phone, GPU, performance/frame-pacing, player listening, full-world visual, full build, CI or release check; **HOLD** for these and all existing release gates. No main merge or deploy.

## Reproduce

Use a disposable pair parent/ and candidate/ with package.json type module; copy exact baseline and modified source `axiom0-casino/floor/queen-rig.js`, `queen.js`, `queen-core.js`, `queen-gear.js`, exact raw queen.html, pinned Three 0.170.0 module as three.module.js, current test-queen.mjs and deploy/queen-lines.mjs, kc-tour-lines.js and queen-voice directory. For the actual page test, supply a locally built casino static root. From the disposable pair root run:

```sh
node --test /path/to/queen_support.mjs
(cd parent && node --test test-queen.mjs)
(cd candidate && node --test test-queen.mjs)
cp /path/to/queen_fixture.html parent/fixture.html
cp /path/to/queen_fixture.html candidate/fixture.html
CHROMIUM=/path/to/chromium python /path/to/queen_browser.py
DIST_ROOT=/path/to/dist-casino CHROMIUM=/path/to/chromium python /path/to/queen_input.py
```

Use Node 24, Python Playwright, a working Chromium with SwiftShader support. The evidence scripts only create local diagnostics. Review all four actual paired image outputs and raw JSON. Conduct complete current-main build and release suite, continuous desktop/touch play, accessible/reduced-motion review and physical hardware/audio checks before integration.

## Aerospace / hyper-emulation coordination

Inspected current AXIOM package, renderer/quality pipeline documentation and seven-asset manifest (Three 0.170.0, tiered GLB/KTX2/meshopt and optional streaming); Queen uses an existing direct Three procedural rig, not those asset loaders. No unverified adoption of new engine features, no imports or geometry shared across games.

Civilian planetary rendering candidate: [NASA Web WorldWind](https://worldwind.arc.nasa.gov/web/) v0.11.0, release commit [69fa12c44afac9e2ff0e90d75821a32fe5b48219](https://github.com/NASAWorldWind/WebWorldWind/commit/69fa12c44afac9e2ff0e90d75821a32fe5b48219) dated 2022-06-01, pinned [package.json](https://github.com/NASAWorldWind/WebWorldWind/blob/69fa12c44afac9e2ff0e90d75821a32fe5b48219/package.json) blob 8be0900e82ba3c50be35f58ed20835321b9eed07, [Globe.js](https://github.com/NASAWorldWind/WebWorldWind/blob/69fa12c44afac9e2ff0e90d75821a32fe5b48219/src/globe/Globe.js) blob 6cd47145545c65ff1901185d28028d41d4608e19. Apache-2.0 declared by package and file notices, includes ES6-Promise, Proj4, JSZip (MIT), libtess.js (SGI Free Software License B), separate third-party notices PDF. Commercial redistribution needs original license and notices, marking changes, individual third-party terms, no trademark rights or endorsement. AMD/RequireJS and own globe renderer differ from AXIOM ESM/Three stack; do not fork whole renderer or assume drop-in compatibility. Old Grunt/Karma development stack and security/maintenance, package hashes/notice completeness, integration test and terrain provider rights unresolved. Remote imagery and DEM services require individual authorization; no automatically harvested data, logo, proprietary spacecraft or SpaceX material. No new source or visual asset imported; candidate review only. NASA NAIF/SPICE, GeographicLib, satellite.js and prior engine trig numerical hold remain recorded in prior evidence. No spending.

**Next:** PASEO, then PROSPECT, SHE DEVIL, HEIST and older unvisited title-specific assets/characters. Review newer branches and all release-held candidates before integrating. THE DON isolated head held unchanged at `3c733e5f91278e55f8f64594b7575380b902d237`, 29/230 original recordings installed, 201 still pending; main DON manifest remains empty; no competing code.
