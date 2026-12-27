# Werewolf in Anchorage — Nightmare 1 original roadhouse stove
**RESERVE ONLY / DO NOT MERGE, DEPLOY OR PUBLISH** · December 26, 2026 CST

Branch `realism/anchorage-roadhouse-contact-20261226-2347`; inspected main parent `fa3a097aed4558f6ba7878fbab8d0b5781a4521e`. Main route /anchorage maps to /casino-floor/truth-ave.html?city=anc; the real Truth Ave runtime imports NightmareWorld when CITY.werewolf is true. The Anchorage story specifically calls for a wood stove in a gold-rush roadhouse. Previously, the renderer displayed the two inherited London pub cylinders and a London sign instead. This single prop and its sign are the only runtime modifications.

## Reproducible measurements
| Metric | Parent | Candidate |
|---|---:|---:|
| Distinct stove / hearth / supported feet | none | 1 / 1 / 4 |
| Supported legs | 0 | 4, pad-to-foot-to-leg-to-base contact verified |
| Firebox | generic cylinder | 0.64 m diameter at widest × 0.63 m height |
| Ground footprint X × Z | 1.560 × 1.600 m | 1.360 × 1.420 m |
| Tallest point | 1.35 m | 2.05 m including visible flue fragment |
| Prop mesh objects / triangles | 2 / 112 | 20 / 1,404 |
| Matched fixture draw calls / triangles | 10 / 1,342 | 28 / 2,634 |
| Added texture maps / bytes | 0 / 0 | 0 / 0 |
| Sign | inherited London pub | authored Anchorage nightmare title |

All dimensions are **original plausible game-space estimates**, not a historic stove survey or installation guide. Cast iron body, solid door with latch and hinge barrels, collars, hearth, four feet and legs, restrained ember vent and visible pipe fragment. Point-light, other city scenes and rules untouched. The open nightmare vignette is not a complete building, working stove, surveyed site or fire-safe installation.

## Lawful provenance and pipeline
Original procedural asset by Blueback Gaming, no downloaded imagery, mesh, trademark, paid asset, recording, or third-party code. Historical context/reference only:
- [NPS Sourdough Lodge](https://www.nps.gov/subjects/nationalhistoriclandmarks/sourdough-lodge.htm) describes trail roadhouses sheltering travelers during Alaska's gold-rush era.
- [NPS Gakona Roadhouse registration form, description](https://npgallery.nps.gov/GetAsset/90f8d1b9-7567-42cd-9d45-fa5e0ad2bd02#page=2) documents a stove in the main room.
- [NPS Slaven's Roadhouse historic structure report](https://irma.nps.gov/DataStore/FileSource/Get/2305656?filename=YUCH_Slavens+Roadhouse_Final+HSR_with+Appendix.pdf#page=83) documents wood heat and barrel-stove context. Only general historic facts informed this asset; no reference images/models/reconstruction imported.
- References consulted December 26, 2026. Not copying any historic property, manufacturer object or real footprint.

Uses existing Three r170 G.box/G.cyl/G.ball primitives plus one 24-segment LatheGeometry. Four MeshStandardMaterial instances: cast iron roughness .82/metalness .68; trim .63/.76; stone .94/0; ember .91/0 with low warm emissive intensity .75. Four fixed-size instance batches (feet, legs, hinges, vent bars); lazy per-world asset reused across scene entry; no per-frame prop allocations, shader injection, new lighting, physical colliders, normal or displacement maps. One common quality tier under 2,200 prop triangles and zero new texture bytes; no new LOD/compression requirement. Existing AXIOM opt-in asset stack inspected, not falsely claimed adopted. Material is stylized with inherited purple light, not calibrated optical appearance. Added 18 render batches in the fixture; actual full-world GPU budget and contact-shadow quality remain untested.

## Executed evidence
- Exact parent renderer blob `a28fceb3b37d3633857873cd1c67b92ff6f2113c`, candidate `15b71440783834cd4354480f3d841c2e47975f1e`. Exact original rules, geodesic, GNC and tours sourced through connector at pinned parent. Direct Git HTTPS clone had a certificate-chain failure; checked on a sparse source fixture instead.
- Both revisions: ES-module parse checks; existing tour Node test suite 5/5 each. All five city profiles × nine scenes paired. 44/44 non-target scene signatures identical; target initial rules and door-mesh signatures unchanged. CPU assertions: grounded pad, supported 4 feet and legs, body/pipe continuity, nondegenerate lathe triangles, attached door hardware, dimensions, PBR property ranges, bounded footprint and triangle/texture cap, group reuse and cleanup.
- Four actual Chromium 158.0.8127.0, Playwright 1.66.1 software-WebGL2 fixture runs: desktop 960×640 keyboard Enter and emulated mobile 390×844 touch tap, both revisions complete three-door sequence (start, good, fold, good, fold, win), no uncaught errors. Matched camera, lighting and six reviewed JPEG screenshots; detail view is deliberately close to inspect the door and body. Fixture supplies flat floor, atlas label renderer, city selection and button/keyboard approach control; not full-route playable world, continuous production movement or live atlas. Actual main aerospace-core.js blob `c7c66a5b4ece5ee0e15d980e22f766cf67221fe0` also passes syntax: prior duplicate wx is no longer reproduced. This does not establish full build integrity.
- Reproduce from checkout: `node --test test-werewolf-tour.mjs` on both revisions. Then with Three 0.170.0 and Playwright 1.66.1 installed: `CHROMIUM_EXECUTABLE=/path/to/chromium node docs/realism-evidence/2026-12-26-anchorage-roadhouse/check.mjs <parent checkout> <candidate checkout> <output>`. See checks.txt and metrics.json. No real-device/hardware FPS, physical phone, audio, dense/full-world, network, save, full-game build or CI tests claimed. Release gate HOLD.

## Coordination
All 23 workflow sources inspected on pinned parent; production Cloudflare deploy main-only, Azure main/azure-**, voice pushes voices, Don gate the-don-release; other production writers scheduled or main/manual only. Reserve branch matches no production trigger, draft PR may run read-only graphics-live tests. No main push, merge, deployment or live service write. Existing #280, #282, #284 use the same scene dispatch/sign hunk; no code from them included. Do not bundle/rebase automatically: reconcile unique city branches and retest all 45 scenes on a future authorized integration. Anchorage quality and feed branches use exact unchanged renderer blob; they are untouched. THE DON head inspected, 29 narrated clips of 230 authored cues; 201 still remain. No new voice or spaceflight media/code acquired on this milestone. Next independent aerospace SDK validation, then other queued games. See coverage.md for current 59 universe-door inventory and 15 new simulator registry records.
