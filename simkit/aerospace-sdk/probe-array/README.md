# Blueback civilian probe — array surface qualification (reserve only)

This is a fictional, **non-geographic** educational art/visualization fixture. No actual spacecraft engineering, electrical output model, navigation, attitude control, map, game scene, payment, production route, or integration. Exact stacked parent of #554: de95905aad976884da5a41657d2bcf4ab7adb92c. All parent files untouched.

## Before/after

Parent fixture uses two plain blue slabs, no individual cells. Its hull, panel dimensions, frame, radial tiers, fixed camera, ambient and directional lamp are reproduced in the separate comparison. Candidate changes only the plain surface material to a dark backing and places original instanced cell surfaces plus optional illustrative conductors on its sun-facing side. Reference: NASA's [power subsystems section 3.2.2](https://www.nasa.gov/smallsat-institute/sst-soa/power-subsystems/) discusses rigid substrates with individual cells; [Basics of Space Flight, Onboard Systems](https://science.nasa.gov/learn/basics-of-space-flight/chapter11-3/) describes thin front conductors and protective materials. These are conceptual references only. No source text, photographs, trademark, cell manufacturer design or NASA/SpaceX artwork imported. All measurements and optical parameters are original, fictional approximations.

- Same original 4.33 m wingtip span, 1.25 × .72 × .045 m plate each, 1.54 m centers.
- Candidate 8 × 4 cells per wing, 64 total, 139.75 × 153 mm; 6 mm intercell seams, 45 mm outer margins. Front cell footprint 1.368432 m², 76.024% of combined 1.8 m² substrate. Contact base Y=.0225 m, high cells 1.5 mm thick, all tiers front face Y=.024 m. Thin visuals sit 0.08 mm above that face. Conductors are illustrative, not actual circuits.
- Cell roughness .29 / metalness .23, substrate .79/.12, conductor .39/.65; original flat colors, no external texture/normal/ORM, no claim of calibrated optical properties. No new physical collision, mesh compression or texture atlas; zero new texture memory and no LOD streaming. Surface instances share geometry and materials, rather than creating 64 separate draw calls.
- Source-predicted triangle and draw-call budgets (parent observed render counts; candidate additions **measured from actual Three r170 indexed geometry** locally, not real GPU counters):

| Tier | Baseline triangles / calls | Candidate total triangles / calls | Cell visual |
|---|---:|---:|---|
| High | 348 / 14 | 1372 / 16 | 64 boxes, 128 thin conductor planes |
| Medium | 252 / 14 | 508 / 16 | 64 planes, 64 conductor planes |
| Mobile | 204 / 14 | 332 / 15 | 64 planes, no microconductors |

## Checks and limitations

Node 24.24.0: 9/9 tests (7/7 exact inherited orbital-light native groups, 2/2 new groups). New tests cover all 64 placements per tier, all 2,016 unique pairs per tier, each conductor containment, shared geometry and PBR parameters, 3-tier bounds, index triangle counts and disposal. Existing exact MIT excerpt/provenance test passed. Three r170 tarball from local npm cache had SHA-512 matching the parent lock. All new module syntax checks passed. Parent frame/camera/light, fixture paths, production workflows and code untouched.

Local Chromium launcher lacked its browser executable; no local actual browser or screenshot inspection. Separate exact-head hosted PR-only test stages same-camera desktop high/medium and mobile-touch controls, framebuffer hash/triangle/call differences, partial/full eclipse and synthetic WebGL loss/recovery, no-WebGL number fallback; saves paired screenshots. Scoped fixture only, not any playable game route or complete campaign. No hardware FPS or dense-scene/device measurements and no full release verification. Prior #554 full SimKit gate failed on an existing Truth Ave count assertion, so release remains blocked irrespective of this optical fixture.

Aerospace code reuse: parent MIT Astronomy Engine 2.1.19 disc function remains pinned and unmodified, existing Three r170 reused, no new dependency. Evaluated gl-matrix MIT WebGL math as a potential future import but chose not to duplicate Three's existing quaternion interpolation; no new third-party code or art acquired this pass. No license clearance asserted for SpaceX assets. No spending.

26 parent workflow definitions checked; reserve name matches no production push. New workflow is PR-only, exact branch/base guard, contents read, no production calls or secrets. Existing PR #554 is not modified. Do not merge, deploy or activate any map work.

## Hosted evidence and narrow portrait follow-up

Exact original candidate `1ff5115c3dbfbcab4e233faf9889a93ef1b05188`: [hosted run 52649206986](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52649206986) completed success; 9/9 tests and four actual offline software-WebGL desktop/touch/fallback cases. Measured counters matched all predicted budgets (348→1372, 252→508, 204→332; 14→16/16/15 calls). Partial direct light 0.504461; full zero; identical restored/after framebuffer hashes on each tier; zero page errors and zero external requests. [Artifact](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52649206986/artifacts/18198783039) SHA256 ef376ee97beafa2a0393aeaee2c76892a446d2655205b1ea823447cc6f8a6796 retrieved and all six before/after screenshots individually reviewed. Cell structure clearly distinguished from flat plates; the inherited mobile camera clipped the extreme right wing at portrait width. Desktop unchanged. The narrow follow-up reduces zoom only below .98 aspect, keeping identical camera/projection for each paired comparison, and adds actual framebuffer bounds tests requiring 12px clearance on every side before and after. No geometry, material, lamp math, state or release gate changed. Follow-up hosted evidence must be confirmed independently. No photorealism, full gameplay, physical device, frame-rate or release readiness claim.
