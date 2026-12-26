# The Underground / Burning Spear — stool contact and foot support (2026-12-26 CST)
**Isolated candidate, not deployed or release-ready.** Baseline main `8de2c0765051af70ac489d39475e3ecdd1dc42a7`, file blob `7bc5dfd38b3d62850a3e4f3abaaf2b1f6af56b1d`; candidate module blob `58a6b1d451e29ce09c755f5895f90183414d8bae`. Current main had advanced to `baa2ad196314f2998574ccf41a4c48af670fd045`; comparison contains civic/atlas changes only, not the tested scene or its dependencies. Candidate branch starts from that descendant. The branch for THE DON remains `3c733e5f91278e55f8f64594b7575380b902d237` (29/230 original narration cues; 201 remain). No additional approved narration identified. No competing Don change.

## Verified change
The fictional front-bar pedestal stools each had a floor gap (7 mm), a collar-to-cushion gap (10 mm), and no foot support at a 840 mm seat top. All six now rest on grade, have a 5 mm collar overlap beneath the cushion and have four 28 mm square radial supports connecting an original brass ring to the post. Ring outer radius 223 mm (inside the existing 240 mm base and 280 mm seat), tube diameter 36 mm, footrest top 308 mm. Base and stem overlap 25 mm. The seat, existing bar geometry and lights, hit volumes, route and NPC/game state remain unchanged. No new seating interactions, collider, music, speech, gameplay mechanics, textures or shared engine dependency. Procedural authored model, approximate proportions; no real venue/structural or ergonomic certification. Main supports Three 0.170.0 and existing batching; no transfer of assets from the separate Blueback 3D engine. Its asset-pipeline README/manifest and gaming AXIOM pipeline plan were reviewed.

Dimensional sanity reference (not imported or copied): [Taken Barstools published pedestal dimensions](https://takenbarstools.com/products/seattle-classic-barstools-with-pedestal) gives an example 762 mm seat and 305 mm footrest; the original game's taller seat is preserved. The circular ring is original simple geometry, not a reconstruction of that product, no manufacturer imagery/CAD, marks, or proprietary assets incorporated.

| Metric, exact Three CPU scene | Before | After |
|---|---:|---:|
| Floor gap per stool | 7 mm | 0 mm |
| Cushion collar gap | 10 mm | -5 mm (overlap) |
| Feet supports | 0 | 6 rings, 24 spokes |
| Seat height / radius | 840 / 280 mm | unchanged |
| Static instances (all tiers) | 414 | 444 |
| Static instanced triangles, high | 12,168 | 14,760 |
| Static instanced triangles, default/low | 8,968 | 10,792 |
| Scene child batches | baseline | +1 |
| Added textures | 0 | 0 |

High ring: 24 major × 8 radial segments, 384 tris/ring and 225 vertices shared. Default/low: 16 × 8, 256 tris/ring and 153 vertices shared. Each of four spokes uses the existing box batch (12 tris). Ring batch uses existing brass high-tier roughness 0.34, metalness 0.55; existing lower-tier baked diffuse vertex colors retain original visual direction. No new texture, compressed asset, or quality policy. No frame time or hardware FPS claim.

## Actual evidence and tests
- Exact baseline source plus the local resolved Three 0.170.0 cached package, Node 24; `stools.test.mjs`: baseline 0/3 vs candidate 3/3. Actual geometry bounds and analytic radial overlap, unchanged other batch transforms, fixtures, door targets; no structural engineering simulation. 
- `node --test test-underground.mjs`: 21/21 both parent and candidate; module syntax pass via `node --input-type=module --check < axiom0-casino/floor/underground.js`.
- Six successful local source-page software WebGL2 Chromium 158 / SwiftShader sessions (3 matched pairs). Actual keyboard and emulated touch start/end movement; continued world clock; stop after release; all nine door destinations in Doors panel; Council sound-off control visible; no JS errors. Browser captures use exact same fixed cameras within pairs, ten patrons, reduced-motion mode; touch close view avoids patrons occluding the item. Test-only HTTP probe appends observation/capture code; not in production source. Captures are JPEGs of rendered WebGL canvas, not mockups. 
- Browser matched camera stats: high 43→44 calls / 24,606→27,198 tris; default 43→44 / 18,966→20,790; touch low 28→29 / 13,144→14,968. No FPS measurements. See browser-results.json and six images; display not sampled from live.
- Nested `npm test` attempted on both exact-source partial snapshots, 47/51 each; four tests could not read assets not present in partial checkout (opening video, photo-art, I-70, riverboat). Pure nested core tests 23/23. `node src/demo.js` exit 0 and witness rejects tampered sandbox export. No payout or other casino code was touched, and no real credit transactions occurred. Root full build/test/CI, graphic gate, dense benchmark, hardware/mobile speaker/audio and all downstream doors not run. Full release gate stays HOLD.
- Draft graphics [#169](https://github.com/therealstablegenius/blueback-gaming/pull/169) owns pendants in same file; diff reviewed and current changes are disjoint, no changes to its lighting or cave work. Merge/retest both if eventually approved. Recent [#225](https://github.com/therealstablegenius/blueback-gaming/pull/225) and merged court #227 remain separate.

## Reproduce
At candidate head with npm Three 0.170.0 (or set THREE_MODULE to the verified local module), extract the exact parent source using git show, set UG_BASELINE_FILE to that file, run `node --test docs/realism-evidence/2026-12-26-underground-stools/stools.test.mjs` and `node --test test-underground.mjs`. Python test runner expects local Chromium/SwiftShader, Python Playwright, Pillow; set CHROMIUM and THREE_MODULE. It runs a local HTTP-only server, no remote APIs. Run `python docs/realism-evidence/2026-12-26-underground-stools/browser_pair.py`.

## Aerospace acquisition review (separate, no import)
[Astro Engine v2.1.19](https://github.com/cosinekitty/astronomy/releases/tag/v2.1.19), published 2023-12-14; annotated tag object 03084ee684bdcc490273fe85f9df4f1c8fb66199 points to commit 61dc07020aaa6885d2c7f688a4d82beaf6edb9ef. [Pinned MIT license](https://github.com/cosinekitty/astronomy/blob/61dc07020aaa6885d2c7f688a4d82beaf6edb9ef/LICENSE) (copyright 2019–2023 Don Cross) and [pinned package metadata](https://github.com/cosinekitty/astronomy/blob/61dc07020aaa6885d2c7f688a4d82beaf6edb9ef/source/js/package.json) verified. No dependencies listed; ESM, CommonJS and browser distribution advertised. Candidate for educational planetary ephemerides and daylight sky; not a vehicle/orbit propagator or NASA product. Preserve MIT notice on redistribution. Latest-release metadata still shows v2.1.19; release age, upstream maintenance, source dependencies, vulnerabilities, bundle checksum/size, numerical reference comparison, solar/lunar accuracy, perf and cross-game compatibility not verified. Held for a dedicated SDK candidate, alongside prior satellite.js and GMAT reviews. No code/assets imported, no spending, no protected music.

Next: Courtroom independent benign architectural contact problem only after overlapping worker review; otherwise Dungeon Chamber benign environment, then Prison Block. EKG Lab added to source-confirmed coverage inventory; not clinically validated. No merge to main, no production service or account touched.
