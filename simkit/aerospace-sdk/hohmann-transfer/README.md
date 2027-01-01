# Blueback circular transfer classroom (reserve only)
Original offline Blueback educational sandbox with a narrowly adapted MIT-licensed scalar Hohmann calculation from poliastro 0.17.0. No real satellite, date, orbit catalog, geographic coordinates, radio or external services. The hypothetical central body and concentric circular orbits are intentionally idealized. Not navigation, targeting, launch guidance, or an operational trajectory planner.

- Run `node --test transfer.test.mjs` with Node 24.
- Serve the folder locally, e.g. `python -m http.server --bind 127.0.0.1 8765`, and open index.html. No install/runtime dependencies.
- Run `python browser.py` with local Playwright and Chromium; optionally set CHROMIUM to an installed executable. This gate was attempted but could not start Chromium on the test host.
- Re-create native diagram evidence with `node render-evidence.mjs output-dir` after providing an existing `@napi-rs/canvas` install via CANVAS_MODULE (optional evidence tooling, not a runtime dependency).
- Use `circularTransfer(mu,ri,rf)` (SI) to produce the immutable transfer record consumed by `atFraction(record,fraction)` and `sampleArc(record,tier)`. Signed first/second scalar changes are relative to local tangential direction, not inertial vectors. In the equal-radius case the half-orbit coast still has duration and zero speed change.
- The solver assumes a fixed point mass, two circular coplanar orbits and instantaneous ideal changes; no finite burn, atmosphere, third bodies, launch, landing, collision, flight controls, real object state or operational guidance. Radius is measured from the common focus. The central symbol is deliberately not to scale. No PBR/3D asset or shared engine change; the visual is a dimensionally scaled educational schematic.
- Source evidence, exact MIT notice, source pin and dependency inventory are in vendor/. The upstream project is archived; no Python package installation, transitive dependency or mutable remote import. The scalar port is intentionally small and independently checked. Do not treat upstream vetting as a security guarantee.

## Original velocity presentation (isolated follow-up)
`velocityAtFraction(record,fraction)` is an original Blueback derivative of the existing classroom ellipse, not another imported poliastro routine. It returns the inertial tangent in metres/second in the synthetic 2-D plane. The violet SVG arrow starts at the marker, points along that tangent, and uses 32 SVG units per smaller-radius circular speed. This gives a common scale across all three fixed classroom scenarios; it is not a second spatial distance scale or an operational vector. Existing source license and vendor provenance are unchanged; the “no vectors” statement in that provenance describes the **imported scalar source scope**.

The earlier browser blocker was cleared with an existing local Chromium executable. Desktop keyboard and mobile-emulated touch passed the inherited gate and the new paired gate:
`node --test transfer.test.mjs velocity.test.mjs` and
`CHROMIUM=/path/to/chromium python velocity-browser.py --root . --out ./velocity-shots --expect-vector`.
See the sibling reserve evidence, including the baseline negative tests. No host renderer, live gallery or simulation integration is enabled by this addition.

## Original gravity presentation (isolated follow-up)
`gravityAtFraction(record, fraction)` returns the ideal inward acceleration in the synthetic plane in m/s². It uses Newtonian inverse-square gravity, not another imported routine. The dashed coral arrow is 56 SVG units per gravity magnitude at the smaller radius, on a separate scale from the violet velocity arrow. For the fixed classroom's 8,000 and 16,000 km radii the ideal magnitudes are 6.25 and 1.5625 m/s². No real ephemeris, external imagery, new dependency or shared engine integration.
Reference: [NASA, Basics of Space Flight, Chapter 3: Gravity & Mechanics](https://science.nasa.gov/learn/basics-of-space-flight/chapter3-2/) (conceptual reference only; no content copied).
Run `node --test transfer.test.mjs velocity.test.mjs gravity.test.mjs gravity-lab.test.mjs`. The new browser harness is `python gravity-browser.py --root . --out ./gravity-shots --expect-gravity`; actual browser verification remains pending on a host with Chromium.

## Original equal-time swept regions (isolated follow-up)

Four quarter-coast intervals are displayed using original SVG elliptical arcs and focus radii; they share the existing spatial scale. The interval label is the actual duration divided by four. The regions explain Kepler's second law (equal areas in equal times) without changing the two-body solver, existing trajectories, velocity/gravity vectors, selection, or keyboard/touch controls. NASA's [Orbits and Kepler's Laws](https://science.nasa.gov/solar-system/orbits-and-keplers-laws/) is a conceptual reference only, not an imported asset or code source.

Run `node --test *.test.mjs` and `CHROMIUM=/path/to/chromium python equal-area-browser.py --root . --out ./equal-area-shots --expect-sectors` (Playwright and Chromium test tooling only). The exact gravity parent and candidate passed real local Chromium desktop keyboard and mobile-emulated touch. Native browser path integration and matched screenshots are in [reserve evidence](../../../docs/realism-evidence/2026-12-31-aerospace-equal-area/README.md). The preceding gravity browser harness also passed against its exact parent. No hardware benchmark, 3-D integration, production build or deployment is implied.

## Original accumulated swept area (isolated follow-up)
Amber shading from departure to the current spacecraft marker uses the same signed-eccentricity ellipse and common focus as the original four sectors. No area is drawn at zero elapsed time; the completed half-orbit reads 100%. The readout expresses the proportion of the ideal half-ellipse area, conceptually equal to the elapsed coast fraction (not the geometric angle). No new solver or dependency. Run `node --test *.test.mjs` and `CHROMIUM=/path/to/chromium python elapsed-area-browser.py --root . --out ./elapsed-area-shots --expect-sectors --expect-elapsed`. See [reserve evidence](../../../docs/realism-evidence/2027-01-01-aerospace-elapsed-area/README.md).
