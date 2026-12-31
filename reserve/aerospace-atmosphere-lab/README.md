# Blueback lower-atmosphere SDK (reserve only)

A small isolated, dependency-free dry-air atmosphere model for educational civilian simulation. The existing `AtmosphereAeroSolver.sampleAtmosphere` has only three temperature branches, uses geometric altitude directly, and clamps at 47 km. The new standalone module uses seven continuous geopotential layers, calculates boundary pressure iteratively with the published hydrostatic relation, and returns temperature, pressure, density and speed of sound in existing tuple order. Separate explicit geometric and geopotential entry points avoid ambiguous inputs. Reusable `Float64Array` output allowed. Invalid altitude and incompatible output fail visibly rather than silently clamping; deliberately stops at 80 km geometric, before molecular composition and upper-atmosphere effects complicate the uniform dry-air model. No live weather, actual telemetry, maps, Earth meshes, regional data, propulsion, guidance or real aircraft operations.

No game currently imports the candidate. Run from repo root (do not run a deploy/build script):

```sh
node --test reserve/aerospace-atmosphere-lab/test/atmosphere.test.mjs
node reserve/aerospace-atmosphere-lab/test/benchmark.mjs
CHROMIUM=/path/to/chromium python reserve/aerospace-atmosphere-lab/test/browser.py . /tmp/blueback-atmosphere-evidence
```

The standalone comparison page only imports the existing kernel for the **legacy** comparison; the new SDK itself does not depend on it. Use a loopback static server rooted at the checked-out repo, browse `/reserve/aerospace-atmosphere-lab/index.html?mode=standard` or `?mode=legacy`. No gallery mapping, deployment, production worker change, extra packages or new spend. See [evidence](../../docs/realism-evidence/2026-12-30-atmosphere-sdk/README.md) and [vendor provenance](vendor/PROVENANCE.md).
