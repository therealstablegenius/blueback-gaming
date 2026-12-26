# Prison Breakout — grounded original wash stations (isolated CPU candidate)

**HOLD: no merge or deployment.** Baseline: `431c794f44fe5ab4d6d27e8305659617b5eae9fe`, existing route `/prison-werewolf`. Branch `realism/prison-breakout-fixtures-20261226-0647`. Reviewed 63 open PRs, branch searches, previous [graphics branch](https://github.com/therealstablegenius/blueback-gaming/tree/graphics/prison-werewolf-20261222) (ancestor; no independent changes) and PR #225 paths (Courtroom and Prison Block, not Prison Breakout). Both previous candidates are kept intact. This is the user's fictional supernatural game, not a surveyed facility. No changes to security systems, abilities, rules, animation, input, audio, save state, shared renderer, payouts or another game. Only the in-game decorative sink and shelf source block changes.

The old solid wash basin with a dark raised insert looked like a floating block. The original replacement is a recessed metal bowl with a mounted backing, a tap seated on the ledge, small visual drain, and two wall-seated shelf supports per cell. Its visible bowl retains the game's authored 0.68 × 0.78 m footprint and 0.945 m rim height. A public [commercial basin specification](https://www.delabie.com/our-products/stainless-steel-sanitary-ware/washbasins-countertop-basins-wc-hand-washbasins/wt600c-m-anima-wall-hung-washbasin) was consulted only for generic wall-mount/steel proportions (the variant table lists 600 × 480 × 150 mm); the fictional original prop preserves the larger authored envelope, rather than copying that product. No manufacturer media, CAD or branding used. See [asset provenance](asset-provenance.json).

## Measured before / after

From actual Three r170 primitive mesh transforms and ray intersections captured at the production batch path, all 6 rooms × high, default, touch-low profiles (18 mirrored station observations per revision). CPU only; threshold 0.01 mm for geometric comparison.

| Measure | Baseline | Candidate |
|---|---:|---:|
| Bowl interiors, 216 vertical ray probes per revision | 216 raised 30 mm above rim | 216 recessed 190 mm below rim |
| Rim elevation (72 vertical probes per revision) | 945 mm | 945 mm |
| Basin-to-wall gap (18/18) | 224 mm | 11 mm overlap |
| Shelf-to-wall gap (18/18) | 350 mm | 10 mm overlap |
| Shelf supporting contacts (12 per tier) | 0 | 12 |
| Faucet base above actual ledge (18/18) | 35 mm | 0 mm within 0.01 mm |
| Static architecture batches | 24 | 24 |
| Static architecture triangles, high | 5,280 | 6,864 (+1,584) |
| Static architecture triangles, default | 4,896 | 5,904 (+1,008) |
| Static architecture triangles, touch/low | 3,384 | 4,392 (+1,008) |
| Texture additions | 0 | 0 |

These are existing architecture-batch triangles, not total scene render triangles or GPU draw timing. Existing high PBR textures and materials are reused; default/low retain existing vertex-lit fallback. No added texture memory, dependencies, network requests, shared engine imports or collision shape. CPU diagnostic uses average material color, fixed independent shading, actual primitive triangles, identical orthographic camera per pair. No WebGL capture, PBR/shadow verification or gameplay screenshot claimed. The original fictional asset's geometry is not transferable to other games without compatibility evaluation.

- High geometry diagnostic: [before](high-baseline.png) / [after](high-candidate.png)
- Low geometry diagnostic: [before](touch-low-baseline.png) / [after](touch-low-candidate.png)
- [Raw metric data](metrics.json) / [asset provenance](asset-provenance.json)

## Checks executed

- `node --input-type=module --check < axiom0-casino/floor/prison-werewolf.js` — pass.
- `node --test docs/realism-evidence/2026-12-26-prison-fixtures/fixtures.test.mjs` — 5/5: exact unchanged bytes outside fixture block; bowl geometry; mirrored contacts; budget and finite coordinates; six paired source CPU execution profiles (3 each before/after). Actual game module + existing Afro Drac and Three r170 run against a mock DOM and renderer, including keyboard/pointer-handler movement, form transitions, jump, cancel, crouch, reset. This does **not** test real browser events or GPU rendering; no new security/mission behavior tested or altered.
- `cd axiom0-casino && npm test && node src/demo.js` — 51/51 nested tests and sandbox witness refused a deliberately altered export, unchanged settlement implementation; no account, payment or production service accessed.
- Python matched geometry renderer completed all four previews. Inspected both pairs visually.
- [Desktop and touch browser attempts](browser-attempts.json): four paired local source-page launch attempts, **0/4 launched**, before any navigation. System Chromium wrapper pointed to an absent executable; managed Playwright headless-shell download returned 403. No real browser and no physical phone, listening, dense scene/hardware timing, continuous play, full root build, full CI or release gate executed. Future working Chromium needed; do not promote.

To reproduce from the feature branch, repo root, with baseline ancestor fetched:
```sh
D=docs/realism-evidence/2026-12-26-prison-fixtures
EVIDENCE_DIR=/tmp/prison-fixture-evidence node --test "$D/fixtures.test.mjs"
python "$D/geometry-preview.py" /tmp/prison-fixture-evidence
CHROMIUM=/path/to/working/chromium python "$D/browser.py" /tmp/prison-fixture-evidence
```

The paired CPU tests use the existing MIT Three r170 module at `in-the-margin/game/js/three.module.js`; the browser reproduction uses exact local source copies and exposes a controlled camera only in disposable scratch copies. No production instrumentation.

## Aerospace intake — evaluated, not imported

**NASA WebWorldWind** reviewed directly from its official public repository tag [v0.11.0](https://github.com/NASAWorldWind/WebWorldWind/tree/69fa12c44afac9e2ff0e90d75821a32fe5b48219), commit `69fa12c44afac9e2ff0e90d75821a32fe5b48219` (2022-06-01). Default head observed `5ffe2dfc54ab4d744fc9e587af9639c9910db228` (2025-09-20), not adopted. Tagged README/package metadata both specify Apache-2.0; third-party ES6-Promise, Proj4 and JSZip MIT, libtess.js SGI Free Software License B; accompanying notices must be individually reviewed and preserved. Commercial code reuse can be considered subject to exact license and third-party obligations, attribution, modification notices and no implied NASA endorsement; external imagery, maps, terrain and NASA identifiers are not licensed wholesale by the platform code. Pinned source uses AMD modules, independent WebGL context, Grunt build documented with Node 12.18.0, unlike current Blueback Three ES module/Node 24. Not a drop-in renderer; possible offline geodesy or isolated educational globe evaluation. Dependency security review, notice-PDF contents, isolated adapter, source inventory, CSP, commercial data rights and benchmarks remain open. No source import or executable dependency install into Blueback.

| Verified tag metadata | SHA-256 |
|---|---|
| README.md | a490932243697e866fc3df4a690be309b723ca61d4eaf10863f8de3799c6336c |
| package.json | e3dac97c854e880284c66d45897eae4dea3f3706979930fe4e726815795f47de |
| Apache License 2.0.pdf | b2ca63635b6cb2150785e1719f9157f8eb8b993f231fc4648e5101ef702e17b4 |
| WebWorldWind 3rd-party notices and licenses.pdf | aa66b76a81da366c8b00c5c3f760a54527b0d36c3a1e31f3c5b419d8e7434584 |

**NASA SVS lunar model candidate:** [SVS 14959, Moon 3D Models for Web, AR and Animation](https://svs.gsfc.nasa.gov/14959/) released 2026-01-29; official catalog offers LRO-derived GLB models, including `moon_small.glb` (13.2 MB, flat color map rather than detailed terrain). [NASA media guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/) distinguish generally reusable NASA material, third-party credits and brand/endorsement limitations; item credits include contractor contributors. Candidate for civilian lunar education, held pending item byte/hash and geometry/texture metadata, per-file rights and paid-product redistribution review, credit/brand verification, mobile LOD and runtime budget. No model downloaded or incorporated. No SpaceX-specific materials or code acquired, no spending.

[Updated portfolio coverage and next candidates](coverage.md). THE DON isolated head remains `3c733e5f91278e55f8f64594b7575380b902d237`; 29/230 previously reconciled original recordings; 201 remaining. No new approved files found on unchanged narration PR #105. The prior speech timing and isolated playability evidence remain separate; no additional authentication, deployment or military factual claim.
