# Civilian aerospace SDK: bounded Keplerian orbit and metric scene adapter
**December 28, 2026 (CST). RESERVE ONLY — do not merge, publish or deploy.**

Parent: main `992dfea289b87ef71f1d5c8d1f72a3321579e101`; branch `realism/civilian-kepler-orbit-20261228`. Standalone under `simkit/aerospace-sdk/kepler-orbit/`. No existing runtime, catalog, shared engine, course, map, payout, audio, workflow, manifest or site route edits.

## Why this milestone
Courtroom/Prison Block have overlapping open #176/#225/#328 ownership; do not compete. Civilian aerospace priority, separate from the frame adapter #292, solar direction #358, and lunar asset #322. Existing SimKit is opt-in and host-supplied Three; AXIOM uses right-handed Y-up metric geometry and three@0.170.0. Main's aerospace static import issue is independently tracked by #372. This slice introduces **no host import** and no new dependency installed into the repository.

The fixture compares a synthetic constant-radius circle with a synthetic inclined elliptical orbit using the same semi-major axis, gravity parameter, observation time and camera. It is not a claim that current playable code uses the inferior comparator. The lab is not a photoreal scene or a real spacecraft orbit.

## Provenance and rights
- Three exact function bodies from [astronomia 4.1.1](https://github.com/commenthol/astronomia/tree/6374bf5841c474bb3d5f6f83aded4940331d0207), MIT: `kepler3`, `radius` (src/kepler.js) and `pmod` (src/base.js). The upstream [MIT LICENSE](https://github.com/commenthol/astronomia/blob/6374bf5841c474bb3d5f6f83aded4940331d0207/LICENSE) permits use, modification, distribution and commercial reuse if the notices are retained. Original Sonia Keys and Commenthol notices retained byte-for-byte, including license. Only local base binding/import packaging changed; three exact bodies verified. See vendor/upstream-provenance.json for upstream tag object, pin, all Git blob SHA-1s and SHA-256s, excerpt digest, SPDX, dependency and security review. Upstream repository public, not archived, last push metadata Dec 6, 2026; v4.1.1 is intentionally pinned old 2022 release, unsigned tag, not a claim of latest. No additional package install, telemetry, IO, eval, source data provider, or whole-package security certification.
- [NASA/JPL approximate planetary positions](https://ssd.jpl.nasa.gov/planets/approx_pos.html) provides the published Keplerian equation and coordinate rotation reference. Used only as mathematical/reference context; no JPL table, article, ephemeris, NASA branding, NASA imagery, SpaceX model, protected media or externally fetched asset redistributed. Specific coefficients are fictional. No real mission or navigation capability.
- Original procedural geometry (central sphere, marker sphere, orbit/polyline and axes); no textures, external logos, models, sound or third-party image assets. PBR marker/body materials are simple educational illustrations, sizes intentionally exaggerated. Orbital distances stored in SI, exhibit uses explicit 100,000 km/scene unit scale; must not use exhibit-scale coordinates for physical collision or flight physics. No geographic/collision claim. Scene has no actual aircraft/spacecraft control.
- Fixture uses the existing repo's pinned three@0.170.0 build supplied locally, SHA-256 `ce1fa418de16a19495a9f72495580e3015d7745c296d3ce0485897f902ddedfb`; not vendored a second time.

## Model and measurements
Fixed central gravity, point-mass, two-body ellipse only: a = 1,000,000,000 m, e = 0.38, mu = 10^16 m³/s², inclination = 0.29 rad; no thrust, N-body perturbations, atmospheric drag, actual TDB/UTC conversion or real ephemeris. Bounds reject nonfinite/invalid input, eccentricity above 0.95, extreme elapsed cycles and excess samples. Right-handed inertial-to-Y-up map is x,z,-y. Circular comparison has e=0 and same a/mu/orientation. Orbit state velocities are derivatives of the original position equation, distance from the pinned licensed radius function.

| Synthetic metric | Circular comparator | Elliptical candidate |
|---|---:|---:|
| Periapsis distance | 1,000,000 km | 620,000 km |
| Apoapsis distance | 1,000,000 km | 1,380,000 km |
| Speed at closest point | 3,162.3 m/s | 4,717.8 m/s |
| Speed at farthest point | 3,162.3 m/s | 2,119.6 m/s |
| Period | 1,986,917.653 s | 1,986,917.653 s |
| Speed ratio, closest / farthest | 1.0000 | 2.2258 |

**Numeric tests executed:** 7/7 Node groups under Node v24.24.0, repeated 7/7 under Pacific/Auckland TZ; 3,591 residual cases max 1.33e-15 rad; 1,500 states max relative specific-energy error 3.57e-14 and angular momentum error 6.66e-16; independent RK4 reference (16,000 steps, 4 checkpoints) max position difference 0.000241 m for this synthetic model. These are mathematical consistency errors, NOT actual celestial-position error bars. No hardware performance or frame times measured. Syntax checks on four JS modules passed.

**Local browser qualification:** Chromium 158 / SwiftShader, 6/6 cases. Paired desktop 1100×760 keyboard and touch-emulated 390×844 reduced-motion inputs: quarter advance twice, exact apoapsis, retreat/reset, matching camera matrices, no uncaught/console errors or external requests. Same scene submitted draw calls 4→4 each profile. High: 256 orbit segments +2 axis lines, 1,160 triangles; medium: 128+2 lines, 1,160 triangles; low/touch: 64+2 lines, 888 triangles. Explicit medium WebGL loss clears stale render stats and removes canvas, numeric controls continue; reload restores lab from zero. Disabled-WebGL touch fallback still advances numeric state. Numeric fallback not full game context recovery. Captures are same time and matched camera/viewport within each device pair, not a full game scene. Four JPEGs included.

**Existing regression:** 28 exact-main, hash-checked files staged (scoped source closure, see scoped-main-files.json). Existing test-simkit.mjs returned 8/9; baseline Truth Ave drill assertion expects 34 jobs, current main has 35. Combined candidate run returned 15/16, identical inherited failure; seven new orbit groups pass. Do not edit unrelated existing game data or silently weaken this test. Exact-main release workflow read-only status: [Cloudflare failure](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52256796418), [Azure failure](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52256796235). Full repository build, all-game physics/graphics tests, physical hardware/device, live routes, audio and CI were not run for this candidate. Full release HOLD.

## Reproduce on a local checkout
```sh
node --check simkit/aerospace-sdk/kepler-orbit/orbit.mjs
node --test simkit/aerospace-sdk/kepler-orbit/orbit.test.mjs
TZ=Pacific/Auckland node --test simkit/aerospace-sdk/kepler-orbit/orbit.test.mjs
# existing repo's three@0.170.0 JS file, local Chromium, Python Playwright
python simkit/aerospace-sdk/kepler-orbit/browser-check.py \
  node_modules/three/build/three.module.js ./orbit-evidence \
  --chromium /path/to/chromium
node --test test-simkit.mjs simkit/aerospace-sdk/kepler-orbit/orbit.test.mjs
```
Browser harness runs a temporary loopback site and never publishes. No network sources or credentials used in test execution. Main 24 workflow sources audited: only main / azure-* / the-don-release / voices (and specialized paths) trigger relevant pushes, none match this branch; paths added trigger no production workflow. Main/current workflow SHA set rechecked before commit. Existing scheduled workflows untouched.

THE DON dedicated branch `31e042f57a09a113cd9ebe2149b812ed5a609d2e` checked, 29 source-matched original files/230 cues, 201 remaining; no newly approved audio identified or playback rerun. All prior game reserve work retained independently.

Next: licensed real scientific ephemeris validation data or original civilian launch scene; only integrate this SDK into an opt-in applicable host after independent compatibility tests, review and authorization. Courtroom/Prison scopes still need coordination. No new SpaceX assets or permission.
