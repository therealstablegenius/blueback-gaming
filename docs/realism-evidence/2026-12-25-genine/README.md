# GENINE — packed surface realism, 2026-12-25 CST

**Candidate only; release HOLD.** Main source baseline `d216816be27de9febd5c0ffba3dbd7d90f5c0709`. Branch `realism/genine-road-orm-20261225-0847`. This independent environment pass revisits GENINE after the prior cast-contact and other portfolio work; it does not merge or modify `realism/genine-half-kneel-20261225-0247` (cast-only) or the superseded street branch. No edit to map coordinates, routes, camera, meshes, collisions, characters, dialogue, saves, audio or account/payment systems. Separate DON production branch unchanged.

## Defect and candidate

The current Genine road renderer had shared albedo and normals but did not request the already available packed occlusion/roughness/metalness (ORM) maps. Asphalt therefore rendered with uniform roughness 0.92 even though the author-provided wet-asphalt material includes substantial roughness variation. Its "PBR 3/3" label counted only loaded albedo textures, not complete material-source sets.

Reuse the exact existing shared WebP assets already delivered by the casino build (no new textures on disk, no new external imagery). High/medium desktop path uses linear ORM, shared single texture object, same UVs and repeats as color/normal, roughness and metalness factors 1, AO intensity 0.7. The coarse-pointer/mobile path samples only the roughness channel from the same data, uses dielectric metalness 0, skips the nearly white AO and near-zero metallic channel to reduce fragment work. Existing screen pixel-ratio governor unchanged. No claim of new engine adoption; Three.js 0.170.0 existing runtime. Scalar fallback unchanged on missing ORM; status counts complete source sets (color, normal, packed data) and paused/showroom renders invalidate on each successful load.

