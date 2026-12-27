# Werewolf in Tokyo — Nightmare 1 original izakaya asset
**RESERVE ONLY / DO NOT MERGE, DEPLOY OR PUBLISH** · December 26, 2026 CST

Game-specific branch `realism/tokyo-izakaya-contact-20261226-2247`; exact main parent `1311fb41a9ef6afb390237bdf2ec875063a9bba3`. The current route maps /tokyo to /casino-floor/truth-ave.html?city=tyo, and the real runtime conditionally imports NightmareWorld for werewolf profiles. The Tokyo scene's own story describes six seats and a red lantern; the inherited London prop is two cylinders and its sign names a London pub. This change is **only** the fictional Tokyo Nightmare 1 scenery, not a recreation of an actual Tokyo venue or a change to the game rules.

## Measured before / after
| Metric | Exact parent | Candidate |
|---|---:|---:|
| Grounded stool seats | 0 | 6 |
| Supporting stool legs | 0 | 24, all feet on y=0 and tops contact seat |
| Original counter | generic cylinder | 1.50 × 0.54 m worktop, height 0.96 m, four grounded legs |
| Red paper lantern | none | 0.24 m diameter × 0.47 m body, 12 pleats; physically joined hanger, arm and post |
| Geometry X/Z bounds | 1.560 × 1.600 m | 1.500 × 1.470 m |
| Max height | 1.35 m | 2.09 m |
| Prop mesh objects / triangles | 2 / 112 | 16 / 1,832 (instanced six seats, 24 legs and 12 stretchers) |
| Added texture maps / bytes | 0 / 0 | 0 / 0 |
| Matched fixture draw calls / triangles (each viewport) | 10 / 1,342 | 24 / 3,062 |
| In-world sign | London pub | Tokyo nightmare title |

