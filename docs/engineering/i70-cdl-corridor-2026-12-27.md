# I-70 commercial driver training — two-campus reserve evidence, 2026-12-27 (America/Chicago)

**Status:** original isolated interactive 3D classroom preview implemented and locally tested, not published or deployed. No changes to ordinary I-70, KC, Truth Ave, Diesel, casino, school navigation, enrollment or backend. No credentials, payments, new providers or purchases. Source base: school/simulation-laboratory-rooms-20261226 at 194eb8022aa24a0db9316f13481be3345e9e14d1; main inspected at f7c52fef278751d007eed6de5abd5264c886ea96. The school production workflow targets the exact school release branch and guards the job ref; reserve preview adds no workflow. Full main/regression and visual release gates remain outstanding; reserve only. Existing draft #281 owns school/shared entry work, #288 vehicle practice, #293 yard clearance. This addition edits none of those shared files.

## Intended use and delivered scenario
- KC school / Truth Logistics KC terminal (24 fictional training tractors, engineering assumption); St. Louis school / Truth Logistics STL terminal (200 unique triple-ready virtual tractors: 199 instanced parked rigs and one detailed selectable rig at initial terminal). Same tractor can use single, double or triple trailer configuration. This is not 200 real trucks or concurrent independent physics agents; each local session drives one selected unit.
- Two independent starts: KC Exit 4B → Columbia Exit 126 → STL Exit 249B → Columbia → KC; STL → Columbia → KC → Columbia → STL. 244.92 nominal map miles per leg, 489.84 round trip. Every stop requires low speed, correct lane and spatial tolerance; inspection required before dispatch and again at turnaround. Missed gate stops progression and offers explicit approach retry. No quiz. Terminal scene changes are fictional connectors, not surveyed surface streets or real school parcels.
- Drive using keyboard or touch accelerator/brake/steering, in-cab (original simple modeled wheel/dash/hood and glass frame) or articulated chase view. Terminal overview, model part inspection, pause, progress, route map and optional local export. Optional gesture-initiated speech and original synthetic engine audio; actual listening not measured. Reduced-motion mode fixes chase camera. No-WebGL disables dispatch rather than substituting a quiz. Local export contains virtual events only, no enrollment details, location tracking or external requests.
- Source-backed geography vs simplified vehicle dynamics: existing Blueback offline route samples at 0.25 nominal miles, source WGS84 and gamePoint/eased road alignment. Scale is 110 render metres per map mile; geography is compressed, heading guided by route, lateral steering is limited. Generic acceleration/braking, exact kinematic drawbar constraints and 60 Hz fixed ticks with at most 12 per frame. This is NOT an actual articulated rigid-body dynamics solver, real tire/air-brake/weight simulation, collision validation, operating clearance or professional licensing. Triple trailer use is virtual; no claim that this route permits real triple operation.

