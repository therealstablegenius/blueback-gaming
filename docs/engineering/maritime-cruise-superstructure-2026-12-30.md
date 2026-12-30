# Maritime Duo — cruise superstructure seating — reserve only
**2026-12-30 01:59 CST · Rotation: maritime-duo / Cruise & Cargo Bridge Academy**
 
Exact stacked base: [#493](https://github.com/therealstablegenius/blueback-gaming/pull/493), `22fa9cdf13c227aaeb992b637c160bc6a7df84f6` (prior recovery CI [52464965576](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52464965576)). Main inspected: `d4c045bf766241eda33f7eeb719efb189fb69fcb`, Worker CI 52702573686 and Azure workflow 52702573713 successful; no inference of actual Azure release. Independent school base `194eb8022aa24a0db9316f13481be3345e9e14d1`, school deployment 52068503539 succeeded; school QA 52068503543 failed. Parallel #544 and prior guide work not presumed integrated. No map expansion, new geography or live data. No production writes or deployment. Existing live KC session showed active public safety SIM controls; refreshed manifest matched main (built 07:26:02.884Z); existing tab is not fresh boot, render or full regression evidence. #600 reports partial script recovery, remaining precinct asset 404s and script error; no all-clear. Shared release remains held.

## Defect, original art, and verification
Independent maritime specialist reviewed actual Three r170 factory geometry before change. The original hull and deck are unchanged. Five cruise superstructure supports (three white tiers, dark stack, top glass) were vertically detached by .06, .04, .04, .19 and .10 fictional scene units respectively (ordering is tiers, glass, stack). Original window bands and mullions already respected each tier's local elevation. The glass footprint covers about 95.83% of support, reflecting existing small forward overhang, not a newly introduced defect. The deck's existing anti-z-fighting offset is preserved. Candidate accumulates support elevation from deck, adds half of each tier's height, and seats the original glass and stack on the last tier. Dimensions, materials, upper/lower footprint, camera, inputs, collision hull, cargo, simulated vessel movement, replay, export, recovery logic and all shared game code remain unchanged. No real vessel dimension or marine operational validity claimed.

| Actual native Three geometry checks | Parent | Candidate |
|---|---:|---:|
| Support/pose pairs, 101 yaw and translation poses × 5 links | 505 | 505 |
| Detached supports (> numerical tolerance) | 505 | 0 |
| Maximum absolute vertical residual (fictional scene units) | 0.18999999553 | 0.0000000143051 |
| Deck corner rays | 4/4 | 4/4 |
| Window bands/mullions aligned and original sizes | 66/66 | 66/66 |
| Existing hull, cargo and deterministic movement tests | pass | pass |
| All scoped school Node tests, including new negative test | 60/61 | 61/61 |

The expected parent failure is the new contact assertion, not a legacy failure (57 existing parent tests passed). Residual is Float32 rounding in actual mesh geometry; not centimeter accuracy. Both isolated school builds emitted 63 files for 23 public specialist rooms plus five bonus configurations; restricted assets absent. Exact inputs (83 tracked blob SHA checks) and logs are under [evidence](evidence/maritime-superstructure-20261230/). No changes to dependencies or assets beyond original source positioning. Baseline and candidate use pinned Three 0.170.0 (MIT in installed package), Chromium 158.0.8127.0, Linux x86-64 AMD EPYC 9V74 host, ANGLE SwiftShader software Vulkan. No physical GPU/mobile or real-time frame guarantee. 

## Paired local browser
Loopback only, one session per variant/profile. Both desktop keyboard and emulated mobile touch / reduced motion select cruise, follow camera, move, deliberately lose WebGL context, verify held detached export equals restored-paused state, explicitly resume, move again, reset, move cargo, overview, no horizontal overflow; no uncaught page errors, failed requests, HTTP errors or external requests. 4/4 sessions passed. Existing system Chromium wrapper did not contain a runnable executable; the existing /tmp/chromium binary ran successfully; failure log preserved. Actual screenshots are paired in evidence; at normal camera scale the change is visually subtle, not a photorealism leap. Geometry test is the stronger measurement.

| Profile, viewport/canvas DPR1 | Parent n / p50,p95,p99 ms | Candidate n / p50,p95,p99 ms |
|---|---|---|
| Desktop 1280×900 / 882×513 | 14 / 16.7,83.3,83.3 | 17 / 16.7,16.8,16.8 |
| Touch 390×844 / 364×360 | 23 / 16.7,33.4,50 | 25 / 16.7,33.3,33.4 |

First draw desktop 366.4→252.0 ms, mobile 409.8→401.5 ms; counts of boot GL API draw calls 338→338 and 336→336, not per-frame counts. These small sequential RAF samples are exploratory (no warm-up/randomized repeated trials); no speedup, 60 FPS, comparable latency, memory or physical device claim.

## Dated benchmark and scorecard
Scope: Maritime Duo educational browser room vs [Ships At Sea](https://store.steampowered.com/app/1266540/Ships_At_Sea/) (developer-published PC Early Access since May 23, 2024). Public description documents multiple vessel classes, wheelhouse, ocean/weather, cargo, jobs and co-op. Blueback's fictional schematic harbor is below that documented breadth; designs, art and mechanics remain original. No paid title access, matched hardware/settings/resolution or side-by-side play available. Ratings 0=observed absent, 1=schematic, 2=locally demonstrated, 3=scoped reproducible tests, 4=matched comparable benchmark, 5=measured outperforming, U=unverified, NA=not applicable. No score 4 or 5 claimed.

| Rubric | Parent→candidate | Industry comparison |
|---|---|---|
| Material, lighting, GI/reflections/shadows/atmosphere | 1→1 (simple opaque art; no calibrated PBR/GI evidence) | U matched visual fidelity |
| Geometry/support detail, scale | 1→2 (native mesh contact verified; no real dimensions) | U matched fidelity; below documented vessel detail breadth |
| Character, rig and movement | NA for vessel-only room; schematic vessel motion 2→2 | below documented breadth; matched physical fidelity U |
| Camera/cinematic staging and effects | 2→2 (follow/overview exercised) | U |
| Controls/game-feel/learning depth | 2→2 (movement and hold/recovery tested) | below documented jobs/co-op breadth; input latency U |
| UI/navigation/legibility, onboarding | 2→2; no overflow in two profiles; full accessibility U | U |
| Frame pacing/load/device scalability | 2→2 software samples only; physical hardware, memory/GC U | U |
| Desktop/mobile controls, reduced motion | 3→3 scoped desktop/touch test | U matched device |
| Save/export and recovery | 3→3 exact hold/recovery export; persistence beyond room U | U |
| Audio, network and multiplayer | audio U (no listening); multiplayer 0 (isolated room, no network state) | U audio; below documented co-op capability |
| Regression/polish | 2→3 scoped geometry and WebGL verification | U |

Gulf Fleet/River Run compatibility remains candidate-only; no standard game integration, new entrances, map/runtime or audio changes. Geo fidelity NA for this fictional room. Existing 139 source / 123 displayed portfolio inventory is historical, not a current full recount; full rubric remains unverified for untested games.

## Standards and reproducibility
Three.js [Box3](https://threejs.org/docs/pages/Box3.html), precise transformed geometry bounds; actual r170 test checks mesh position/geometry, four deck rays and original footprint, angle/translation samples. Official NASA [NASA-STD-7009B Change 1](https://standards.nasa.gov/standard/nasa/nasa-std-7009) (2024-03-05) motivates requirement/evidence/limitations traceability only, not conformity, endorsement or certification. MIT dependency unchanged. No OSI/ANARI, ocean spectra, ITTC marine validation, WGS84, HLA, DDS, navigation agents, actual flow physics, or real-world calibration added. Requirement: every original cruise assembly link has vertical contact within test tolerance and original dimensions; no changes to cargo model, controls, core or simulation. Independent witness and negative baseline support code verification, not physical validation. Eight-domain matrix carries forward historical research separately.

From exact parent and candidate checkouts with existing installed dependencies: copy the four-test `school-simulators/maritime-duo-superstructure.test.mjs` to parent for the expected negative baseline, run `node school-simulators/build.mjs` and `node --test school-simulators/*.test.mjs` in each root. With existing Python Playwright + Chromium executable, run candidate `python school-simulators/maritime-duo-superstructure-browser.py --baseline /path/to/parent/dist-school-preview --candidate /path/to/candidate/dist-school-preview --chromium /path/to/chromium --output /tmp/maritime-evidence`. Compare native logs, JSON and screenshots. Repeat physical device and longer GPU trials before release. Full shared build, physical mobile/desktop GPU, audio, memory, accessible keyboard/screen-reader review, matched benchmark and cross-world QA still unverified. No deployment authorization sought: no release, merge, map write or new acquisitions. Next eligible specialist: forklift (last prior pass Dec 29 01:02 CST; four restricted tracks held).
