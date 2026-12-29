# Blueback Aerospace SDK — geometric solar-lighting qualification

**RESERVE ONLY — 27 December 2026 CST.** Parent `0553700a4f2a95da9a64812e621ef9466cf5919f`. Freeze applies. This library is not imported into a game, renderer, deployment script, live map, flight sim, casino, or school. No spending, no live data, no external image/audio/model acquired, no SpaceX permission presumed.

## Why this slice

Current AXIOM package uses Three r170, optional asset integration and low/medium/high tiers. The separate authored orbit-bay scene uses a fixed directional light at (20,15,10), and its game rules use fictional gravity; the current KC sky module handles intensity and weather. Neither is a solar ephemeris. Existing dedicated #292 mean sidereal adapter and #322 asset candidate are separate. This standalone new code offers geometric directional lighting and idealized incidence for a **future civilian Earth/space educational exhibit** using the existing right-handed local East/Up/South convention, not a correction of fictional game physics. No shared or Living City source changed.

## Acquisition and source qualification

Actual intake: `mourner/suncalc` v1.9.0, annotated tag object `48d328f4b832a242539d8ee3bc955b06fdac5564`, commit `f6fe07c430af198f7c42788f01989a22a1269b08` (2022-02-07). The exact pinned license is BSD-2-Clause. Included solar-only excerpt and exact license, plus provenance Git blobs and SHA-256 digests, preserving permission notice and disclaimer. Binary redistribution must reproduce those terms. The selected release gives geometric altitude, unlike newer apparent-altitude conventions; no claim that 1.9 is newest. Upstream repository metadata reported activity November 10, 2026. Pinned package has zero runtime dependencies; no install or transitive packages. Source arithmetic independently inspected; no input fetch, network or mutable package globals included. Not a whole upstream security audit. Original Blueback adapter uses explicit UTC ms (2000–2050), degree ranges, unit vectors, Earth-fixed to local conversion and separate ground horizon versus unoccluded incidence. No real satellite ephemerides, precision Earth orientation, atmospheric refraction, penumbra, terrain occlusion or photovoltaic power prediction. Educational rendering only.

- [Pinned upstream source](https://github.com/mourner/suncalc/blob/f6fe07c430af198f7c42788f01989a22a1269b08/suncalc.js)
- [Pinned BSD-2-Clause license](https://github.com/mourner/suncalc/blob/f6fe07c430af198f7c42788f01989a22a1269b08/LICENSE)
- [NOAA GML approximate solar equations](https://gml.noaa.gov/grad/solcalc/solareqns.PDF): independent approximate geometric-vector comparison, not imported code or high-precision external truth.

## Executed tests and metrics

Six executable test groups passed in hosted V8 JS, evaluating the actual retrieved arithmetic and candidate function bodies with only static ESM import/export wrappers removed and passed as explicit bindings. The separate exact full upstream library's getPosition was also evaluated in a private module object against the excerpt (3,000 samples, max angular component difference 0 rad). The 3,000 fixture observations span five years, five month samples, four UTC hours, six latitudes and five longitudes; no observation network used. These numerical tests are not desktop/touch browser tests or a Node CLI execution. SHA-256 of retrieved content evaluated with an independent pure JS hash implementation checked against known empty/abc vectors. Node test runner and digest regression included for later environment validation, but not executed under Node.

| Check | Result |
|---|---:|
| Exact upstream comparison | 3,000/3,000 identical |
| Executed mathematical groups | 6/6 |
| Max unit length deviation | 2.22e-16 |
| Max fixed→local vs direct angular deviation | 2.94e-10° |
| Max NOAA approximation vs acquired local vector separation, sample grid | 0.527839° (1° scoped reference tolerance) |
| Max date-line continuity separation | 5.41e-10° |
| Invalid inputs rejected | 15/15 |
| Identical explicit-time replay | 100/100 |

For a synthetic one-square-metre normal at equator/Greenwich on 2026-03-20, the normalized, ideal direct-beam factors change as shown (not watts, physical weather or visible rendered sunlight):

| UTC | East face | Up face | West face |
|---|---:|---:|---:|
| 07:00 | 0.974 | 0.225 | 0 |
| 12:00 | 0.035 | 0.999 | 0 |
| 17:00 | 0 | 0.292 | 0.956 |
| 00:00 | 0 | 0 | 0 |

A synthetic static-direction fixture would hold the same direction at every instant; the new method is time-dependent. This is not a measured shipping-scene defect or actual camera comparison. Below the geometric horizon the ground face receives zero direct light while an ideal unoccluded surface normal may still face the Sun; this is intentional separate semantics.

Reproduce in a suitable repo checkout:

```sh
node --test simkit/aerospace-sdk/solar-lighting/solar.test.mjs
```

New code only, no triangle/texture/GLB/material/render resources, all tiers unaffected. No WebGL context, before/after screenshots, hardware frame timing, mobile touch or full-release tests were available in this pass, because no executable browser/computer was attached. Browser fixture and matching 3D screenshots, real-device tests, exact Node command, full build/CI and cross-game integration remain **HOLD**. Do not claim game visual fidelity, exact ephemerides or certified navigation from this test.

## Coordination / deployment safety

24 workflow files inspected at the pinned main: Cloudflare and Azure publish only main or manual; voice branch, Don release, scheduled workers and other workflows not triggered by `realism/aerospace-solar-lighting-20261227`. This new path and its evidence match no PR path filters. No existing files modified. No production push/merge/deploy. Next: standalone paired 3D solar-illumination exhibit and original/cleared assets, choose a distinct game visual milestone when browser availability returns; retain Don's 201 missing approved original clips as the priority there. See coverage.md and results.json.
