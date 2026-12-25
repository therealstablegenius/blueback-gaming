# Blueback Estates — original civilian airfield windsock (2026-12-25 CST)

**Verified scoped scene candidate; HOLD release.** The current main source uses a cone with its pointed tip against the mast and its only opening at the far end. This makes the simulated airfield wind indication visually backwards. The existing equine rig already has sculpted weighted limbs, analytical IK and seated rider/tack anchors; no competing horse rewrite in this rotation. Existing gait-ground contact remains queued. This pass corrects a separately verified physical appearance/aviation environment defect.

Inspected main `048e0efe28c12f9e0f44397cc4c965b160c1efc4`, staged from subsequent main `8a1fc8bf23d499cade5e9b4083cc56dedcdba394` after exact target-blob recheck. The gallery/router/build, AXIOM r170 asset pipeline, existing Estates scene and JetCore wind contract, branches, and open PRs were inspected. Graphics #149 courtyard lighting touches the same modules but not the wind cone. It retains the original b.tick line and inserts a subsequent courtyard.update call; any later integration must reconcile the adjacent line, never overwrite that branch. No changes to that branch, horse geometry, physical flight, collisions, terrain/GPS, saves, controls, audio, missions, credits, APIs or payment/settlement systems.

## Geometry, physical appearance & provenance

