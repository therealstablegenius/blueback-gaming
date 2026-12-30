# Independent civilian educational sky refraction — reserve only

**Dec 29, 2026 CST — HOLD.** Baseline main `0de1b22e08a82f660b7c8807d7bea73c56a80009`. This is an opt-in mathematical rendering module and an original offline synthetic comparison fixture, **not a change to any existing game's sky, vehicle, navigation, collision, accounts, payout, or live world**. Existing aerospace core v6.5 contains atmosphere temperature/pressure, relative airspeed, gust and rigid-body dynamics; no changes to it. Existing SimKit contract is host opt-in, with explicit production build/asset manifests. This independent module is not added to those manifests, any app routes, or deployment build. AXIOM Three r170 and existing Playwright are reused for the isolated fixture only. No actual engine integration or game-level improvement claimed.

## Acquisition and rights

Actual source subset: [Astronomia 4.1.1, exact commit](https://github.com/commenthol/astronomia/tree/6374bf5841c474bb3d5f6f83aded4940331d0207), MIT. Two exact original function bodies `bennett` and `saemundsson`, plus required `tan` and `D2R` bindings, extracted from `src/refraction.js`. Original copyright and license retained. Pinned annotated tag and commit unsigned; public/nonarchived upstream, last push metadata Dec 6 2026; 4.1.1 is not represented as latest. Git blob and SHA-256 inventory in [vendor provenance](vendor/upstream-provenance.json). Exact original source functions matched programmatically before use; SHA-256 implementation used during this evidence run passed the empty and abc published test vectors. Native independent crypto check staged. No upstream images, plans, other library source, telemetry, flight model, API or dependency installation imported. No NASA/SpaceX recordings, proprietary material or new spending.

The conceptual reference is [NASA Basics of Space Flight, Electromagnetics](https://science.nasa.gov/learn/basics-of-space-flight/chapter6-6/), which explains that atmospheric refraction raises apparent elevation most at the horizon and vanishes at zenith. [USNO rise/set definitions](https://aa.usno.navy.mil/faq/RST_defs) use an illustrative average 34 arcminutes at the apparent horizon, under average unobstructed conditions; actual refraction varies. These are conceptual checks only, not calibration, real-time visibility or certification. No images or reference text redistributed.

## Model

- Standard pressure 1010 mb, temperature 10°C, yellow light, inherited upstream assumptions. Input is a finite **true** altitude in degrees bounded to [-1, 90]; outputs apparent altitude and lift in arcminutes. The approximation is intentionally not extended below that interval and clamps its tiny negative near-zenith artifact to zero. No extrapolation to other planets, actual weather, altitude profile, mirage, chromatic effects, solar disc distortion, sunset times, or atmospheric ray tracing.
- `refractYUpDirection` normalizes finite three-number Y-up scene vectors and preserves horizontal bearing, with scale-stable normalization for extreme finite magnitudes and explicit zenith handling. No actual coordinates/time/platform data supplied. Not for real flight, observation planning or navigation.
- Original scene fixture: synthetic unlit yellow marker, 20 scene-unit radius from fixed camera, marker radius .065 scene units, horizontal 2-vertex line behind marker, no physical-scale or photorealistic model. No textures, PBR material maps, geometry downloads or sound. Planned fixed-camera paired screenshot gate uses three original circle tessellations (48/32/16 triangles) plus a line; two expected draw calls each, not measured GPU data. Explicit quality selection is fixture-only. CSS controls honor keyboard and touch; no animation. No WebGL numerical fallback.

## Actual numerical results vs zero-correction comparator

| True elevation | Airless correction | Candidate correction | Apparent elevation |
|---|---:|---:|---:|
| -1° | 0′ | 38.79484′ | -0.35342° |
| 0° | 0′ | 28.98193′ | 0.48303° |
| 5° | 0′ | 9.67413′ | 5.16124° |
| 15° | 0′ | 3.67497′ | 15.06125° |
| 45° | 0′ | 1.01271′ | 45.01688° |
| 90° | 0′ | 0′ | 90° |

The candidate's apparent-horizon zero occurs at true -0.57387549° (34.43253′ lift), within 0.433′ of the USNO illustrative 34′ average. This is one plausibility check, **not** an empirical accuracy bound. A geometric-direction comparator is intentionally zero; no claim that an existing playable title uses that comparator.

**Executed on exact source:** 7/7 test group callback bodies in V8 after stripping imports/exports and binding imported aliases; 47,921 assertions, 9,101 altitude samples and 216 bearing/elevation combinations with extreme scaling, 8/8 intentionally defective mutants rejected. Pinned upstream example: 28.754′, 1.246′ and 24.618′, each reproduced to rounding. All measured results are in [evidence](../../../docs/realism-evidence/2026-12-29-sky-refraction/results.json). Module and fixture transformed-source syntax checked. The local executor failed its connection handshake; native ESM, actual WebGL, screenshot review, GPU frame pacing and physical hardware are not established by this run's local checks.

## Exact-head staged gates

```sh
node --test simkit/aerospace-sdk/sky-refraction/*.test.mjs
npm ci --prefix engine/axiom --no-audit --no-fund
engine/axiom/node_modules/.bin/playwright install --with-deps chromium
node simkit/aerospace-sdk/sky-refraction/browser.mjs
node --test test-simkit.mjs
```

The read-only path/branch-specific draft PR workflow uses exact head checkout, existing locked tooling, paired high/medium desktop keyboard and mobile emulated-touch loopback browser comparisons, matched camera/projection and pixel center, intended geometry counters, controls, zero external requests/page errors and explicit disabled-WebGL fallback. It uploads six paired images and data on execution, then checks existing SimKit. Until the workflow completes and captures are inspected, no actual browser result, frame-time, physical device, full shared build, game or graphics readiness is claimed. Future actual host integration is a separate, authorized candidate with reference/camera matching, daylight/weather continuity and release gates.

## Release safety

All 25 workflow definitions at exact main inspected (matching list blob SHAs). New `realism/aerospace-sky-refraction-20261229-0347` branch and additive SDK/evidence paths do not match production push triggers. Cloudflare main-only; Azure main/azure-** with deploy main-only; separate release/voice branches and scheduled workflows left untouched. Only the new PR-only read-only evidence gate is intended to run. No main write, merge, production upload, deploy, dispatch, accounts, live feeds or integration. Prior LRO, Kepler, lunar phase, solar, sidereal and USNO catalog drafts remain separate. Keep HOLD.