## Provenance and compatibility
Original procedural Three r170 geometry, no external photo/model, trademark, music, texture or new dependency. The existing game's fictional design is retained. References for general form and approximate scale only:
- Tokyo Metropolitan Government, [Japanese Signage](https://www.tokyoupdates.metro.tokyo.lg.jp/en/post-229/) (May 28 2021), describes aka-chōchin as a red paper/bamboo lantern identifying izakaya.
- JETRO, [The Thriving Pub Culture of Japan’s Yokocho Side Streets](https://japan-food.jetro.go.jp/en/restaurant/injapan/111.html), describes small alley eateries with red lanterns.
- [Japanese Lantern Selling Company size list](https://japaneselantern.jp/chouchin-pricelist/), a small long lantern example lists 24–25 cm width and 47–50 cm nominal body range; size conventions differ by product. Used only factual approximate dimensions, not the manufacturer's geometry or imagery.
References consulted December 26, 2026; table/stool sizes and shape are original plausible design estimates, not a surveyed building.

MeshStandardMaterial values: timber roughness .83, top .68, seat .78, steel roughness .56/metalness .65, paper .92 (low red emissive .42), trim .79. Existing purple nightmare point light unchanged; emissive surface does not cast new light. No new collision bodies, mission, dialogue, audio, GIS, save/economy, or other city changes. Ground plane contact is verified against fixture coordinates, not a surveyed terrain surface. Existing G.box/G.cyl shared, six simple material instances, one lathe, three batched instance meshes and lazy cached group retained across stage entry. No new texture bytes, one geometry tier (<2,200 prop triangles) for high/medium/mobile; no compression/LOD/governor changes. Existing AXIOM optional pipeline inspected; full adoption is neither needed nor claimed. No claim of frame pacing, real material measurements or photorealism.

## Test evidence
- Parent source blob `a28fceb3b37d3633857873cd1c67b92ff6f2113c`; candidate `093ae6827f4e07c1dbc47de49712f014cd110f59`. Sparse source obtained through repository connector at exact main commit; relevant rule/tour source unchanged.
- Both versions pass ES-module parse and Node tour suite (5/5 each). Paired fixture checks all 45 city/nightmare combinations: 44/44 exact scene signatures unchanged; target initial rules and door meshes unchanged. All four counter legs and 24 stool legs contact supporting surfaces; lantern attachment, dimension, material, footprint, repeat-entry reuse/cleanup and triangle/texture caps and nondegenerate paper mesh tested.
- Four actual headless Chromium 158.0.8127.0 / Playwright 1.66.1 software-WebGL2 sessions: desktop 960×640 keyboard Enter and emulated touch 390×844 button tap on both revisions, actual NightmareWorld and rule/geodesic/tour sources, no external requests, 3 door approaches and win/cleanup with no uncaught errors. Identical camera and fixture lights across pairs; six reviewed JPEG screenshots. Fixture substitutes atlas sign label, city selection, flat floor and selected-door approach controls (not continuous production movement). Detail shows simple stylized color and modest ribbing; shadows/occlusion, interior walls, actual player-camera clearances and lighting quality are still realism gaps. No real hardware/physical phones, dense city, actual speaker/audio, network play, full session, frame timing or CI claimed.
- Reproduce: `node --test test-werewolf-tour.mjs` on both exact trees. With local pinned Three 0.170.0 and Playwright: `CHROMIUM_EXECUTABLE=/path/to/working/chromium node docs/realism-evidence/2026-12-26-tokyo-izakaya/check.mjs <parent checkout> <candidate checkout> <output>`. The system launcher failed due missing binary; existing local Chromium binary worked. See checks.txt and metrics.json.
- Actual current parent and candidate aerospace-core.js blob `b21defbc38c2d418b50ce8219f6956832d61e2c9` independently fail ES-module syntax at line 571: duplicate `wx` declaration. This is a known other-worker blocker (#260/#278), not caused by this scoped prop. Full assembled game/build/release gates remain HOLD; do not bypass, and do not deploy.

## Aerospace asset/SDK follow-through (scoped compatibility reading, not new acquisition)
Current main has `orbit-core.js` (blob da67ed447d8231bce837b711624624877f17af25), `orbit-bay.js` (f2620b9711dc92a70e2f2561eb13397a85dae2b4), `aerospace-rig.js` (fd14b4e1c22d7394d30062d8cb4f427ae7acc52e) and Three/AXIOM build integration. OrbitBay's authored earth/lunar-labelled accelerations (-22/-3.8) are fictional gameplay constants, not calibrated Earth/Moon values. Keep these rules; a separate educational simulation should validate physically correct units. AerospaceAssetRig assumes largest mesh extent is vehicle length and bounding-box midpoint is mass centre. A future import adapter should require an explicit measured reference axis, declared model unit/scale, authored origin and optional independently validated centre of mass; benchmark with independent dimension and position assertions before any real vehicle label. Existing third-party candidate/license inventory retained in previous ledger (NASA 42 NOSA-1.3, Astronomy Engine MIT, satellite.js MIT, GMAT Apache-2.0, etc.). No fresh external code, model, imagery or live telemetry acquired/imported on this game-specific pass; no spending. Next separate civilian SDK milestone should pick a pinned permissive candidate, audit actual package/artifact/notice/dependencies, validate scientific numerical reference cases and browser/CSP adapter in isolation. No imported product endorsement or genuine spacecraft guidance claim.

## Release freeze and coverage
All 23 main workflow sources checked at the exact parent. Cloudflare deployment is main-only; Azure push is main/azure-** (deploy condition main), voice worker pushes voices, Don release gate the-don-release; remaining deploy/writer schedules or main/dispatch only. This reserve branch matches no deployment push filter. A draft PR may trigger graphics-live testing, which is explicitly test-only and may report the known baseline blocker. No merges, deploys or production writes.

Shared renderer selection/sign lines overlap earlier Dubai #280 and Cape Town #282 proposals; no changes to their branches and no inclusion of their code. Reconcile city-specific dispatch in a future explicitly authorized integration and rerun all 45 scenes. Current 59 gallery door records reconciled with prior ledger. Dedicated Don head and exact 29-file/29-clip catalogue inspected, 201/230 cues still outstanding; no new narration or playback check this pass. Next rotation: Anchorage, then separate civilian aerospace SDK/asset validation and continue older queued stories/table presentation.
