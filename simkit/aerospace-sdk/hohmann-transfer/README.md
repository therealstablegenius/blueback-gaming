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

## Original signed flight-path angle (isolated follow-up)

The original classroom-only `localVelocityAtFraction(record,fraction)` resolves the already-computed velocity into outward radial and prograde transverse components in m/s. Its angle in degrees is positive while the radius increases, negative while the radius decreases, and zero for tangential states. The pale dotted direction guide has a fixed 34 SVG-unit length; it is **not** another speed arrow. The guide is hidden when the angle rounds to zero. The textual angle is rounded to 0.1° and sits inside the original diagram. No solver, controls, navigation, data, assets, dependencies or game integration changed. NASA [Navigation Filter Best Practices, TP-2018-219822, §2.1.3](https://soma.larc.nasa.gov/lws/pdf_files/14%20NASA_TP-2018-219822%2C%20Navigation%20Filter%20Best%20Practices.pdf#page=31) is a conceptual definition reference only; no source text, artwork or code copied. This remains an idealized fictional teaching model, not an operational trajectory or guidance tool.

Run `node --test *.test.mjs` and `CHROMIUM=/path/to/chromium python elapsed-area-browser.py --root . --out ./flight-path-shots --expect-sectors --expect-elapsed --expect-flight-path`. The latter is pending a runnable browser (this host's Chromium executable is absent). See [reserve evidence](../../../docs/realism-evidence/2027-01-01-aerospace-flight-path/README.md) for independently measured native tests and paired offline vector renders, not browser captures.

## Original local velocity-component schematic (reserve follow-up)

The independent SVG panel uses the existing fictional model's already-computed radial and prograde velocity components. Its tip-to-tail orthogonal segments share an isotropic velocity scale, 120 SVG units per smaller-radius circular speed. A dashed violet resultant links the component origin to their combined endpoint. Labels include signed radial speed and total speed in m/s. Existing orbital SVG, solver, eight metric rows, quality tiers and inputs are unchanged. The panel adds no geographic coordinates, 3-D assets, external inputs, dependencies, or operational controls.

Run `node --test *.test.mjs`; the paired loopback browser gate is `python elapsed-area-browser.py --root . --out ./component-shots --expect-sectors --expect-elapsed --expect-flight-path --expect-components`. The local Chromium launcher could not start (missing executable); a narrow read-only reserve PR gate is provided for actual browser validation. Native paired evidence and source provenance are in [the reserve evidence](../../../docs/realism-evidence/2027-01-01-velocity-components/README.md).

## Original signed coast-energy schematic (reserve follow-up)

The new classroom-only `coastEnergy(record,fraction)` reads the existing ideal radius and speed, computing kinetic, gravitational potential and total mechanical energy per unit mass. The original SVG uses one signed MJ/kg scale for all bars and the three fixed classroom scenarios. The total is computed from the two instantaneous terms (rather than imposing a constant result), and a separate analytical energy identity verifies conservation. Endpoint impulses are outside the coast readout. Conceptual reference: [OpenStax University Physics Volume 1, §13.4](https://openstax.org/books/university-physics-volume-1/pages/13-4-satellite-orbits-and-energy); no code, artwork or text copied. No new vendor, dependencies, geography or production integration.
Run `node --test *.test.mjs` and `python elapsed-area-browser.py --root . --out ./energy-shots --expect-sectors --expect-elapsed --expect-flight-path --expect-components --expect-energy`. See the [reserve evidence](../../../docs/realism-evidence/2027-01-02-coast-energy/README.md) for the exact parent comparison and test limitations.

### Angular momentum comparison (reserve)
The original departure/current rectangles visualize specific angular momentum
as radius × transverse speed in the fictional ideal unpowered coast.
Rectangle width is proportional to radius; height is proportional to
transverse speed, and both use identical scales within the chosen scenario.
Their areas are equal (up to SVG coordinate rounding) throughout coast;
endpoint burns are outside this visualization. The analytic invariant and
Cartesian cross product are compared across five scenarios in
`coast-momentum.test.mjs`. No new trajectory, ephemeris or guidance data.

## Original two-focus geometry (isolated follow-up)
`ellipseFoci(t,fraction)` and `ellipseFociDiagram(t,fraction)` show the full ellipse, both focus distances and eccentricity, using the current fictional phase from the unchanged classroom solver. The geometric focus is not a second source of gravity. The circle's foci coincide. The sum of the two distances is the major-axis length. Reference: [NASA Science — Orbits and Kepler's Laws](https://science.nasa.gov/solar-system/orbits-and-keplers-laws/), conceptual only; original code and SVG. Existing physics and prior panels preserved, no new imports. See the five-pass evidence folder for native and paired browser status.
