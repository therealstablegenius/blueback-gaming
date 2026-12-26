# PASEO hyper-emulation: supported roadway luminaires
**2026-12-25 CST — isolated candidate, release HOLD.** Parent `b98f0cc19820fbb234e0dce9d63f87b7ade07d4a`; branch `realism/paseo-lamp-support-20261225-1747`. Existing older `graphics/paseo-20261221-2247` at `ec0acf1d2975265a4fb29decc8790a4aaf95faef` still had the same missing arms; no open PASEO PR among 53 inspected. Actual source, gallery/routing, AXIOM renderer docs, engine asset manifest and photoreal provenance manifest checked before selection. Main's latest GIS update is unmodified.

## Verified defect and change

The original world rendered 408 offset rectangular luminaire heads with no connection to the individual tapered roadside poles. The conservative horizontal free gap (offset 1.4 m minus radius 0.12 m and head half-diagonal 0.583 m) is about 0.697 m even before accounting for the directional footprint. The fixed first-lamp camera confirms the floating pieces. Both original pole locations and head centres are preserved. Each new 1.4 m cylindrical arm (130 mm diameter) intersects the old pole and runs to the centre of its original head; rotate both visual pieces toward the inboard normal. The shaft remains 8 m, original pole radii 0.12/0.16 m and head centre 7.9 m. Pole and arm are two overlapping closed cylinders in a single indexed mesh, not a welded structural CAD union. Head housing is the old simple box. No change to traffic, waypoint coordinates, stop distances, world scale, day/night curve, material values, emissive, light positions or shadows; no actual lighting design or safety/compliance assertion. Existing 320 m band instancing/frustum culling retained; no new dependencies, textures, GLBs, shadow passes, light sources, collision or per-frame allocations. The high/default desktop tier uses eight radial arm segments, coarse/mobile uses six; there is no independent medium renderer tier in this local scene (medium shares default desktop geometry). No change to shared AXIOM pipeline.

## Measured before / candidate

| Signal | Before | Candidate |
|---|---:|---:|
| Attached heads within 1 mm diagnostic endpoint tolerance | 0 / 408 | 408 / 408 |
| Conservative old free gap / max new endpoint centre distance | ~0.697 m | 0.000222 m |
| Max source pole position error (instance float precision) | 0.121 mm | 0.121 mm |
| Max source head position error | 0.122 mm | 0.122 mm |
| Support triangles total (408 instances) desktop | 9,792 | 22,848 |
| Support triangles total mobile | 9,792 | 19,584 |
| Head triangles | 4,896 | 4,896 |
| Route-wide support + head instance batches | 21+21 | 21+21 |
| Desktop fixed camera draw calls / triangles | 187 / 145,864 | 189 / 161,544 |
| Touch fixed camera draw calls / triangles | 57 / 21,426 | 57 / 23,346 |
| Day / night point-light intensities (four pool lights) | 0 / 70 | 0 / 70 |
| Movement during 24 controlled loop steps | 7.387 m | 7.387 m |
| Route length and stop samples (game metres) | 6533.156; 3130,4555,6535 | identical |

Desktop visibility accounts for two more frustum-visible batches when their bounding spheres grow. No real GPU/sustained performance or FPS measurement; one identical-camera software-WebGL draw count measures rendered geometry, not elapsed frame time. Mobile same draw calls, 1,920 additional rendered triangles at the sampled pose. No extra texture memory. 720 heading/side endpoint probes pass in CPU double precision; actual scene float32 matrices measured all 408 contact points on both profiles.

## Paired visual evidence

- [Desktop before day](before-desktop.jpg) / [candidate day](floor-desktop.jpg)
- [Touch before day](before-touch.jpg) / [candidate day](floor-touch.jpg)
- [Desktop before night](before-desktop-night.jpg) / [candidate night](floor-desktop-night.jpg)
- [Scene and control results](browser-results.jsonl), [CPU tests](cpu-tests.log), [source verification](source-check.log)

All six local cases entered actual source PASEO through the Let's Ride UI, pressed real W or delivered emulated touch gas pointer events, ran 24 exact 50 ms controlled update steps, then rendered the actual route at the same 52° FOV camera near the first streetlamp. No missing JS/CSS/HTML, shader warnings, or page errors recorded. Tests used Chromium 158.0.8127.0 software WebGL/SwiftShader (cached test browser), actual base and candidate local source modules, Three r170 same as the build, low human-rig fallback, fixed random seed, reduced-motion setting, fixed clear day/night weather. Browser flag muted audio and network intercepted external media, accounts/API and campaign content: no protected song fetched/played; campaign follows offline fallback. Intermediate renders were skipped deliberately; sampled render executed on real scene/camera. This is a source-page controlled interaction regression, not an unmodified continuous full built game, narration/audio test or physical touch hardware check. System Chromium wrapper lacked a binary; independently recovered cached Chromium and completed the above checks. Six sessions and five CPU test groups succeeded after resolving missing source-fixture episode imports; full build/CI/real device, sustained dense scene, campaign/account, high skinned human assets and complete drive/fight/mansion gameplay remain unrun. Release hold.

