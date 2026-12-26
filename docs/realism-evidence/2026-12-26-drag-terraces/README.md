# Drag Howard Against the World — grounded race-strip spectator terraces

**CPU-verified isolated candidate, release HOLD — December 26, 2026 CST.**
Branch: `realism/drag-terrace-contact-20261226-0947`. Inspected and tested source from main `a631fe00aec7257c12c782eb3bc6ab8b3492cc2e`, drag.js blob `9b4df8fae5ec9f8c38cc90c4310e347880a0df95`, Three r170 blob `6bc781491ae24ffd29ee22c8f019cdb67c2c61b7`. Final parent `e7550133854f7313f1b90697618b5de24797a34f` adds unrelated generic voice files/catalog and voice state only (no Drag, build or engine change in comparison). Rechecked existing graphics branch [463318d](https://github.com/therealstablegenius/blueback-gaming/commit/463318d599b8e595bd7caea59ead333f6e5bcbc2): its independent asphalt, lighting, facade and crowd batching work left the eight terrace boxes floating. Neither overwrite nor merge that branch; the modest terrace patch can be reconciled with it later. Open #151 train and #174 diesel held; no overlapping scope. Gallery, router, build and prior 59-door ledger rechecked, AXIOM README/config and staged photoreal manifest inspected. The original game uses Three r170 and walk-kit instance batching; no unverified shared-engine adoption.

## Verified defect and smallest repair

Both rows of fictional stands were four thin rectangular platforms, with **all eight** unconnected to grade. Risers hovered 0.28, 0.83, 1.38 and 1.93 m (both sides). Replaced only those visual boxes with solid grounded concrete treads, using the existing box instance helper. The ground plane is y=-0.03m; the base is y=-0.05m, giving 20mm nominal embed to avoid a visual sliver. Top elevations 0.75/1.30/1.85/2.40m and existing 1.10m tread depth, 150m length, footprint, lane widths, crowd anchor coordinates, lights, finish sign, and race behavior are identical. Two subdued original gray/tan colors use one dielectric MeshStandardMaterial, roughness 0.92 and metalness 0; shadow receiving enabled on the terrace batch only. No textures, shaders, external assets, random calls or dependencies added. Same geometry in desktop and low/touch tiers; instancing keeps the change bounded. Draw submissions are estimates from instance batches, not GPU measurements.

This is a fictional visual terrace, not a reconstruction of a venue or a certified spectator structure. General reference: [Seattle Memorial Stadium landmark nomination, drawing A-13, page 122](https://www.seattle.gov/documents/departments/neighborhoods/historicpreservation/landmarks/landmarkspreservationboard/meetingdocuments/2023/lpb081623memorialstdmnom.pdf#page=122) illustrates treads, risers, supported foundations. No drawing, dimensions or images copied; proportions preserve game's own existing footprint. No accessibility/structural code compliance or full realism claim. Railings, stairs/aisles, expansion joints, localized weathering, crowd foot meshes, actual dynamic shadows, vehicle contact and floating finish-banner mounting remain queued; stands are scenery, no walkable collider added.

| Actual source mesh measurement | Before | After |
|---|---:|---:|
| Floating terrace boxes (>0.02mm) | 8/8 | 0/8 |
| Maximum grade gap | 1.930m | 0m |
| Nominal minimum foundation embed | none | 0.020m |
| Crowd anchors on unchanged treads (desktop / touch) | 150 / 40 | 150 / 40 |
| Terrace triangles | 96 | 96 |
| Entire extracted strip-block triangles (ground/road/markings/posts/glow/terraces) | 3,724 | 3,724 |
| Strip instanced batches | 3 | 4 |
| Strip mesh objects | 5 | 6 |
| New textures / lights / external dependencies | 0 | 0 |

Matched camera **geometry diagnostics**, not playable screenshots: [before](before.png), [after](after.png); end elevation and identical first-12m cut illustrate measured actual bounds. [Metrics](metrics.json), [test log](tests.log), [source handler log](handlers.log), [browser gate](browser-attempts.json), [provenance](asset-provenance.json), [portfolio ledger](coverage.md).

## Executed checks and limits

- Node v24 syntax of both drag.js source files; 4/4 paired actual Three CPU geometry test groups: source outside strip identical and non-terrace instance transforms equal, ground contact and closed box topology, both crowd anchor populations (actual placement calls), material and batch budget. Exact same 3,724 strip triangles; no hardware timing claim.
- 3/3 paired source-handler regressions, exact game module with actual Three and actual drag core, stubbed DOM/graphics/audio/visual model constructors/network. Desktop keyboard ladder, compact touch pointer ladder and two-player keyboard all start, shift, boost, finish and return to menu; results, trap, distance, gear, timestamps and saves match the parent exactly. Simulated time not frame time. No device/audio/network claim.
- 6/6 existing `test-drag-live.mjs` per revision (12 passes total), deterministic replay, matching, red-light/result, anti-cheat, timeout and invitations with mock sockets. No live account access.
- Four desktop/touch Chromium launch attempts (parent/candidate): 0/4 launched; /usr/bin/chromium is a wrapper pointing at absent /usr/lib/chromium/chromium. No browser navigation, playable WebGL or actual screenshot. Full build/root/nested casino suite, actual speaker output, physical touchscreen/GPU, shadow checking, continuous/dense-scene tests and CI not run. No release readiness or photorealism claim. Hold merge/deploy.

Run from repo root (with baseline commit in local history, built Three module from pinned dependency):

    D=docs/realism-evidence/2026-12-26-drag-terraces
    EVIDENCE_DIR=/tmp/drag-audit THREE_MODULE="$PWD/dist-casino/casino-floor/three.module.js" node --test "$D/terraces.test.mjs"
    THREE_MODULE="$PWD/dist-casino/casino-floor/three.module.js" node --test "$D/handlers.test.mjs"
    python "$D/preview.py" /tmp/drag-audit
    node --test test-drag-live.mjs

For a source-subset checkout, pass BASE_DIR and CANDIDATE_DIR with exact source paths. Browser script records only startup availability; actual paired source-page play test remains pending. Next: in a working browser, serve exact parent/candidate builds, navigate /drag, enter ladder via UI and perform keyboard/touch GO, SHIFT, thruster, results and saved progress, capture same-camera crowd approaches in the 150/40 populations and measure frame pacing/lighting before any release.

## Aerospace intake — no third-party runtime assets imported

1. **USGS/NASA Moon LRO LOLA DEM 118m**, published 2014-03-11, [specific dataset](https://astrogeology.usgs.gov/search/map/moon_lro_lola_dem_118m). LOLA Science Team / GSFC / USGS Astrogeology. 256 px/degree, equatorial ~118m pixels, elevations relative to 1737.4km reference sphere; signed integer GeoTIFF decoded as DN × 0.5m, offset 0. Interpolation occurs between tracks; unsuitable for exact close-up landing terrain. [USGS general data rights](https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits): USGS-authored/produced data generally U.S. public domain, third-party exceptions and credit required. Verify specific product label and accompanying metadata/license, download checksum, tile geodesy/projection, interpolation/nodata, origin, credit and redistribution before importing; 118m wide-scale terrain not centimeter-grade. Candidate only, no data fetched/imported. Coordinate GIS worker; no new live feed.
2. **NASA VTAD Spirit/Opportunity Mars Exploration Rovers** [specific model](https://science.nasa.gov/resource/mars-exploration-rovers-3d-model/) dated 2019-04-22, glTF 11.36 MB and USDZ 3.01 MB listed (2023-09-09). [NASA media-use limits](https://www.nasa.gov/nasa-brand-center/images-and-media/) restrict third-party assets, identifiers and endorsement. Verify exact model license, permitted commercial redistribution, embedded maps/marks, scale/bounds/triangle count/LOD first. Candidate only, no model acquired or clearance claimed. No SpaceX proprietary assets acquired.
3. **NASA-AMMOS TimeCraftJS** 2.0.0, pinned [59d9477baa0ecd55d94426da82d7e556523275b7](https://github.com/NASA-AMMOS/timecraftjs/commit/59d9477baa0ecd55d94426da82d7e556523275b7). [Package metadata](https://github.com/NASA-AMMOS/timecraftjs/blob/59d9477baa0ecd55d94426da82d7e556523275b7/package.json) says Apache-2.0, but [actual pinned LICENSE](https://github.com/NASA-AMMOS/timecraftjs/blob/59d9477baa0ecd55d94426da82d7e556523275b7/LICENSE) explicitly requires commercial-use negotiations with Caltech and mentions possible export controls. **HOLD; not a cleared Apache dependency**, record SPDX as NOASSERTION pending written clarification. License blob 4602bd2f55c178b9325e1b8658b54a322ef88bf6; package blob 6ffaae8d4ea3ba5123967a6cf49e09e7d6f2ed1e; README blob 7d1e1e6c47536beae9b332703323565befa17b0c. Emscripten CSPICE wrappers (time conversion/light-time calculations), included kernels need separate review; README gives ~20MB lite/~100MB full ASM runtime memory; npm package dev tooling Rollup/Jest etc. No security/CSP/performance or compatible SDK adapter test executed. Do not ingest, redistribute or use commercially before rights clarification. Current original Blueback aerospace core untouched. No expenditure.

THE DON isolated head still 3c733e5f91278e55f8f64594b7575380b902d237, previous evidence 29/230 original cues installed; 201 outstanding, generic new voice assets are not verified matching Don catalog. Next rotation: Show-Me Bullet, independent of draft #151 headlight/cab; then Start Yo Diesel (avoid #174), River Run, Ozark Deep and remaining games. No main merge, deploy or production update.
