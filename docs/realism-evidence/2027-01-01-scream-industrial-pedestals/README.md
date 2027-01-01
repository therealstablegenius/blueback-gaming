# No One Can Hear You Scream — grounded existing industrial side cylinders
**RESERVE ONLY / DO NOT MERGE, DEPLOY OR ROLL BACK.** January 1, 2027 Central. Exact child of [#730](https://github.com/therealstablegenius/blueback-gaming/pull/730), `bcdb17b3e5633db89c48990b7036db530ad673db`. No map expansion or other game edits. The game identifies its interiors as original fictional spaces, not georeferenced reconstruction. Current main `49719230d0f95686033ebca2dd096922c32c5711` and dedicated THE DON refs inspected. Previous gallery, pew and observation monitor improvements preserved.

## Confirmed defect and scope
Six original decorative side cylinders in each of Chapters 6 (boiler) and 8 (foundry) ended 0.50 authored metres above their existing floor Y=0. Add a generic three-piece floor pedestal under each: 0.58 m diameter base × 0.09 m, 0.36 m shaft diameter × 0.33 m, 0.54 m collar diameter × 0.08 m. Four plane contacts per pedestal (floor, two joints, side-cylinder foot); all pieces are inside the original 0.60 m diameter cylinder footprint. No existing geometry moved, no collisions added, and no change to piston motion, chapter layouts, paths, objectives, saves, narration, input or shared engine. Foot support is a plausible fictional presentation choice, not proof that the original decorative pipe required a particular real-world support or that this is a structurally certified design. Reference: [PHD floor stanchion concept](https://www.phd-mfg.com/products/pipe-hangers-devices/pipe-supports/pipe-flange-support/) for general base/upright/flange concept only. No copied assets, manufacturer dimensions, textures, external code or spending.

| Measure | Exact parent | Candidate |
|---|---:|---:|
| Side cylinders (two chapters) | 12 | 12 |
| Side cylinders without grounded pedestal | 12 | 0 |
| Floor-to-cylinder vertical gap | 0.50 m | 0 within 2 μm test tolerance |
| New pedestal pieces | 0 | 36 (18 per scene) |
| Chapter 6 world mesh objects / triangles | 69 / 3,360 | 70 / 4,224 |
| Chapter 8 world mesh objects / triangles | 57 / 3,216 | 58 / 4,080 |
| Additional batch / visible triangles per fully submitted scene | 0 / 0 | 1 / 864 |
| New texture bytes | 0 | 0 |
| All nine original obstacle, objective marker, moving piston and non-pedestal mesh descriptors | unchanged | exact parity |
| Other seven world mesh and triangle budgets | unchanged | exact parity |

One instanced 12-sided unit-cylinder batch per affected scene, using existing iron PBR material (.6 roughness, .55 metalness). Existing art and light tiers retained; no new texture, resolution, LOD, cross-game integration or quality-control code. Low and high settings tested. All 18 instances are submitted when the batch is visible; this does not establish hardware performance. CPU test verifies instance and noncached geometry disposal.

## Local source/regressions
59 exact parent title source, tests, vendor/license and voice blobs matched the GitHub tree, including every original voice MP3. Node 24.24.0: exact parent 44/46 (two new expected missing-pedestal failures), candidate 46/46; all 41 inherited tests pass both. All nine paired original transforms, dimensions, material descriptors, obstacle arrays, markers and moving-piston positions equal, with descriptor hashes recorded in native-metrics.json. Regenerate full paired source descriptors from test log and compare using the included script. Suite-summary logs omit the large duplicate INDUSTRIAL_METRICS lines; native-metrics.json retains comparative counts, descriptors' hashes and the nine original collision, marker and moving-piston arrays. No outside dependencies or source files altered.

## Fixed WebGL visual evidence
Eight paired identical-camera actual Chromium 158 software WebGL captures, Chapter 6 and 8, desktop 900×600 high and touch emulated 390×740 low viewport. Both variants use the same authored lighting and seeded room geometry. Actual camera/projection matrices match each pair. Confirmed the previously free-ending brass side cylinder now terminates on a floor-to-cylinder iron pedestal in both rooms, on both viewports. The detail scene uses the actual title world builder and renderer, not an artistic mockup; it excludes player, HUD and independent surreal layer to show contact unobscured. This is a localized visual fix, not photorealism or measured real-world facility accuracy. Original main boiler overlap and decorative noncolliding pipe footprint remain unchanged.

| Detail fixed camera | Parent draws / triangles | Candidate |
|---|---:|---:|
| Chapter 6 desktop | 29 / 1,252 | 30 / 2,116 |
| Chapter 8 desktop | 27 / 1,228 | 28 / 2,092 |
| Chapter 6 touch | 19 / 1,024 | 20 / 1,888 |
| Chapter 8 touch | 19 / 1,024 | 20 / 1,888 |

An initial view at z=10 was blocked by an original concrete pillar; the detail view instead focuses on existing z=-4 cylinder, with identical baseline/candidate camera. Initial detail browser context reuse also failed because the local single-process Chromium closed the process; separate process per viewport fixed it. Initial error retained, 8 final detail screenshots reviewed. The game-pair harness retains exploratory occluded camera metrics (not used for the detail table); game files were untouched by harness setup except disposable local fixture pages, excluded from commit.

## Real playable browser checks
4/4 paired native Chromium story-mode sessions (exact parent and candidate, desktop keyboard and mobile-emulated CDP touch), each actually entered Chapter 6, moved right and forward, paused/froze movement, resumed, entered Chapter 8 and moved again, then reloaded the original checkpoint system. 8 gameplay captures reviewed. Original chapter-6 and chapter-8 narration requests all returned HTTP 200 in all sessions; actual audible mix and media timing not measured (headless browser muted). No page errors, failed non-favicon HTTP requests, unexpected external requests or WebGL context loss in these sessions. Chapter-8 reload retained original checkpoint behavior (spawn and uncollected objectives); no claim of full chapter completion or arbitrary mid-mission save restoration.

Two additional candidate-only continuous action-mode smoke sessions succeeded: Chapter 6 desktop actual keyboard movement x=1.162 and Chapter 8 touch actual CDP movement x=1.503, original scenario names and objective state retained, pause freezes movement; browser and request errors zero. No full continuous campaign, hardware GPU/phone, frame-time benchmark, audio quality, full CI, full production build or map boot/recovery certified. Existing portrait HUD occupies a substantial portion of the screen; untouched.

Reproduce from exact parent and candidate isolated worktrees. Copy title tests into each game folder and existing test package.json just as existing release gate does; copy new test to the parent for expected negative control:
- `node --test tests/*.test.js` in each game directory, save full stdout.
- `python tests/realism/compare-industrial-metrics.py baseline.log candidate.log native-metrics.json`
- `BROWSER_PATH=/path/to/chromium python tests/realism/scream-industrial-pedestals-pair.py <baseline-root> <candidate-root> <evidence-dir>`
- `BROWSER_PATH=/path/to/chromium python tests/realism/scream-industrial-pedestal-detail.py <baseline-root> <candidate-root> <evidence-dir>`
- `BROWSER_PATH=/path/to/chromium python tests/realism/scream-industrial-action-smoke.py <candidate-root> <evidence-dir>`

Local test browser was the already installed Chromium 158.0.8127.0 with bundled matching SwiftShader libraries and ICD; LD_LIBRARY_PATH and VK_ICD_FILENAMES provided to launch. Existing assets and original narration were served only through localhost. No browser dependency added to release runtime.

## Release / production safeguards
28 unique workflow files (26 names) across current main and exact parent were read and compared. New reserve branch has no production push trigger; current main Worker requires manual reviewed exact SHA, older parent deployment triggers main only. Existing Scream pull-request gate has contents-read permission and tests/build only; draft may run it, not a deployment. Map-worker disabled manually. Recent main Worker run 53061424784 completed successfully; Azure run 53137558827 failed. Read-only unauthenticated HTTP checks, following redirects, gave 200 for health, KC3D, Truth Ave, THE DON, Scream and lobby; these are availability GETs, not a live map playable certificate. No production writes, rollbacks, deployment, workflow dispatch or map expansion. Dedicated DON and audio source refs unchanged, and main manifest remains empty; prior reserved 29 original recordings retained, 201 unrecorded per prior audit. Portfolio coverage and next rotation in coverage.md. HOLD pending Howard's specific approval and all applicable release gates.
