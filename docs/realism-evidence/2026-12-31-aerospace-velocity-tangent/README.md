# Blueback realism — fictional orbital velocity presentation
**2026-12-31 — RESERVE / DO NOT MERGE OR DEPLOY**

Parent: exact #704 `0e7a420557fae8dfa5b5f634c70e2e038546c6e0`.
Main inspected: `5eab7d1e50741a70615ec087e815ba1ca2e96ad5`.
Dedicated THE DON inspected: `1c87fde006311308057cfebc6186f38cb372e8e6`; previous #714 narration fix independently held, untouched. Branch: `realism/aerospace-velocity-tangent-20261231-0847`.

## One confirmed presentation gap
The existing standalone classroom has a scaled Kepler ellipse, a movable point and numeric speed, but none of its 18 real browser states visually communicates the instantaneous direction or relative magnitude of velocity. An arrow along the tangent makes the nonuniform orbital motion legible without moving the existing geometry or changing the numeric solver. This is an **abstract fictional classroom schematic**, not a new geographic map, terrain or dataset and not an operational trajectory or a photoreal environment.

The original extension differentiates the existing parametric focus ellipse in time: E' = sqrt(mu/a³)/(1-e cos E); x' = -a sin(E) E'; y' = a sqrt(1-e²) cos(E) E'. Test against independent finite differences and existing vis-viva speed, including both signed eccentricities and the circular limit. On the SVG, reverse y for screen coordinates. One consistent 32 SVG-unit reference length at the smaller-orbit circular speed is used for all three fixed classroom scenarios. Arrowhead is original procedural geometry. No new asset or dependency.

## Measured before/after
| Check | Parent #704 | Candidate |
|---|---:|---:|
| Existing Node groups | 7/7 | 7/7 |
| New tangent/diagram groups | 0/2 | 2/2 |
| Total candidate groups | 7 inherited | 9/9 |
| Actual desktop + mobile-emulated browser states displaying tangent | 0/18 | 18/18 |
| Orbit radii, arc hash, marker, numeric metrics and viewBox/frame unchanged | — | 18/18 |
| SVG descendant element count | 10 | 13 |
| SVG polyline resolution (mobile/medium/high) | 24/48/96 | 24/48/96 |
| Maximum direction error vs finite difference, degrees | no line | 0.000593 |
| Maximum length error vs physical speed, SVG units | no line | 0.000761 |
| Arrow length range (SVG units) | no line | 18.475–36.950 |
| New texture/mesh/asset bytes; runtime dependencies | 0 | 0 |

New native checks cover 297 interior velocity samples, angular momentum and exact endpoint directions, 45 scenario/tier/fraction renders. The existing 4,100 state checks still pass. Both runs of inherited browser.py: real local Chromium desktop and emulated touch PASS. The 18-state gate on each revision uses actual keyboard Home/PageUp/End and tap on range slider, native scenario selection, independently differentiated expected velocities, zero page errors, failed requests or external requests, no horizontal overflow. Pair checks assert numeric strings, arc SHA-256, marker, geometry, viewport and slider position identical. Main gallery routes and 60-door registry inspected, not all individually played. Eight matched SVG screenshots reviewed; native viewport focus outline is visible near the upper right on both desktop revisions, not an introduced rendering effect. No device performance/FPS measurement; this is a lightweight DOM/SVG module, not hardware WebGL or a full-world environment.

First launch using /usr/bin/chromium failed (wrapper could not find /usr/lib/chromium/chromium). Retried with existing /tmp/chromium binary and completed the inherited and paired gates. No binary installed or network downloads. Baseline negative test log records absence of the new export. The four screenshot pairs depict the same scenario/time/profile and camera.

## Provenance and boundaries
Previous #704 imported only narrow MIT scalar expressions from poliastro v0.17.0, pinned commit c7d12e9b715d3fd60f2be233af707d5b97617d39, exact notice and source excerpt in unchanged vendor/. This milestone adds original math derivative and SVG; no new third-party assets or code acquired, no dependency installation, no SpaceX/NASA media or real ephemerides. All preexisting source input hashes checked against parent Git blobs (input-manifest.json). SDK remains opt-in and unintegrated. No edits to AXIOM engine, shared runtime, save, route, payments, casino, geography, production or workflows. No resource spending. No map acquisition, coverage expansion, activation, rollback or production writes.

## Current release status
Read-only anonymous GET /health, /kc-3d, /truth-ave and /the-don all returned HTTP 200 (redirect targets followed); not a map boot, motion or WebGL test. Latest observed main Worker action succeeded; Azure deployment action failed. Complete production/release CI, physical devices, screen reader, full campaign, browser GPU, shared build, map controls and context recovery not tested in this scoped offline pass. All release gates HOLD. 26 workflow source files on both main and exact parent matched by blob; none has a push event for this realism child branch. Draft stacked PR targets #704 branch only; never merge or deploy. See workflow-check.json. Screenshots and logs are test evidence, not a promise of physical performance or release readiness.

Next: maintain #714 THE DON original speech/geometry priority (201 installed-recording gaps still documented; do not fabricate narration). Rotate to a distinct non-georeferenced fictional game interior with verified contact/anatomy defect, after checking held branches; keep aerospace SDK and original non-geographic asset work isolated.
