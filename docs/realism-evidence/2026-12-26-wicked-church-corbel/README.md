# Wicked Cricket — seated church aisle arches (2026-12-26, CST)

**Isolated candidate; release HOLD.** Parent main: `d302f9a1235caba1702a371bc7ad68d6f824d252`. Branch: `realism/wicked-church-corbel-20261226-0047`. Prior rotating portfolio ledger: [STL sixth canopy](https://github.com/therealstablegenius/blueback-gaming/commit/7e66a6387c89d1cc4464c015fbd12515a72619b4). Current [coverage ledger](coverage.md), [provenance](asset-provenance.json).

## Verified issue and change
The actual procedural church form A aisle arch mesh ends detached from the side walls: 216/216 measured endpoints in six authored episodes (1, 2, 3, 4, 5, 8), each tested on normal and low quality. The exact gap was 148.418 mm, measured from world-space endpoint vertices. Added original stepped stone corbel geometry using the existing arch palette and MeshStandardMaterial (roughness .85, metalness .03), not a new shader or texture. Lower block .52 × .32 × .56 m, upper .88 × .28 × .76 m, .12 m wall embed, .04 m block overlap, at least 3.55 m clear floor height. 216/216 endpoint seats now supported. The original arch placement/vertices, stage solids, authored stages (all 81), collision, lighting, narrative, maturity warning, audio and controls remain unchanged in source. Only the arch method in wicked-kit.js changed; no shared-engine or transaction changes. This is fictional architectural plausibility, not engineering assurance. Generic architectural reference only: [Solihull Council glossary](https://www.solihull.gov.uk/sites/default/files/migrated/Planning_SPG1Historicenvironment.pdf#page=18); no reference imagery or artwork imported.

## Measured evidence
| Metric | Before | After |
|---|---:|---:|
| Unsupported endpoints (six stages × two tiers) | 216 | 0 |
| Supported endpoints | 0 | 216 |
| Episode 1 arch geometry | 4,284 triangles | 4,284 triangles |
| Episode 1 extra support geometry | 0 | 432 triangles |
| Isolated identical camera draw calls, both tiers | 5 | 6 |
| Isolated identical camera triangles, both tiers | 4,332 | 4,764 |
| Source-page desktop single frame calls / triangles | 62 / 143,450 | 63 / 143,882 |
| Source-page low/touch single frame calls / triangles | 55 / 65,910 | 56 / 66,342 |
| Desktop W deterministic movement, m | 6.6973078444 | 6.6973078444 |
| Touch CDP stick deterministic movement, m | 5.8601443639 | 5.8601443639 |
One instanced batch of 18 supports in episode 1, 24 triangles/support; both tiers use the exact same bounded geometry, zero new texture bytes. No extra collision or light work. No hardware FPS, frame time, memory, dense-scene performance, or photorealism claim.

## Paired images — fixed camera
| Tier | Actual pinned source page before | After | Isolated geometry before | After |
|---|---|---|---|---|
| Desktop 900×650 | [before](baseline-desktop.jpg) | [after](candidate-desktop.jpg) | [before](fixture-baseline-desktop.jpg) | [after](fixture-candidate-desktop.jpg) |
| Touch 390×650 | [before](baseline-touch.jpg) | [after](candidate-touch.jpg) | [before](fixture-baseline-touch.jpg) | [after](fixture-candidate-touch.jpg) |

Actual page camera (-7.4,1.65,6.5), looking at (-10.1,4.05,4), FOV 62. Paired geometry fixture isolates the *actual* Wicked mesh at the same fixture camera for before/after; its images are not full gameplay. Actual page caption timing may differ. Browser: local Chromium 158.0.8127.0, software ANGLE SwiftShader; Three r170 npm tar SHA256 4a608a355dcaba72e0e5383cdc814303f5b6060b43c238cdf6932dceb699238d. No external requests. Missing optional modules, textures and recordings are explicitly logged; browser audio muted, so no audible playback claim. These are scoped game-source subsets and not complete installations.

## Checks executed
- [New metric and preservation tests](arch-tests.log): 3/3 passed. [Script](arch.test.mjs).
- [Baseline](baseline-scoped.log) / [candidate](candidate-scoped.log): existing eight scoped Wicked groups each pass; single episode smoke and recording file existence bypassed. [All six affected episode runs baseline](baseline-aisles.log) / [candidate](candidate-aisles.log): one existing grouped test each passed.
- Isolated geometry: [results](fixture-results.json), four software-rendered sessions, zero context losses. [Fixture](arch-fixture.html), [runner](fixture.cjs).
- Actual source page: [results](browser-results.json), [log](browser-final.log), [runner](paired.cjs), four normal/low desktop/emulated touch sessions, warning → start → rendered real stage → actual keyboard or CDP touch input → pause/resume/quit via DOM button invocation. RAF held for deterministic steps (render restored afterward). Physical desktop pause-button click was intercepted by pointer lock in both versions on first attempt, not claimed as a mouse-click pass; corrected fixture exits pointer lock and invokes DOM buttons. No page errors or context loss. No continuous-rate or hardware test.
- [Nested casino core](casino-core.log): 23/23, [sandbox demo](casino-demo.log): expected verified SINGS then tamper SILENT. No real transaction or casino system changes.
- Full 81-episode simulation attempted but interrupted, not passed. Full root build, full nested suite, CI, physical devices, full asset/audio playback, dense-scene/device benchmark, complete gameplay and release gates not run.

Reproduction: put scripts in `evidence/` adjacent to `baseline/` and `candidate/` snapshots containing pinned source under `axiom0-casino/floor/`; use matching local Three r170 and its local imports, Playwright and Chromium. Copy arch-fixture.html to both floor directories. Run `node --test evidence/arch.test.mjs`; execute `CHROME_PATH=/path/to/chromium node evidence/fixture.cjs` and `CHROME_PATH=/path/to/chromium node evidence/paired.cjs`. See scripts for exact snapshot/measurement logic. Existing scoped tests use EP=1 and EP=1,2,3,4,5,8 with recorded-file bypass for the subset, not substitute audio.

## Aerospace evaluation / THE DON
No external geometry/code imported or acquired this pass. Civilian candidate satellite.js 6.0.1 pinned source `33b96e54c8085d2a8c2b2c17b25f8e7260d743e5` (annotated tag object 7d8f2bc3c261b996d7e4d0453a89ed4817420f59): [MIT license](https://github.com/shashwatak/satellite-js/blob/33b96e54c8085d2a8c2b2c17b25f8e7260d743e5/LICENSE.md) requires retention of notices; [manifest](https://github.com/shashwatak/satellite-js/blob/33b96e54c8085d2a8c2b2c17b25f8e7260d743e5/package.json) declares no runtime dependencies, CJS/ESM build entries, dev toolchain needs evaluation. Candidate only; separate pinned distribution checksum, source/build dependency security audit, benchmark and actual integration tests still required. No spending; no promises of clearance for unexamined NASA/SpaceX/other assets.
THE DON head 3c733e5f91278e55f8f64594b7575380b902d237 remains isolated and unchanged; prior measured catalog has 29/230 recorded cues, 201 unreconciled. No new approved original narration matching the outstanding cues identified this pass. Maintain audible playback/timing as top dedicated priority before geometry.
Next rotating candidate: Black Salt across its three parts; reconfirm current routes and worker branches before changes. No merge, deploy, new shared resources or production changes.
