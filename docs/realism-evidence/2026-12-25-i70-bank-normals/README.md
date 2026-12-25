# I-70 Across Missouri — streamed snowbank lighting

**Status:** isolated tested candidate, release HOLD. Branch `realism/i70-snowbank-normals-20261225-0947`; audited main `23c2c7c97bc15721feed5a3284ba8c89a336fb1c`. Main advanced to `1e0631fc7f2777e739a72eeb82a6e369435ac2c9` during the run (only two unrelated radio presentation files). This milestone retains the tested baseline. No main merge, deployment or changes to live services.

## Scene and provenance

I-70's existing original procedural ploughed snowbanks, the four shoulder/median profiles in `axiom0-casino/floor/i70-snowfall.js`, at the driver camera. Existing nominal heights 0.20–0.50 m before lump multipliers, row interval 4 m, shoulders 17–21 m from center, median 4–6.75 m from center, actual compressed metric road path. No geometry, coordinates, textures, artistic palette, recipe, collision, weather transitions or snow shader were replaced. Regional context only: [MoDOT winter shoulder clearance](https://www.modot.org/how-shovel-your-driveway-help-keep-it-clear) describes repeated plowing and clearing shoulders; this does not establish exact bank heights or an actual surveyed location. No reference image, third-party model, new material asset or external data was ingested. The geometric reference for shading is the actual indexed triangle mesh evaluated independently by Three r170's `computeVertexNormals()`. Existing Lambert material is retained, not claimed to be a new full PBR asset.

The old code estimated each normal from the ideal cross-section slope alone, even though actual vertices have longitudinal lumps, lateral jitter, curves and bridge taper. The new row cache stores the actual vertices/color and calculates area-weighted vertex normals from both adjacent strips, then normalizes. Two non-rendered neighbor rows ensure a shared row has the same normal at the edge, inside the visible window, after reverse travel and after eviction. Flat bridge/thaw behavior and renderer normal transformation under partial-cover scaling are retained. No app input, mission, save, audio, engine, road coordinates, NPC or financial change.

## Paired measurements

| Measure | Parent | Candidate |
|---|---:|---:|
| Interior vertex probes, 9 route distances, both headings | 42,840 | 42,840 |
| Mean normal angular error (degrees) | 1.447043474 | 0 |
| Maximum normal angular error (degrees) | 23.322570195 | 0 |
| Probes over 0.03 degrees error | 37,706 | 0 |
| Visible bank vertices / triangles | 2,420 / 3,840 | 2,420 / 3,840 |
| Draw calls attributable to bank in diagnostic | 1 | 1 |
| Visible / cached rows | 121 / 121 | 121 / 123 |
| All position, color, index arrays, 18 windows | same SHA-256 | same SHA-256 |
| Synthetic streaming CPU update median / p95 (ms) | 0.126521 / 0.314525 | 0.121824 / 0.329638 |

Combined geometry/color/index SHA-256 `4a30c2ee01ee8be4db3e0ae992ba1dbb97b9d45927ba59bb6fb96fadfe6321eb` on both variants. Zero angle means equality to numerical precision at the tested values, not physical snow accuracy. Bank row arrays add only two rows (upper bound 1,440 bytes for 3 float32 vec3 arrays of 20 vertices per row, excluding JS object overhead). Same 16-bit indexed mesh, attributes, shader/material, texture budget (no new textures), one draw in all existing quality tiers; no new high/medium/low asset tiers are needed for this correction. CPU benchmark: 800 sliding updates per variant in alternating trials on local Node, warmed 20 updates/trial, including allocations and cache reuse; not a GPU or frame-time benchmark. Slight p95 increase on this sample, host variation applies. Actual sky/ground/road kit and dense scene frame pacing not benchmarked.

## Evidence: equal camera, actual game module

The paired rendered diagnostic uses the real bank module, original route projection, original snow shader, identical synthetic daylight lights, bridge mask and driver-like camera, two simple diagnostic planes (not a full game scene). Desktop 1280×720 and touch emulation 390×844; Three revision 170 in Chromium software WebGL2 (SwiftShader). The visual difference is subtle, as only normals change; all three diagnostic draw calls and 3,844 total triangles unchanged. Reviewed all four captures. JPEG captures are illustrative; numeric geometry/normal probes are the primary exact comparison.

| Layout | Parent | Candidate |
|---|---|---|
| Desktop | [before](before-desktop-bank.jpg) | [after](after-desktop-bank.jpg) |
| Touch | [before](before-touch-bank.jpg) | [after](after-touch-bank.jpg) |

[Browser measurements](browser-results.json) / [playable run measurements](playable-results.json).