## Source register (no new live sources)
| Asset or source | Class / coverage | Rights, access and provenance | Freshness, limits, availability |
|---|---|---|---|
| [MoDOT RoadsDynamic layer 1](https://mapping.modot.org/arcgis/rest/services/BaseMap/RoadsDynamic/MapServer/1), existing i70-route.js blob 9cba855c1f8aeff5834f7c8be2c7285af99b201c | static normalized MO interstate samples; both travelways averaged in original generation | reused user repository asset; independent data redistribution review still pending; no new downloads or fees | original retrieval 2026-12-22, no polling, key or CORS exposure; offline |
| i70-exits.js blob 94b0599fe12a10c5d1ba261360d72588e2a18d13 | static mileposts/exits/stops | existing user asset; source revision above | offline; no live status |
| i70-fleet.js, cdl-rig-view.js, cdl-training-core.js, Three 0.170.0 | original fleet geometry/rig layout and existing repo rendering dependency; new campus, lane mesh, cab and articulation built in original code | no proprietary asset copies, new dependencies, fees or externally fetched assets | pinned repo fixtures; offline |
| Aircraft and rail status | previously NOT_CONFIGURED; no successful new endpoint verification | FlightAware remains off; no approved rail access; no ADS-B request made (single-worker coordination not confirmed) | read-only attempts to /api/kmkc-air, /api/kmci-air, /api/kc-rail returned HTTP 403 from available network; status therefore unknown this pass; no live observation claimed |

## Reproducible tests
From the reserve repository root, use the existing pinned Three module (or installed three@0.170.0):
```sh
THREE_MODULE_FILE=axiom0-casino/floor/three.module.js node school-simulators/build-i70-cdl-corridor-preview.mjs
cd dist-i70-cdl-preview
node --test school-simulators/i70-cdl-corridor.test.mjs school-simulators/immersive.test.mjs
python school-simulators/i70-cdl-corridor-browser.py
```
If the repository stores Three in node_modules rather than floor, omit THREE_MODULE_FILE. Browser test uses Playwright Python and installed Chromium (or CHROMIUM_EXECUTABLE). Local preview index presents both routes. Local HTTP serve preview (not a deployment) using python -m http.server. 
- 12 new corridor cases + 38 existing immersive tests = **50 passing, zero failures**. Six complete programmed routes averaged 123133 ticks and 2052.2167 virtual seconds (~34m12s); 489.74865 actual map miles traversed (checkpoint tolerances), four accepted stops each. Program used controlled input, not a person completing six sessions; no instructional or real-world skill accuracy validated. Observed peak joint angle single 16.915°, double/triple 8.209°; geometry constraint tests, not real stability validation.
- Browser: Chromium 158.0.8127.0, ANGLE Vulkan SwiftShader software, virtual AMD EPYC 9V74, desktop 1280×800 DPR1 and touch emulation 390×844 DPR1/reduced motion. Actual controls, short driving/braking, cab/chase, three configuration selections, 200 STL virtual fleet slots incl 199 parked, 24 KC slots, inspection and dispatch gate, pause freeze, export, no overflow, no-WebGL fallback. Desktop context recovery returns paused. Zero recorded page errors and external requests. No full long-duration human run, physical mobile device, actual listening, assistive technology or input-latency/memory test.
- Short software-rendered rAF samples during road driving: desktop 46 samples p50/p95/p99 = 33.3/66.8/100 ms, mobile emulation 106 samples = 16.7/16.8/16.8 ms. Not comparable actual hardware FPS; desktop software missed 16.7 ms target. Campus scene 193 draw calls and 287850 triangles; road desktop 35/9508, mobile 26/5672. These are diagnostics, not GPU benchmarks. Screenshots and raw tests: [evidence](evidence/i70-cdl-corridor-20261227/). Before baseline was the existing yard exercise without this dedicated two-campus trip; no comparable before screenshot for new scene.
- Live read-only smoke: /i70, /simulation-lab/, /truck-driving-school, /diesel and /health returned HTTP 200 in available check; /kc-3d, /truth-ave and /london from another network check returned 403, so no conclusion about real public outage. No live scene behavior was exercised or altered.

## Quality and compatibility checkpoint
0 = absent/failed; 1 = rough prototype; 2 = functional basic; 3 = polished and tested in scope; 4 = matched comparable industry evidence; 5 = exceeded comparable industry evidence; U = unverified. This is a new scene, not a change to the prior public experiences.
| Experience | Visual/material/geometry | Lighting/camera | Movement/input | UX | Performance/reliability | Compatibility/gap |
|---|---:|---:|---:|---:|---:|---|
| I-70 KC-origin / STL-origin lab (each) | 2 | 2 | 2 | 2 | 2 | preview only; need full-length manual route, accessible audio, more detailed terrain/town transitions and collision/weight validation |
| Existing yard, all rigs | U | U | U | U | U | 38 shared immersive tests pass, no visual claim |
| Ordinary I-70, Diesel, KC, Truth Ave, airport, rail, other worlds | U | U | U | U | U | not edited; shared production/full graphics regression unverified |
| Campus and trucking terminals | 2 | 2 | 1 | 2 | 2 | parked instancing and selected detailed vehicle; fictional businesses, not persistent economic actors |

Industry reference: SCS's released American Truck Simulator documents [trailer ownership and configuration](https://blog.scssoft.com/2018/08/update-132-appetizer-trailer-ownership.html) and [1.32 release](https://blog.scssoft.com/2018/09/ats-and-ets2-update-132.html). New preview below documented commercial gameplay scope (no freight economy, custom truck progression, full environment or validated driving model); fidelity/frame timing/input latency/memory/audio/device/network/recovery cross-title comparisons unverified because no comparable game/hardware run. No verified parity or outperforming claim. Benchmark next: user-session time, long trip failures, 1% low frame timings on actual hardware, visual detail, lane and contact reference tests.

## Standards applicability and remaining release gates
| Domain | Status | Next milestone |
|---|---|---|
| Multi-domain physics / OpenDRIVE, OpenSCENARIO, OpenCRG, Featherstone | partial route/constraint model; not a standards adapter or validated solver | acquisition of verified specification revisions and rights; reference articulated dynamics and road-surface tests |
| Spatial interchange WGS84/ENU, glTF, OpenUSD, 3D Tiles | partial offline WGS84 route; normalized miles and explicitly compressed coordinates, no surveyed campus location | reference geo/ENU error budget; real route interchange and geometry audit |
| Distributed state/time HLA/DIS/DDS | partial local fixed-tick; no network | typed state, replay/sequence tests; no shared backend edits |
| Synthetic sensing / ANARI / OSI / EMVA / PBRT | basic original meshes and renderer; no sensor validation | physically calibrated materials, camera and lights, render tests |
| Agents / navigation | not implemented, parked rigs only | bounded fictional student/trucking workflows, occupancy and campus navigation |
| Atmosphere / weather / ocean | not implemented, no live dependency | weather scenarios and explicit provenance; not maritime scope |
| VV&A / NASA-STD-7009 etc. | local repeatable code verification, user intent and limits documented; no independent validation/certification | independent domain/QA review and reference cases |
| Data-oriented hardware | partial instanced fleet, capped fixed ticks | actual-device profiling, resource lifecycle/GC and long-run measurements |

Release blockers: full build and Graphics/visual regression for shared site; explicit authorization under release freeze; approved coordinated school entrance after other drafts; actual hardware/accessibility/listening/full manual validation; source rights verification where applicable. No release, merge, direct Worker upload, or production configuration change. No measured student or revenue outcomes. New spend: $0.
