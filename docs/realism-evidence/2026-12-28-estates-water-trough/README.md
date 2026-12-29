# Reserve-only: BLUEBACK ESTATES — original grounded stock tank

2026-12-28 CST. Baseline main `f641e6aa9d100afd4eabcdcdcbb4061e3e95d3e9`; dedicated Don checkpoint `31e042f57a09a113cd9ebe2149b812ed5a609d2e`. Branch `realism/estates-water-trough-20261228`. No release authority.

## Verified defect and scope
The source built a solid 4 × 0.8 × 1.2 m brown block with a 0.05 m blue box centered at y=.78 (top=.805), not a water-holding basin. The new original closed-shell fixture has a tapered ground-contact base, curved corners, two pressed ribs, rolled rim, recessed basin floor, contained water surface, and physically based shading. The bounds and interaction anchor (62,33), radius 5 m, asset local anchor (62,30) and farm rules remain exactly as before. All four estate instances use the same builder; only the KC local estate's care objective was exercised. No shared pipeline, map, production service, transaction, horse rig, audio or mission changes. The existing windcone branch's entry change is in the animation loop; #149 courtyard entry hunks affect import/lighting/init separately, not this farm construction hunk. No bundling.

## Provenance / asset specification
Original mathematical geometry and material colors authored here for the fictional estates. Reference only: Penn State Extension, [Tips for Keeping Water Troughs Clean](https://extension.psu.edu/tips-for-keeping-water-troughs-clean), updated Apr 30, 2026, inspected Dec 28, 2026 (general shape/use of metal water trough on stable surface; no photograph, text, model or branded design copied or redistributed). Metric envelope comes from existing authored asset rather than a measured actual installation. No outside geometry, data, images, sounds or textures imported. No actual livestock-care instruction or engineering certification. The water is a static opaque proxy; no simulation of fluid flow, reflections, algae, drinking movement or collision behavior.

| Property | Before | Candidate |
|---|---:|---:|
| Exterior nominal shell dimensions (L×W×H) | 4×1.2×.8 m | unchanged |
| Ground clearance | 0 m | 0 m |
| Center ray: basin surface with water hidden | .8 m solid top | .09 m sealed floor |
| Water top elevation | .805 m | .70 m |
| Freeboard | -.005 m | +.10 m |
| Mesh batches per asset | 2 | 2 |
| Asset triangles, desktop | 24 | 840 |
| Asset triangles, touch/low | 24 | 420 |
| Inspection fixture draws (including ground), desktop and touch | 3 | 3 |
| Inspection fixture triangles (including ground), desktop / touch | 26 / 26 | 842 / 422 |
| External texture resolution / payload | none | none |

Materials: neutral rolled-metal proxy color #9da8a7, roughness .46, metalness .48, authored vertex shade; water #426f79 roughness .19 metalness 0. Two opaque MeshStandardMaterial draws, no normal maps or texture allocation, r170 geometry. High/default: 5 segments per quarter round; coarse/touch or explicit low: 2. No new GLB, streaming, or compression needed for these small procedural buffers. Not a shared asset library import. No real GPU/frame timing or collision claim.

## Executed tests
- `node --check` both edited files; `git diff --check` for both exact-baseline comparisons.
- `ESTATES_FLOOR=candidate/floor node --test test-estate-water-trough.mjs` — 8/8; high and mobile sealed manifold, no degenerate triangles, finite data, precise boundaries, ray contact, water seam, materials, budget; existing field/tractor builders and farm state idempotence.
- Paired local actual Estates HTML+game modules from pinned main vs candidate, r170 and generated gltf/i70 loaders built with pinned esbuild .25.12 from offline npm cache. 4/4 software Chromium 158 cases (desktop keyboard E, touch TAP). Both claim first local free deed, then use existing `Estates.enterEstate`/simulation hook to position on registered farm interaction at repeatable location. Each checks horses done, content 85, repeated input idempotent, 250 local play credits unchanged. Zero page errors, no production API. Missing optional art, skinned assets, terrain/map tiles and service endpoints recorded in JSON; network blocked, explicit flat/noimagery fallback. No full game, multiplayer, real terrain, other three estates, actual phone/GPU or full build/CI verified.
- Same actual instantiated trough geometry cloned from actual game world to a neutral metric ground fixture rendered with the game's own renderer, matched camera/lighting per tier. This is asset close-up, not a full world screenshot: an initial full scene desktop capture was obscured by the offline fallback ground and low scene lighting in both variants. The fixture accurately shows the change without claiming terrain/render integration repaired.
- [Desktop before](before-desktop.jpg) · [Desktop after](after-desktop.jpg) · [Touch before](before-touch.jpg) · [Touch after](after-touch.jpg). [Node evidence](node-results.txt), [browser results](browser-results.json), [rotating coverage](coverage.md).

Reproduction: run game build separately from pinned main and candidate, serving both directories under a local-only HTTP root with Python `http.server 8765 --bind 127.0.0.1`. Run `node --test deploy/test-estate-water-trough.mjs` against `dist-casino/casino-floor` (or set ESTATES_FLOOR to a source snapshot with generated r170). Use Python Playwright: `python deploy/test-estate-water-trough-browser.py before/dist-casino/casino-floor after/dist-casino/casino-floor screenshots`; set CHROMIUM_PATH if required. Exact script run used the reconstructed 77 pinned source modules + generated pinned loaders, no full build. Test files belong only to this scope.

## Release and next
All 24 main workflows inspected: Cloudflare production push checks main only, Azure push branches main/azure-**, In the Margin main only, reserve voices main, dedicated voice/release named branches; scheduled and workflow_run monitors are not triggered by this branch, graphics-live PR only validation. No workflow modified. No main change, deploy, release, production API, or spending. HOLD pending full build, physical device, terrain and integration checks. Next portfolio scope after PR coordination: Courtroom/Prison Block if independent, otherwise another game-specific environment or civilian aerospace exhibit; Don approved narration first before further character work. No new aerospace acquisition or integration.
