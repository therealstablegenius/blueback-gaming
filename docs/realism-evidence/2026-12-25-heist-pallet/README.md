# BLUEBACK HEIST — metric pallet and stacked-prop contact

**Status: isolated CPU-verified milestone, HOLD for playable browser/whole-release validation.** Baseline `e188b87a4fed18c637236088b1caeeddc30b4b6d` (2026-12-25 CST); branch `realism/heist-pallet-contact-20261225-2047`. Main advanced after this baseline to `9829fdc1cd1c4460cfac782cd0520eef4aecb675` (Institute enrollment/registrar and related build/routing; no overlapping Heist source or tracker files in compare). Reconcile independently before release. Source/gallery route `/heist` → `/casino-floor/heist.html`. This is an original fictional scene; no real premises, access layout, structural specifications or authentic gold payload are implied. Only visual prop contact changed. No combat, rule, loot, save format, movement, controls, audio, accessibility, crew/account, payment, ledger, geographic or production change.

## Verified defect → isolated change

The prior box-shaped pallets were centered vertically at the ground plane (half below the ground). The lower decorative bars floated 5 mm above their pallets; upper bars floated 10 mm above the first tier. Original pallet geometry was replaced by a single indexed geometry composed of three continuous stringers and five 26 mm deck boards. The 144 mm top height is a plausible visual reference: [EPAL's published nominal pallet height](https://www.epal-pallets.org/eu-en/load-carriers/epal-euro-pallet). Actual fictional footprint remains 1.4 × 1.0 m; the eight-part design is not an EPAL pattern, certification, manufacturer's model or load-capacity claim. No third-party model, texture, image, music or code was copied. Existing ingot shape, original X/Z positions and existing PBR colors/roughness/metalness retained. All contact points now use the visual pallet top and ingot height. Existing cast/receive-shadow flags, renderer, native Three.js and lighting remain unchanged for safety; no real shadow/lighting improvement claimed.

| CPU metric, all 12 props at source positions | Before | Candidate |
|---|---:|---:|
| Pallets penetrating ground >1 µm | 12/12 | 0/12 |
| Maximum modeled ground penetration | 75.000 mm | <0.001 mm (float rounding) |
| Lower tier open contacts >1 µm | 72/72 | 0/72 |
| Upper tier open contacts >1 µm | 72/72 | 0/72 |
| Largest vertical gap (lower / upper) | 5 / 10 mm | <0.001 / <0.001 mm |
| Full support of every lower-bar bottom footprint | not seated | 72/72 |
| Separate deck/stringer solids per pallet | 0 | 8 |
| Shared pallet geometry triangle count | 12 | 96 |
| Shared geometry attribute/index bytes | 840 | 6,720 |
| Total pallet + instanced bar triangles (all 12 stacks) | 1,872 | 2,880 |
| Unique visual geometry objects / materials | 2 / 2 | 2 / 2 |
| Stack mesh objects (all visible) | 24 | 24 |
| Texture additions / runtime dependencies | 0 / 0 | 0 / 0 |

The increase is 1,008 visible triangles in a fully visible fixture (+84 per pallet); +5,880 shared CPU array bytes. This low-count prop uses the same geometry across existing coarse-pointer and desktop paths. It adds no material, texture upload or animated object. Actual draw counts, GPU cost, render pacing, mobile performance, physical device and complete scene appearance are **not measured**. Existing desktop/touch resolution caps remain untouched. PBR wood grain, contact shadow detail and actual in-scene camera inspection remain future visual work; no new geometry collision is introduced. [Asset provenance](asset-provenance.json) and [exact metrics](metrics.json).

## Paired evidence

The test executes the exact before/after production allocation blocks with **Three r170**, including all 12 actual groups, shared material/geometry, and 144 bar transforms. The original renderer and input loop are not replaced. Independent scope guard compares the entire unchanged heist page script after the three inverse visual substitutions, and exact equality of the other Heist source files; original ingot position arrays are matched.

- [Before near](before-near-geometry.jpg), [after near](after-near-geometry.jpg); [before standing-height](before-standing-geometry.jpg), [after standing-height](after-standing-geometry.jpg). Inspected both pairs. These are original CPU diagnostic orthographic renders from exact indexed mesh positions and transforms, neutral floor, fixed directional diffuse lighting. They are **not screenshots from the live game, actual game renderer, photorealism, or performance evidence**.
- 4/4 [paired CPU contact, geometry, source and budget tests](contact-tests.log). 2/2 pre-existing Heist groups on [baseline](existing-baseline.log) and 2/2 on [candidate](existing-candidate.log), using the unedited `test-truth-ave.mjs` test-name filter. They cover the existing surface/geometry checks, local prep/save hooks, mocked crew logic and route/build assertions.
- Nested AXIOM0 51/51 and local sandbox demo exit zero; witnessed original sequence, deliberately modified export refused. [Log](nested-check.log). Two initial sparse checkout attempts yielded 47/51 and 50/51 with missing unmodified source/reference files; fetched those exact baseline files and reran successfully. No production casino account/transaction action.
- `node --check` for each changed production JS passed. Development test fixture uses local vendored Three revision 170 (`in-the-margin/game/js/three.module.js`) copied to the root dependency path for the existing test harness; no runtime dependency installed or changed. This is source-matched revision, not a full dependency/build parity claim.
- Both desktop and touch Playwright launch attempts failed before application startup: installed Chromium shell wrapper cannot locate `/usr/lib/chromium/chromium`. [Attempt log](browser-attempt.log). Actual playable scenes: **0**. Actual candidate WebGL frames: **0**. No frame-time, GPU, audio, headless browser, hardware or full-game completion claim. Full build/release, complete root tests, SaaS, CI and continuous/dense-scene tests not run on this sparse checkout. Keep release held.
- Reproduction from branch and available pinned parent:
  ```sh
  HEIST_EXPORT=/tmp/heist-meshes.json node --test docs/realism-evidence/2026-12-25-heist-pallet/pallet.test.mjs
  python docs/realism-evidence/2026-12-25-heist-pallet/preview.py /tmp/heist-meshes.json /tmp/heist-preview
  node --test --test-name-pattern='Blueback Heist' test-truth-ave.mjs
  (cd axiom0-casino && npm test && node src/demo.js)
  ```
  On an equipped checkout, build exact baseline and candidate separately, run existing `deploy/test-heist-visual.mjs` with `BASELINE_ASSET_DIR` pointing to baseline dist casino-floor, inspect all desktop/touch practice regressions and additionally capture identical low/standing prop views. Reconcile current main and run all existing sequential release gates before any promotion. Do not merge/deploy this branch.

## Aerospace / legal acquisition assessment (not imported)

The current repo already uses Three r170, AXIOM 3-tier KTX2/meshopt pipeline and WGS84/ENU aerospace kernel with Earth-rate/Coriolis terms; main's latest commit adds Estates flight integration. The Heist native renderer does not consume the AXIOM asset manifest, so this tiny original procedural geometry stays game-specific, not a cross-game conversion.

- **NASA WebWorldWind SDK**, [tag v0.11.0](https://github.com/NASAWorldWind/WebWorldWind/tree/69fa12c44afac9e2ff0e90d75821a32fe5b48219) (2022-06-01), commit `69fa12c44afac9e2ff0e90d75821a32fe5b48219`; official develop ref observed `5ffe2dfc54ab4d744fc9e587af9639c9910db228`. Public source fetched in an external, review-only partial clone; inspected package and root license, notice and WGS84 projection. SPDX Apache-2.0 at root; preserve copyright/attribution, license and applicable notice, mark modifications, respect patent and trademark terms. Third-party notice lists MIT (ES6-Promise, Proj4, JSZip) and SGI-B-2.0 (libtess.js), but notice is titled release 0.10, not 0.11.0. Verify actual component versions and full transitive notices/security before importing. AMD dependencies (Angle, Vec3, Logger, GeographicProjection, etc.), older Grunt/Karma toolchain, distribution uses a separate globe renderer; existing Blueback WGS84 functions and Three graphics make wholesale integration redundant. Candidate as offline geodesy comparison or separate educational globe only. No dependency install, build, benchmark, security audit or integration; no code cleared/imported into Blueback.
  - License PDF SHA-256 `b2ca63635b6cb2150785e1719f9157f8eb8b993f231fc4648e5101ef702e17b4`.
  - Third-party PDF SHA-256 `aa66b76a81da366c8b00c5c3f760a54527b0d36c3a1e31f3c5b419d8e7434584`.
  - `src/projections/ProjectionWgs84.js` SHA-256 `aff1d69702a6095f9c98562d881ab5cf99450d20fc8eebade68488a36008af7d`.
- **NASA Voyager twin-probe model**, [NASA Science source](https://science.nasa.gov/resource/voyager-3d-model/), NASA VTAD credited, glTF download 2.98 MB dated 2023-09-09. [NASA media terms](https://www.nasa.gov/nasa-brand-center/images-and-media/) generally permit government-origin educational/informational computer simulations with appropriate source acknowledgment; third-party materials, identifiers, commercial/endorsement and promotional uses remain restricted. Source page reviewed only: exact downloaded artifact/embedded material provenance, official repo link, redistribution/marks, scale, LOD, checksum and geometry runtime remain unverified. No model downloaded or cleared. No implication of NASA certification/endorsement.
- **SpaceX-related data:** community [r-spacex/SpaceX-API](https://github.com/r-spacex/SpaceX-API) is not verified official SpaceX, archived June 6, 2026, root Apache-2.0 code license does not establish rights in linked media, third-party data or logos. No imports, scraping, branding or spending. Seek explicit authorization on specific proprietary materials; otherwise original civil educational analogues.

[Rotating portfolio ledger](coverage.md). Next: ALES CIRCLE environment contact/material; reserve dedicated THE DON narration and character work without competing assets.
