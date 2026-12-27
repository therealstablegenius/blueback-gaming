# Blueback Aerospace SDK reserve: civilian mean-sidereal reference-frame slice

**HOLD — Howard's December 26 freeze.** Exact baseline main f7c52fef278751d007eed6de5abd5264c886ea96. This is a standalone educational SDK intake, not a release, game route change, actual orbit propagation, real-object locator, certified navigation component, or physical hardware benchmark. No live feed, no spending, no user records, no production changes. No game source files or workflows are changed. Only new files in `simkit/aerospace-sdk/` and this evidence directory.

## Verified capability and before/after
Existing `aerospace-core.js` has WGS-84 local geodesy, ENU-to-Three axes; `orbit-core.js` and `orbit-bay.js` implement fictional game rules; `aerospace-rig.js` uses extent/box-centre scaling (not validated physical CoM). The current AXIOM seven-asset tier configuration and renderer docs are opt-in; no global replacement. The gap for a **separate educational orbital exhibit** is a defined inertial→rotating-Earth coordinate contract. Do not treat fictional gravity or box midpoint as real spacecraft physics. Existing game behavior deliberately preserved.

| Measure | Unrotated fixture | New adapter |
|---|---:|---:|
| 6-hour synthetic inertial marker (400 km radius above equator), Earth-fixed longitude | 0° | −90.24641184° |
| Synthetic flat/no-rotation-model error relative to new approximation | 9,606,323.77 m | 0 by construction, **not** external geodetic truth |
| 768 position inverse round trips | not provided | max 1.99e−9 m |
| 81 actual pinned Blueback local geodesy equivalences | not provided | 0 m discrepancy |
| Stationary inertial point: ECF rotating velocity | no velocity correction | analytic magnitude and finite differences <0.004 m/s tolerance |
| Visual geometry | fixed north-pole diagram | same diagram and proportional 400 km marker radius; only coordinate direction changes |

The "before" fixture intentionally does not rotate; it is a synthetic comparison, **not** a measured defect in a shipping game. The model uses an old-style mean sidereal rotation (TEME-like/PEF-style approximation), explicit UTC milliseconds + optional DUT1 seconds, SI units, bounded educational epoch/range checks, proper `−ω×r` velocity correction, explicit right-handed Y-up globe convention, and existing local East/Up/South convention. No ITRF/GCRF precision, EOP/UT1 service, nutation/precession, polar motion, high-fidelity ephemerides or time-scale conversions. UTC=UT1 by default is approximate; no operational use. Coordinate conversions do not prove force correctness. Existing GeodesyFrame computeLocalOmega deserves separate axis audit, not fixed here.

## Acquisition and provenance
Actual acquisition: minimal **satellite.js 5.0.0** MIT source excerpt (Greenwich mean sidereal angle + two reciprocal rotations) rather than an entire SGP4 package. Official annotated tag 5.0.0 resolves to 8a6aada761d41b2dafd3c627fbe265a031d45579, 2023-01-06. Repository metadata showed activity as recently as November 2026; selected stable JS source is not claimed current/latest. Official package.json at pinned revision says MIT/no runtime dependencies. Retrieved exact license and upstream files, verified Git blob identities locally, retained attribution/permission notice; vendored source and original files SHA-256 recorded in `vendor/provenance.json`. Original Blueback SI adapter/fixture/tests; no other external code, dependencies or assets included. Static inspection found only arithmetic, no eval/dynamic imports, mutable global state, network or data access. Not a whole-package vulnerability audit; audit any later expanded dependency separately. Bundlers must carry MIT notices if this is integrated.

- https://github.com/shashwatak/satellite-js/tree/8a6aada761d41b2dafd3c627fbe265a031d45579
- https://github.com/shashwatak/satellite-js/blob/8a6aada761d41b2dafd3c627fbe265a031d45579/LICENSE.md
- https://github.com/shashwatak/satellite-js/blob/8a6aada761d41b2dafd3c627fbe265a031d45579/src/propagation/gstime.js
- https://github.com/shashwatak/satellite-js/blob/8a6aada761d41b2dafd3c627fbe265a031d45579/src/transforms.js

Additional candidate review (not ingested, not declared cleared):
- NASA General Mission Analysis Tool R2026: official catalog GSC-19640-1 identifies open-source desktop/script/Python/Java mission analysis; exact source release license, dependencies, standalone interoperable reference test and redistribution review remain outstanding. No binaries fetched. https://software.nasa.gov/software/GSC-19640-1
- NASA 3D Resources: official repo contains imagery/models by multiple contributors. Review individual chosen vehicle or scenic model, credits, branding and distribution terms before acquiring, rather than apply blanket public-domain status. No SpaceX model, CAD, trademarks, recordings or imagery imported. https://github.com/nasa/NASA-3D-Resources

## Reproduction
Run from repo root Node 24:
```
node --test simkit/aerospace-sdk/frame.test.mjs
node --test --test-name-pattern='standard atmosphere|WGS-84:|same flight|autopilot flies|subsystems:|flight kernel exports' test-aerospace.mjs
CHROMIUM_PATH=/path/to/chromium EVIDENCE_DIR=/tmp/aerospace-frame node simkit/aerospace-sdk/browser-check.mjs
```

Actual results: 8/8 new Node groups; 6/6 existing scoped kernel/subsystem groups. Existing kernel/subsystems/test source retrieved by exact main blob, verified hashes. An initial assembled aerospace-suite attempt had six passes, five missing-file failures in the sparse local checkout; **not** a project failure diagnosis. Full clone/build/release/SAAS/CI and physical GPU/device/audio tests not run. Source fixture does not simulate a game scene or require WebGL. Playwright Chromium 158.0.8127.0 desktop 1280×800 (keyboard Enter) and mobile 390×844 (emulated touch) after correction passed, including six-hour advance, transform, reset, no page errors, no external requests, 48 px min control height, no horizontal overflow. Matched four JPEG screenshots near-identical fixed-camera settings. Browser results retain actual marker coordinates. No FPS or hardware performance claim.

Budget: one two-dimensional SVG with original gradient/circles/lines, zero texture/GLB/triangle assets, 3 small local JS modules (fixture, adapter, licensed excerpt), no runtime third-party dependencies. No 3D quality tiers altered. High/medium/mobile future asset budgets remain pending cross-title geometry tests. Browser reduced-motion context has no motion animation; fit verified on desktop/touch. This fixture is visual math evidence, not photoreal art or playable production game testing.

## Release coordination
Current main gallery, route registry, core, asset manifests and 23 workflow sources checked. Reserve branch name `realism/aerospace-frame-sdk-20261227-0047` matches no production push filter, no workflow files altered, no game routes imported. Production deploy workflows only main/explicit dispatch (Azure main or azure-** test path; deploy job main only). No live write, no main modification or production deployment; draft only. Separate #288 rotorcraft, #290 KMKC, #287 Anchorage, #283 traffic replay have no changed-path overlap with this new SDK. Do not merge while freeze/gates outstanding. No operational satellite data or world map changes.

Next: original narrative title **Slaughterhaus 8: The Eighth Door** (new source-confirmed distinct title), verify scene prop/contact and existing graphics work before edits. Civilian SDK follow-up: source-permitted original or specifically cleared spacecraft asset scale/LOD manifest, separate model-axis/CoM validation; keep THE DON narration priority and 201 missing recordings explicitly outstanding.