## Reproduction

From a checkout of this branch with parent commit present and the repository-pinned Three 0.170.0 installed:

```sh
node docs/realism-evidence/2026-12-25-paseo-lamp-support/prepare-fixture.mjs /tmp/paseo-pair
PASEO_MODULE_DIR=/tmp/paseo-pair/floor node --test tests/paseo-lamp-support.test.mjs
python -m http.server 8765 --bind 127.0.0.1 --directory /tmp/paseo-pair
# In a second terminal, with Playwright and Chromium available:
PASEO_ORIGIN=http://127.0.0.1:8765 CHROMIUM_EXECUTABLE_PATH=/path/to/chromium EVIDENCE_DIR=/tmp/paseo-pair node docs/realism-evidence/2026-12-25-paseo-lamp-support/capture.cjs
PASEO_ORIGIN=http://127.0.0.1:8765 CHROMIUM_EXECUTABLE_PATH=/path/to/chromium EVIDENCE_DIR=/tmp/paseo-pair SKY=night PROFILE=desktop node docs/realism-evidence/2026-12-25-paseo-lamp-support/capture.cjs
```

Manifest pins 38 verified parent blobs and exact staged Three source SHA-256 `ce1fa418de16a19495a9f72495580e3015d7745c296d3ce0485897f902ddedfb`. Exact engine build imports Three 0.170.0; no new runtime dependency. Only changed runtime files: `paseo-render.js` append original geometry/yaw functions and `paseo.js` helper import and two instance submissions; all other source unchanged.

## Asset provenance / quality budget

| Asset | Source and license | Scale | PBR | Tier / format | Collision |
|---|---|---|---|---|---|
| PASEO mast arm | Original authored primitive geometry for Howard Rice Media / Blueback Gaming. Factual reference only: FHWA [Lighting Handbook §7](https://highways.fhwa.dot.gov/safety/other/visibility/fhwa-lighting-handbook-august-2012/7-lighting-application) describes typical mast-arm/davit city-road fixtures and context-dependent heights. No photo, drawing or third-party model imported; dimensions based on existing fictional in-game pole and lamp placement, not a surveyed Kansas City asset. | 8 m original shaft, 1.4 m arm, 0.13 m diameter | Existing MeshStandard dark metal `0x3a3f47`, metalness .6/roughness .7; existing head material roughness default 1, emissive/night values untouched | Local indexed BufferGeometry, 48/56 support tris mobile/default-desktop; same material, 0 texture bytes; no GLB/KTX2 imported or needed | Render-only, no collider change; existing roadway/game rules unchanged |

## Aerospace source/license review (not integrated)

NASA [Trick Simulation Environment](https://github.com/nasa/trick), [release 19.7.3](https://github.com/nasa/trick/releases/tag/19.7.3), annotated tag `283928078f83120d1890026aa8f60b710533e287` resolves to commit `03bb17b7e6a38e3707ff516feacee36fc1808306` via git ls-remote. Exact [LICENSE](https://github.com/nasa/trick/blob/03bb17b7e6a38e3707ff516feacee36fc1808306/LICENSE) (blob `bcff9717fc6e39ce0069284181ca90b7202bcb3d`) states NASA Open Source Agreement 1.3 (SPDX NASA-1.3), distribution notices, source availability and modification identification obligations, no endorsement, registration requested. Not a public-domain or unconditional asset license. Exact [CMakeLists](https://github.com/nasa/trick/blob/03bb17b7e6a38e3707ff516feacee36fc1808306/CMakeLists.txt) (blob `a77d14fd9b96a71e27d5ed61c736d0cdf751187b`) declares native C++11, Java/Maven, LLVM, FLEX/BISON, Perl/Python/SWIG, UDUNITS2, XML and optional HDF5/GSL/X11/Motif. Potential offline civilian simulation and reference-data adapter (not browser runtime or game asset). No dependency-level SPDX, security, build, runtime timing or deployment tests of Trick; no code imported, copied into gameplay, or redistributed, and no NASA/SpaceX visual assets acquired or cleared. Pin recorded as source-only candidate; hold until separate license/third-party audit, appropriate native sandbox, reproducible tests and civilian adapter integration release gate. Existing aerospace candidates and the dedicated DON branch unaffected.

## Next

[Coverage ledger](coverage.md). PROSPECT crew/vehicle contact, preserving existing PR #136 static screens and GIS checkpoint work. Dedicated THE DON remains separate at `3c733e5f...` with 29 original recorded cues reconciled, 201 pending. No main merge or deployment.
