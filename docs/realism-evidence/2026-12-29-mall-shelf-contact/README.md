# Howard Mall: original shelf supports and merchandise contact

**Dec 29, 2026 CST — reserve only.** Exact parent e2b1ba45c622f6fef03598554f8a8dddf795ab4d. The existing indoor psychological-fiction mall route is `/mall` → `/casino-floor/howard-mall.html`. This is an original prop seating change, not geography, a new map asset, exterior layout, a new level, terrain or a boundary change. Do not merge or deploy.

## Defect observed in actual baseline source and instantiated meshes
The existing four-floor fictional interior reuses one level of 100 shops. Each shop has two side shelving assemblies; each assembly has three 50-mm-thick boards and 18 displayed products. The desktop close tier had backs and cabinet bases, but both were flagged fine and removed at distance. The LOW tier had no backs. The original board-to-back contact, when present, was approximately 25 mm. Products floated about 5 mm above shelf top. The shop floor is at model y=0.002 m.

Retain one existing 3.68 m wide, 90 mm deep, original shelf back per assembly in the base batch at every quality/distance. Lower its bottom to the existing floor and retain upper edge (2.58 m) and horizontal envelope. Keep the existing cabinet and shelf-edge trim as high/near details. Seat all products at the board surface by lowering their Y position 5 mm. Preserve positions in X/Z, product heights and ordering, shelves, other fixture lists, materials, collisions, signs, stock colors, all store and story state, controls, shared modules, and existing audio.

General visual reference: [Lozier wall gondola shelving](https://www.lozier.com/products/lozier-gondola/gondola-wall-1-4-backs/), a real retail shelf system with uprights and base, used as context for continuous floor-to-shelf support, not as a dimensional blueprint. No third-party model, image, texture, logo, CAD or software acquired. Original Blueback box geometry, existing material (dark 0x403934, roughness .65) and existing stock palette only. This is a visual support approximation, not load-rating, certified fixture, photorealism, or structural engineering.

## Native local evidence (executed)
Exact parent runtime blob `b706756470587c0ddee18a34686273a5ff46adfd`; candidate `f310e6af529270fa3325665eafc2baf6518825e1`. Ten exact input file blobs were locally verified. Existing source builds actual Three r170 instanced matrices, including real material batches and detail LOD thresholds. We extract the unchanged construction and culling code, invoke it with native Three and the existing `boxes` function, inspect every actual instance matrix and recolor every stock slot. See native.json and tests/realism/mall-shelf-native.mjs.

| Measurement (one reused level) | Parent | Candidate |
|---|---:|---:|
| LOW boards lacking a shelf back | 600 | 0 |
| Backing instances retained by base tier (desktop distance, LOW) | 0 | 200 |
| All boards per level | 600 | 600 |
| Stock products resting on board (both quality tiers) | 0/3600 | 3600/3600 |
| Product gap (mm) | 4.99985 to 5.00003 | -0.000121 to +0.000065 (Float32 epsilon) |
| Shelf/back model overlap (mm), where backs exist | 24.9966 | 24.9966 |
| Back bottom (mm) | 160 (desktop, seated in optional cabinet) | 2 (shop floor) |
| Static instance batches (both quality tiers) | 144 | 144 |
| Desktop full static triangle budget (excludes other scene/characters) | 102,000 | 102,000 |
| LOW full static triangle budget | 85,200 | 87,600 |
| Base batch additional triangle ceiling per longitudinal cell | 0 | 192 |

Near desktop keeps the existing complete 8,500 static instances, far desktop retains one necessary back per rack. LOW 7,100 → 7,300 instances, +2.8% full static triangles, no new material, batch, draw-call layer, texture or per-frame loop. Actual visible backing count at initial model camera desktop 16→80, LOW 0→80. The native test verified unchanged static lists other than backing and stock vertical coordinate, all 3,600 color mappings in each variant, all 400 store reachability checks, wall constraint, nine receipts / 369 cents, six thousand one-employee shift simulation steps with 19 visited stations (unchanged rules). No performance gain claimed; user can review the deliberate extra base triangles.

## Actual browser evidence
Local Chromium entrypoint reports missing /usr/lib/chromium/chromium (exit 127); no local browser or hardware ran. Exact branch-scoped, PR-only hosted QA requests actual WebGL desktop and emulated-touch runs from identical original/candidate input files, original image, Three r170, loopback only. Uses existing debug state for identical asset camera and known counter fixture; real keyboard / CDP touch movement, receipt collection, and elevator/state checks. Campaign media disabled through existing store-edition meta in temporary copies only; optional skinned model off; audio muted with UI sound toggle, not listening QA. Screenshots, runtime triangle/call snapshots, and JSON to be captured by CI; pending until actually executed. Whole game, all poses, actual mobile/GPU, audio, accessibility, shared build and live map gates not verified here.

## Coordination and safeguards
Reviewed 25 existing main workflow triggers: branch push matches none; added workflow is scoped to this PR, contents-read, no credentials, external runtime requests or deploy. Existing main graphics-live may run read-only build/QA on pull request. Three prior mall graphics branches inspected (including older full mobile cabinetry and main's optimized desktop branch); separate mezzanine branch preserved. No competing content, no new map data, asset acquisitions, spending, production writes or rollback. Current main medical-lab Worker/Azure and monitor jobs reported success; do not infer full playable map recovery. Map worker active configuration still tracked in #615; not triggered here. Dedicated THE DON branch unchanged, missing original recording count inherited from #624. Portfolio rotation 60 door IDs + distinct extras in coverage.md. No merge and no release.