Four actual local I-70 sessions (parent/candidate × desktop keyboard/emulated touch) selected **OPEN ROAD**, started the car, drove forward by >2 game metres using ArrowUp or a held real touch GAS event, and maintained visible banks with cover 1 on the existing low tier. All four sessions had zero observed page errors, shader errors or missing JS/CSS/model/image assets. Forced test snow `wx=snow`, not actual KC weather. The baseline built folder was from an earlier authorized local build, not a fresh complete main build: 51 transitive page JS references audited against the pinned source; four changed JS source modules served directly (`truth-ave-atlas.js`, `bb-music.js`, `local-city-streets.js`, `prospect-core.js`). Initial game init failed because that older build lacked seven Truth Ave episode files; exact main source files were hash-verified and served at their unmodified URLs locally, after which all four sessions passed. No build pipeline, story, radio or unrelated worker code modified. Network routes restricted to local static server (no production, live weather, account, settlement or music-service traffic). The old-build missing dependency is a test-environment limitation; no claim about current production packaging. No real device testing.

## Reproduce

On a complete isolated repo checkout, use the repo's pinned Three dependency and normal build process. Keep parent source copy outside the repo:

```sh
git show 23c2c7c97bc15721feed5a3284ba8c89a336fb1c:axiom0-casino/floor/i70-snowfall.js > /tmp/i70-snowfall-before.js
node --check axiom0-casino/floor/i70-snowfall.js
node --test tests/engine/i70-bank-normals.test.mjs
node tests/engine/bench-i70-bank-normals.mjs /tmp/i70-snowfall-before.js
DIAG_ONLY=1 CHROMIUM_EXECUTABLE_PATH=/path/to/chromium python deploy/test-i70-bank-normals-browser.py dist-casino /tmp/i70-snowfall-before.js axiom0-casino/floor /tmp/i70-evidence
WEATHER=snow CHROMIUM_EXECUTABLE_PATH=/path/to/chromium python deploy/test-i70-bank-normals-browser.py dist-casino /tmp/i70-snowfall-before.js axiom0-casino/floor /tmp/i70-evidence
```

Parent run: copy the new tests into a disposable parent checkout, run same focused test. New normal test fails baseline as expected (37,706 mismatches); cache expectation also fails; edge consistency passes; 3/3 candidate. [Parent output](before-unit.txt), [candidate output](after-unit.txt), [CPU sample](cpu-update-bench.jsonl). Existing three I-70 season, snow accumulation/shader, first-snow/bridge/thaw groups extracted verbatim from `test-full-casino.mjs` plus its `loadI70` helper; 3/3 parent, 3/3 candidate: [parent](before-existing-snow-regression.txt), [candidate](existing-snow-regression.txt). Extraction avoided unrelated top-level full build and casino service tests in this sparse source workspace. Full npm suite, full fresh build, demo, CI, hardware FPS, full campaign, physical devices, high/medium dense scenes and release gate are **not run**. Re-run those on an integrated branch before considering release.

## Aerospace code and asset review (no integration)

Priority civilian planetary terrain candidate: [NASA-AMMOS 3DTilesRendererJS](https://github.com/NASA-AMMOS/3DTilesRendererJS/tree/11d084ce0038a0a79fc86db747dd36e4086ed5ae), exact upstream commit `11d084ce0038a0a79fc86db747dd36e4086ed5ae`, package `3d-tiles-renderer` v0.5.5. [LICENSE](https://github.com/NASA-AMMOS/3DTilesRendererJS/blob/11d084ce0038a0a79fc86db747dd36e4086ed5ae/LICENSE) blob `ffd058277ffc11146cfb7bd29b0f1b9583bdfa33`: SPDX Apache-2.0, Caltech copyright; permits redistribution and commercial reuse subject to license terms (retain license and attribution/notices; identify changed files; no trademark/endorsement rights; NOTICE if present in distributed work; no top-level NOTICE found at this commit). [Package manifest](https://github.com/NASA-AMMOS/3DTilesRendererJS/blob/11d084ce0038a0a79fc86db747dd36e4086ed5ae/package.json) blob `4728f89be6de04d0ddbdbd1c5d20bac395bd2c99`: Three peer >=0.167.0 includes Blueback r170, but upstream dev Three ^0.185.0 is newer. ESM modular Three adapter, potential LOD streaming, civilian planetary surfaces; dependencies `@mapbox/vector-tile ^2.0.5`, `pbf ^4.0.2`, `pmtiles ^4.5.0` not pinned or audited transitively. Verify exact published archive and checksums, transitive SPDX obligations, security, offline/CSP/worker and Three r170 regression tests, memory/LOD budgets and tile coordinate transforms with GIS before ingestion. Upstream demos and tile providers are separate licensing questions; no tile data access or redistribution. NASA corpus access does not imply SpaceX/ESA/NOAA/USGS model or imagery rights. No approved assets acquired, no new code dependency imported, no cost. Earlier satellite.js and Q32.32 hold stand. This is a candidate evaluation, not an aerospace SDK integration.

## Handoff

[Rotating coverage ledger](coverage.md): 50 door records plus separately routed gallery titles, isolated DON, supporting modes and individual casino games. Next London (avoid current GIS/façade workers), then Estates, Heavell. Reverify actual inventory and new branches. Dedicated THE DON unchanged at `3c733e5f91278e55f8f64594b7575380b902d237`, approved original narration 29/230; 201 cues and geometry remain, continue only on isolated branch. This pass's narrow environment correction neither competes with other I-70 workers nor claims photorealism.