[FAA AC 150/5345-27F, 2021-12-15, §3.2.1–3.2.3](https://www.faa.gov/documentLibrary/media/Advisory_Circular/150-5345-27F-Wind-Cone.pdf#page=9) describes the tapered open fabric form, size 2 metric values (3.75 m long, 0.90 m throat), orange as an appropriate fabric color and full extension under 15 kt airflow. We used public factual dimensions and general form, not the PDF graphics, manufacturer geometry or official marks. Original procedural Blueback geometry only, generic private airstrip, not a certified windsock, real-world location claim, or navigation/weather instrument. Trailing opening diameter .26 m, stay and ring dimensions, approximate droop curve and cloth roughness are authored visual approximations. The mast (7 m) and its exact map position are unchanged.

| Probe | Parent | Candidate |
|---|---:|---:|
| Throat diameter at mast | 0 m (point) | 0.900 m |
| Open trailing diameter | 1.100 m | 0.260 m |
| Fabric centerline length | 3.400 m | 3.750 m (all 7 tested wind speeds) |
| Nonzero open ends | 1 | 2 |
| Visual compass mapping | fixed East, regardless of flight wind | downwind for all 4 cardinal directions |
| Swivel attachment | none | 1 metal throat hoop + one stay touching mast/hoop |
| At 0 / 8 / 15 kt (quiet) | no droop variation | tail −2.249 / −1.198 / 0.000 m relative to throat |

One indexed open cloth surface; no texture files, uniforms, image assets or new dependencies. High and medium/mobile share the same metric dimensions and pose. Cloth is orange nonmetallic, roughness .86 (original color retained); ring and stay metalness .72, roughness .43. The existing Three.js r170 PBR material and renderer are used; no claim of full AXIOM pipeline adoption. All geometry is local to each existing persistent estate, no extra collider or shadow pass, no imported GLB/compression required. Every pose fits a conservative 4.3 m bounding sphere. Reduced motion prevents flutter and unchanged position/normal uploads; yaw still represents simulated wind direction. The active JetCore's existing wind-from true-north angle/speed is used visually in flight, no change to physics or data. When not flying, the prior fixed easterly visual is replaced with JetCore's standard illustrative west-from 8 kt breeze (not live measured wind). No change to real KC weather service. This is a simple curve model, not CFD, bend calibration or weather prediction; at 15 kt the quiet pose is extended. Ordinary small flutter is bounded.

| Tier | Cloth vertices | Cloth tris | Total fixture prop tris (cloth/ring/stay) | Prop draws | Added texture bytes |
|---|---:|---:|---:|---:|---:|
| Parent all | 22 | 10 | 10 | 1 | 0 |
| Mobile/low | 60 | 100 | 252 | 3 | 0 |
| Medium/default | 98 | 168 | 368 | 3 | 0 |
| High/ultra | 180 | 320 | 592 | 3 | 0 |

## Executed evidence

Read-only older build `84577c8663c81e7eb4c09b8d7acffab0dad8fa25`; selected current main direct files match by Git hash:
- estate-world.js before 75c9514bed80f31083d5954d13816437c49f40be
- estates.js before 7f0468206c9bfa62d29fcfab3dac7d71d4efbf47
- estates-data.js a9d08d651c6325f8234cceb31fed95df009f043b
- jet-core.js 17deda42595264be36072aab1e2d4a7df6ac487d
- estate-equine.js c0c162abee8bd13468de725ccfa265805a70c79d
- estate-horses.js ba1d7fde8c9b1714234aed7b1d7f8040b154a304
- estate-house.js 72852d3d48897cdb79a5450cc72dfaf3db67a739
- source estates.html f1a21afd0c31a1ffba5ff6776453b4424b213d94 (build adds existing photo wiring).
- test-aero.mjs 9bcb77142d9dea867e5deb3b13c03d7e74f999ed. All repo modules not claimed exact.

Candidate and parent source syntax checked. Actual candidate module via copied exact source and existing matching three build: 4/4 Node groups (baseline source reconstruction proves the reverse cone; all three candidate tiers, two open loops and no nonmanifold edges, exact length and dimensions, four directions, wind range, attached hoop/stay, normal/bound checks and reduced motion). Existing 6/6 aero checks and nested casino 51/51 + local sandbox demo refused the tampered export on older checkout, no real accounts/network/payment. Not an exact whole-main build or full CI.

Paired software Chromium/SwiftShader scene fixture runs actual current `buildEstate(ESTATE.kc)` and actual visual tick, with external network and APIs blocked, deterministic random and identical mast-relative before/after cameras per viewport. Desktop 960×540 medium and mobile emulated touch 390×844 low, reduced motion both. Four sessions pass, zero page errors. User-like ArrowRight and touch tap move fixture camera (not player movement); wind tick passed cardinal direction; runway, parking, blockers, interaction locations, horse/fleet counts and camera matched parent in both profiles. Image review confirms correct narrow downstream shape and visible mast connection. The actual full Estates page was attempted three times: twice crashed on navigation and low/photoless retry reached initial deed/ground mode, but crashed during the first movement input, before candidate play. Cause unknown under constrained shared environment, not attributed to this change. No full-game play success or candidate full-game smoke is claimed.

| Pair | Scene draws | Scene tris | Median of 4 synchronous direct-render samples (software, gl.finish) |
|---|---:|---:|---:|
| Desktop medium | 7 → 9 | 1564 → 1922 | 3.25 → 1.85 ms |
| Touch low | 7 → 9 | 1564 → 1806 | 1.15 → 9.15 ms |

Tiny, noisy fixture samples with no compositor or full gameplay; mobile timing increased, requiring repeat warmed dense scene measurement before release. Not device FPS, hardware frame pacing, or a benchmark claim. Existing simpler art remains stylized; no photorealism assertion. See [raw fixture results](fixture-results.json).

![Before, desktop](before-desktop.jpg)
![After, desktop](after-desktop.jpg)
![Before, touch](before-touch.jpg)
![After, touch](after-touch.jpg)

Reproduce: copy matching built floor modules using symlinks into an isolated directory, copy exact parent estate-world.js as before-world.js and actual candidate estate-world.js into that directory; run `BB_MODULES=/path/to/modules node --test deploy/test-estate-wind-cone.mjs`. Use a local built dist-casino containing matching direct modules, set BB_WORK to a directory containing before-world.js, after-world.js, before-estates.js, after-estates.js; run `BB_DIST=/path/dist-casino BB_WORK=/path/work CHROMIUM=/path/chrome python deploy/test-estate-wind-fixture.py`. Whole-page retry script included separately; it has not passed. Full exact build/CI, natural stable and flight control play, physical phones, dense scenes/GPU, audio listening, high-tier browser inspection, all four estates and courtyard candidate reconciliation still HOLD.

## Aerospace SDK acquisition evaluation: JSBSim 1.3.3 (candidate only)

Official [release v1.3.3](https://github.com/JSBSim-Team/jsbsim/releases/tag/v1.3.3), pinned commit [66f7fafc07fe13e7ede9db20873030fed2881713](https://github.com/JSBSim-Team/jsbsim/commit/66f7fafc07fe13e7ede9db20873030fed2881713). Exact [COPYING](https://github.com/JSBSim-Team/jsbsim/blob/66f7fafc07fe13e7ede9db20873030fed2881713/COPYING) blob 3394995abc5463238286bc53ce7608839b5d0ba7 is LGPL v2.1; upstream README declares LGPL 2.1 library and a separate MIT Unreal example. The reviewed standard atmosphere source/header themselves say LGPL version 2 or later (explicit per-file notice). Pin separately and treat as LGPL-2.1-or-later-compatible only once full licensing inventory is verified; do not assume the entire repo has one SPDX expression. Atmosphere files blobs db068ce060efcbdbb61be2d6f2ee8a91b4da6044 / bfcaaba482590a9907a56f3e52a5f4fb2bb810b4, source read for assessment only. CMake v1.3.3 metadata (a320cdbeb0a5011f073ac481b7a209e79dd7bc88) supports C++17/native and optional bindings, system/bundled Expat, optional Python/Cython, documentation/testing tools. Source imports project's FGFDMExec, logging, model and table code; not a standalone browser JS module. LGPL compliance for redistribution (notices/license, covered source and ability to modify/relink as applicable) and per-file/third-party data/license/security audit still needed. Do not redistribute aircraft model datasets or marks by inference. No JSBSim code integrated or compiled; no SDK benchmark, WAsm/browser/CSP or device support verified. Native reference oracle for **civilian** sim environment/flight validation first; no weapon or targeting systems. Current JetCore should remain untouched pending separate opt-in SDK adapter, SI/unit and axis parity tests, dependency lock, actual license compliance review and verified browser/mobile cost. [NASA NESC 2015 open check-case directory](https://nescacademy.nasa.gov/flightsim/2015) includes atmospheric and orbital reference datasets, e.g. civilian mathematical spheroids and cylinders; source terms per archive not yet cleared, no assets downloaded. No SpaceX proprietary assets, no asset spending, zero external aerospace code imported/redistributed this pass. Prior Q32.32 sign defects and other SDK evaluations remain queued.

Next rotation: HEAVELL: THE VEIL (existing 36-chapter game plus staged side trials), then oldest unvisited game. Return to Estates horse contact with measured support and rig parity after full-scene harness is available. Dedicated THE DON remains head 3c733e5f91278e55f8f64594b7575380b902d237: 29/230 recorded cues, 201 remaining. No merge or deployment.
