# THE SUNKEN TOWN — original fixed belfry bell (HOLD)

2026-12-26 CST. Exact source baseline: main `933ebdfae554bdfdb3c16215f8d565af8a7132b2`. Dedicated reserve feature `realism/sunken-belfry-contact-20261226-1747`. The story/card mode and distinct optional 3D mode are both in the registered title. Scope is one visual original asset in the underwater church, not diver training or actual site reconstruction.

## Verified defect and change
The 3D belfry's nominal 1.48-unit diameter, 0.90-unit tall closed cylinder had no clapper or suspension. Its top was 0.40 scene units below the roof slab underside. A fixed original profile with modeled crown, waist, thick rim, interior and crown bore replaces the cylinder. Fixed headstock, crown hanger, central shaft and clapper are visible geometry, not a physics, engineering-certified mounting or functional acoustic simulation. Maintain the bell center (0,-108.35,62.5), belfry masonry, original cipher (0,-110.5,62.5), pickup radius, all inputs, oxygen rules, monster logic, story state, audio and existing assets. Source uses 3.25 ft per scene unit (1 unit ≈ 0.9906 m); displayed values below are scene units.

| Measured CPU geometry | Before | Candidate |
|---|---:|---:|
| Overhead roof gap | 0.400 | 0 (0.020 overlap) |
| Mouth rays hitting a flat lowest cap | 64/64 | 0/64 |
| Rays from below reaching inner crown instead | 0/64 | 64/64 |
| Shell diameter, height | 1.48, 0.90 nominal | 1.48, 0.90 |
| Welded shell edges with incidence !=2 | n/a | 0 in both tiers |
| Welded degenerate shell faces | n/a | 0 both tiers |
| Asset meshes | 1 | 5 |
| Asset triangles, high / compact | 56 / 56 | 1,484 / 720 |
| New textures or lights | 0 | 0 |

Hanger/headstock overlap .015, crown/hanger .035, shaft extends .03 into crown bore region. These are geometric contacts, not structural safety claims. High material: original patina color #56736a with roughness .74, metalness .65; shared iron roughness .66 metalness .55. The existing compact material factory uses cheaper Phong approximation. No new renderer, texture, normal map, PCM, external model, scan, or meshopt pipeline. 32 vs 16 radial shell segments, existing high/compact device selection and renderer cap retained. +4 mesh objects and +1,428/+664 triangles theoretical; actual visible draws, full dense scene GPU memory and timings NOT measured. No full AXIOM adoption claim: engine/axiom README and manifest inspected; its shader/loader pipeline is opt-in and not needed for this original procedural prop.

Reference for design vocabulary only: Central Council of Church Bell Ringers, [Bells / Belfry Upkeep](https://belfryupkeep.cccbr.org.uk/docs/130-bells/) and Oxford Diocesan Guild technical note [Clapper Bush Wear](https://odg.org.uk/wordpress/wp-content/uploads/2020/01/tbc04_clapper_bush_wear-3.pdf). Original fictional proportions; no copied diagrams, textures, source geometry, actual town footprints or historical accuracy implied. Provenance: game-authored procedural geometry, material parameters in source; no imported media or licensing dependency. No new reusable package.

[Matched same-axis cross-section diagnostic](belfry-section.svg) generated from actual lathe profile, original cylinder dimensions and actual new component bounds via `render-section.mjs`. It is an analytical diagram, not a gameplay camera render.

## Checks executed and release gates
- Executed Node v24.24.0, Three.js r170 package verified at 0.170.0: `node --check axiom0-casino/floor/sunken-town-3d.js`; `node --test test-sunken-belfry.mjs` 5/5. Includes actual triangle raycasts, manifold geometry, support contacts, both budgets, and existing cipher/radius assertions. Exact source diff only helper + bell replacement. No shared build, script, game progression, UI, account/payment/ledger changes.
- Four local Playwright launches (parent/candidate × desktop 1366×768/touch 390×844) attempted against static source fixture; all failed BEFORE page load because /usr/bin/chromium points to missing /usr/lib/chromium/chromium. No page interaction, WebGL screenshots, frame times, continuous dive, sound, accessibility, full build, CI, physical devices or playthrough verified. See browser-results.json. Browser recheck remains mandatory.
- Reproduce from full checkout using package-pinned Three: `node --test test-sunken-belfry.mjs`, then `node docs/realism-evidence/2026-12-26-sunken-belfry/render-section.mjs`. Build and serve locally only; confirm story entry, 3D keyboard descent, emulated hold/cancel controls, close bell camera and exit/re-entry with unchanged cipher, dense scene performance and sound before release.
- Inspected 21 workflow source files on exact main. Cloudflare deploy push main only; Azure push main/azure-**; In the Margin main path/schedule; voice pushes voices; DON gate the-don-release. No push match for this feature. No workflows edited or invoked. Main and production remain untouched; external integrations not independently verifiable. Keep reserve.

## Aerospace intake — candidate-only, no spending
- NASA [Web WorldWind](https://worldwind.arc.nasa.gov/web/), [v0.11.0](https://github.com/NASAWorldWind/WebWorldWind/releases/tag/v0.11.0), exact tag commit `69fa12c44afac9e2ff0e90d75821a32fe5b48219` dated 2022-06-01, package claims Apache-2.0 (exact tagged package.json inspected). Browser globe/geospatial rendering, potential coordinate/terrain adapter reference; not flight dynamics. Root README cites MIT ES6-Promise/Proj4/JSZip and SGI Free Software License B libtess.js, with third-party notices PDF. Requires exact notices/license review, source and artifact checksums, security/maintenance assessment (older build stack Node 12/Grunt/RequireJS), offline payload, CSP and cross-engine benchmark. Apache redistribution notices/license and modification notices required if reused; no NASA endorsement or logo rights assumed. No code imported.
- NASA [LOLA instrument](https://science.nasa.gov/mission/lro/lola/) and [SLDEM2015 derived data reference](https://science.nasa.gov/svs/apollo-13-moon-view-using-lro-data/): potential lunar DEM, derived from LRO and SELENE Terrain Camera. Data source and exact product metadata including contributor terms, product resolution/CRS, redistribution and attribution must be verified before acquisition; do not assume NASA page licenses underlying joint-source data. Stage tiled metric terrain adapter only after rights/checksum, horizontal/vertical datum and runtime validation. Zero external assets, code or datasets acquired/cleared this pass; no SpaceX proprietary materials, spend, or deployment.