The packed-channel interpretation follows the [Khronos glTF 2.0 metallic-roughness specification](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#metallic-roughness-material); original internal asset kit and [current AXIOM pipeline documentation](../../engine-pipeline.md) use this layout. These are existing repository assets authorized for this game; no independent external license asserted. No third-party bytes added or copied into the repo. Real road centerline attribution and fictional historical environment distinction preserved. Neither the material nor the building meshes are measured photographs of Prospect Avenue. No true environment reflections/GI added.

## Provenance and bounded asset budget

Exact packed-source Git blob IDs at pinned main (under axiom0-casino/floor/kc3d; all 512×512, 8-bit RGB, source file hashes verified):

| Texture | Git blob | Bytes | Green min–max / mean /255 | Red mean /255 | Blue mean /255 |
|---|---|---:|---|---:|---:|
| wet_asphalt_orm.webp | f4691e54b9ef0fa9d7c6e51edbfd59cf2f6f78f5 | 47,398 | .098–.682 / .402 | .961 | .0035 |
| dark_brick_orm.webp | dc5422b9ad1b62b2cff77933ac28abeeaa48f165 | 29,576 | .675–.969 / .793 | .925 | .0023 |
| sidewalk_orm.webp | c32fffea6dfe81beb779052ee84a9be4cce4dddd | 34,392 | .698–.965 / .834 | .949 | .0022 |

Decoded via Pillow RGB; values are map statistics, not geophysical or real-material measurements. Each set has one additional shared texture object (3 total, not 9). Additional cold transfer at most 111,366 existing compressed bytes; estimated 4 MiB for three RGBA8 512² textures with full mip chains, excluding driver overhead. Not measured GPU VRAM. Mobile uses no more than one added texture-channel sample per surface, vs three channel reads on the desktop path; same 3 texture allocations. No new geometry, LOD, collision or new asset generation; no new download beyond existing files that were previously unused by this game. No new GPU effects or shadows.

Metric geometry check: road ribbon width 11.5 m, sidewalk ribbons 1.5 m each, same heights 0.01 and 0.09 m, 254 vertices and 756 indices each in the sampled scene, same UVs and upward normals. Same original 1:1 game-space route positions, no actual curb-width or building-footprint verification implied.

## Paired evidence

Pinned exact source fixture at `/genine/index.html?chapter=1`; repo manifest verification used Git blob SHA against retrieved source and copied cached matching assets. Three module SHA-256 ce1fa418de16a19495a9f72495580e3015d7745c296d3ce0485897f902ddedfb, pinned npm version 0.170.0. Identical diagnostic camera, route Prospect Ave, 24 m from start, x=0, reduced effects, speed 12 m/s; fixed state through `createView`; observation-only capture hook injected into the local diagnostic response for both revisions. No hook in production code. Screenshots are render captures, not photographs. Bright and darker patches are more distinct in wet asphalt under the existing lamp/beam; curb/brick changes subtle. Source texture is stylized and appears tiled; no claim of road-surface calibration or photorealism.

| Profile | Before | After | Draw calls | Submitted triangles | Renderer texture count |
|---|---|---|---:|---:|---:|
| Desktop 960×640 | [before](before-desktop.jpg) | [after](after-desktop.jpg) | 632 → 632 | 76,660 → 76,660 | 11 → 14 |
| Emulated touch 390×844, buffer 565×1223 | [before](before-touch.jpg) | [after](after-touch.jpg) | 580 → 580 | 75,888 → 75,888 | 11 → 14 |

Chromium 158.0.8127.0 ANGLE Vulkan SwiftShader, software renderer. Three draw/finish/one-pixel-readback repetitions after warm-up, same buffer/camera: desktop median 285.0 → 162.3 ms, touch 121.3 → 135.1 ms. High contention and only three samples; not presented frame times, physical FPS or a speedup claim. **Touch sample slower; performance parity not established and release remains on HOLD.** Initial all-channel touch trial measured 100.6 → 126.9 ms; candidate thereafter uses reduced-channel path. No apples-to-apples hardware comparison. Need actual mobile GPU sustained dense-scene performance, thermal/load and quality tuning before release. Raw metrics and camera/geometry comparisons: [browser-results.json](browser-results.json).

## Regression gates

- Baseline: 20/20 existing Genine Node test groups. Candidate: 24/24, including four new groups covering complete-set accounting, packed-map/linear handling, missing-map fallback, and coarse-pointer sampling. Existing tests cover 81 chapters, all 100 routes, story, progress and browser entry conditions. Scoped, not whole repo suite.
- Matched desktop and emulated touch real WebGL diagnostic sessions passed (same geometry, pose, render buffer, draws and triangles; packed maps visible to materials). Full gameplay page smoke used actual unchanged app runtime (without injected diagnostic hook), warning and skip-to-drive, real keyboard/touch steering with HUD longitude displacement >= 0.00002°, brake press/release, pause/resume, showroom rotation, archive, mute state. No page errors.
- Blocked ORM request test: still playable with status 0/3. Forced WebGL2-unavailable test: actual accessible 2D fallback playable with no showroom. No page errors other than expected 404 in blocked test. No login or backend actions; sound remained off as by default.
- Tests used a local static exact-source fixture, not full build or live production CSP. The router source confirms same-origin script/asset policy and build copies public + entire kc3d folder; full build, CI, full 81-chapter browser playthrough, real devices, sound playback, assistive-tech testing and measured sustained hardware frame pacing were **not run**. No merge or deploy.
- Reproduce: checkout pinned main and save public/genine/render.js as baseline/render.js; apply this candidate. Build root or fixture with pinned Three and exact shared assets as above, run `npm run test:genine` and `CHROMIUM_PATH=/path/to/chromium python deploy/test-genine-material-browser.py <static-root> baseline/render.js <out>`. Use disposable local browser contexts only (no protected services).
- Coverage handoff: [coverage.md](coverage.md) carries latest Arena ledger and previous isolated candidates. Next I-70 (before London/Estates/Heavell). GENINE UV repetition, physically correct reflection and wheel/road contact remain queued independently.

## Civil aerospace acquisition handoff

Inspected current local pipeline and separate Blueback 3D Engine README (metric glTF/ORM/LOD, compressed asset support, opt-in). Prior Arena candidate already evaluated MIT satellite.js 7.2.0 exact source subset; keep pinned code isolated until package dependency/security/SGP4 validation and engine signed Q32.32 arithmetic blocker are resolved. Reviewed official [NASA Software Catalog GMAT R2026](https://software.nasa.gov/software/GSC-19640-1): open-source mission design/analysis candidate, desktop/Python/Java fit rather than drop-in web engine. Exact distribution license and dependencies not yet verified; no download or ingestion. No new NASA, SpaceX or third-party assets/code included in this commit, no license claims about restricted material. Existing NASA GIBS regional historical imagery pilot (26 tiles) remains separate. Next separate aerospace code pass: address signed arithmetic coordination and review/validate a small civil browser-side orbital transform adapter; only use authorized reusable pinned source with notices and no targeting or operational flight claims.
