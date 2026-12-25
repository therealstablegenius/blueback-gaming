# Howard Mall — metric mezzanine balustrade (development candidate; HOLD)

Date: December 25, 2026 CST. Exact parent `225089555be863f1907f21e2eca3c14a0fb3566c`. Branch: `realism/mall-mezzanine-20261225-1447`. The only game-source change is `axiom0-casino/floor/howard-mall.js`; parent blob `b706756470587c0ddee18a34686273a5ff46adfd`. No shared engine, crowd, mission, dialogue, floor plan, collision, audio, campaign, input, interface or transaction changes. Prior Mall graphics branches inspected: 1850 and desktop 0847 are ancestors of main; the 0747 grounding branch is one divergent commit in Mall/ shared Crowd (do not combine without its gate). This candidate addresses a separate static architecture issue. The isolated THE DON remains at `3c733e5f91278e55f8f64594b7575380b902d237` (29/230 original recordings reconciled in earlier work; 201 outstanding). No deploy or main merge.

## Verified defect and original asset

The fictional mall's elevated decorative mezzanine has 100 slab boxes, top y=4.40 m, inner edge |x|=5.85 m. Earlier 50 brass top rails and 350 little posts sit entirely inward of that edge, leaving a gap from the slab; top edge only y=5.005 m (0.605 m above the slab). Each side extends four metres past the near end and stops four metres short of the far end. The floating rails are also visually discontinuous. This is an artistic environmental correction: not a statement about an existing building or safety/compliance engineering. The upper facade is visual; no new walkable floors or physical colliders.

Use an authored opaque stone infill and brass cap, no external images or geometry. Original procedural BoxGeometry, x=±5.92 m, per authored 8 m bay. Solid panel width 0.14 m, y=4.915 m, height 1.03 m; brass cap width 0.18 m, y=5.465 m, height 0.07 m. Both fully seat on or above the slab with no panel-cap gap. Exactly contiguous length 400 m on each side; same existing recycled building geometry for all four levels. Scale reference only: [29 CFR 1910.29(b)(1)–(2)](https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.29) describes typical workplace guardrail height of 1.07 m ±0.08 m and permitted solid intermediate panels. Original fictional shape, not building-code certification; no artwork copied.

Asset provenance: authored Blueback code, no third-party downloads, no texture files, existing MeshStandardMaterial stone color 0xc8c1b2 roughness .83, dielectric metalness 0; existing brass color 0xb99352 roughness .42 metalness .30 (artistic uncalibrated parameters). Existing illumination and story fog retained. No extra texture memory, UV/normal/displacement maps or asset fetch, no transparent glass sorting. Shared 12-triangle cube instance buffer, same paired low/coarse and desktop static geometry. Existing 32m bins and culling, shelf detail LOD and shopper distance tiers retained. No separate asset loader required: AXIOM source modules and asset manifest (seven tiered assets; Three 0.170.0) inspected; this game uses direct Three via walk-kit, so replacing it with a new loader or renderer would be out of scope. Low/medium/high share a bounded guard geometry; only coarse/default desktop paths actually inspected.

## Measured geometry and image evidence

Node 24 actual game construction from exact source with stubbed browser/canvas drawing and walker, pinned Three r170, original `boxes()` and `cellBoxes()` functions unchanged. The CPU probe enumerates full instanceMatrix capacity (including culled details), and compares sorted unchanged box transforms, materials and stock instance colors. Rounds measured float32 transform components to 1e-5 m; exact zero values below refer to this diagnostic resolution. It does not simulate structural loads or claim compliance.

| Metric, one reusable floor | Before | After |
|---|---:|---:|
| Guard top height above slab | 0.605 m | 1.100 m |
| Uncovered length, both 400m sides | 8 m | 0 m |
| Guard pieces entirely beyond slab inner edge | 400 | 0 |
| Full-height solid panels | 0 | 100 |
| Top rails/caps | 50 | 100 |
| Guard box instances | 400 | 200 |
| Guard triangles | 4,800 | 2,400 |
| Existing slab instances | 100 | 100 |
| Other instanced boxes (desktop/touch) | 8,000/6,600 | 8,000/6,600 |
| Maximum measured panel-to-slab and panel-to-cap gap | n/a | 0 m |
| New downloads or textures | 0 | 0 |

All non-guard box hashes equal by tier; see geometry-summary.json. Four architecture-only identical-camera actual software-WebGL captures using the extracted original instance transforms and materials (near entrance, 24m segment upper architecture; simplified untextured floor/roof, no characters, stock, signs, ad or full scene). Same Three r170, matching camera (0,1.7,-8), yaw -.48, pitch .30; 480×360 default desktop / 320×480 touch. The rails no longer float away from the balcony. These are **isolated architecture diagnostics**, not actual full game screenshots. Desktop 9→9 fixture draws, 1,288→1,096 triangles; touch 9→9 draws, 1,072→880 triangles. No measured full-scene draw count or FPS.

| Before | After |
|---|---|
| ![Desktop parent](fixture-parent-desktop.jpg) | ![Desktop candidate](fixture-candidate-desktop.jpg) |
| ![Touch parent](fixture-parent-touch.jpg) | ![Touch candidate](fixture-candidate-touch.jpg) |

## Actual executed checks

- Syntax check of modified Mall module passed. Exact GitHub source blobs checked against SHA-1. Pinned npm cache Three 0.170.0 archive integrity SHA512-FQK+LEpYc0fBD+J8g6oSEyyNzjp+Q7Ks1C568WWaoMRLW+TkNNWmenWeGgJjV105Gd+p/2ql1ZcjYvNiPZBhuQ==.
- CPU paired geometry checks **2/2**, covering both desktop and low/coarse modes: full length/cap height, all 100 slab bounds, no support overhang/errors, all non-guard instances preserved.
- Existing test-universe.mjs scoped `--test-name-pattern='one employee|mall can always'` **2/2 per revision**. Includes one employee visibility and standing, all 400 store accesses, all nine receipt kinds, $3.69 total, final unit and both logic constraints. No full gallery test or other suite executed.
- Chromium 158.0.8127.0 architecture-only WebGL fixture **4/4**. Paired images visually inspected. No added packages in game, no frame-time benchmark.
- Actual local Mall page browser checks **4/4** parent/candidate compact desktop keyboard and CDP emulated touch. Explicit quality=low, kit=off, reduced motion, campaign pack replaced by an off response in test only, pointer lock stubbed, manual rAF and existing W.hold=true to suppress rendering; original frame callback, buttons and movement rules run. Start, mute via game switch, W or real touch pad forward movement z 2.5→1.24 m, release stops, elevator to level 2, receipt panel open and close, zero page/failed-request errors. No clerk receipt collected via UI; receipt rules separately tested in Node. These are controlled input checks, not continuous full 3D playability. See input-results.json and mall_guard_input.py.
- Full page baseline default desktop renderer crashed before completing pair on multiple attempts; explicit-low baseline reached movement/elevator then crashed at actual scene render. A separate held-render attempt reached the UI before crashing at extra scene probing; shorter four paired sessions passed. Cause not attributed to a particular game or engine. Workspace full, scoped lab isolated in a temporary filesystem; full checkout, root build, CI, full-game render, physical mobile/GPU, dense-scene frame timing and audible playback not executed. No claim of release readiness. Re-run full build and existing visual, engine, root and release gates plus continuous desktop/touch play and audio on a real device before any merge/deploy.

## Reproduce

In a disposable pair `parent` / `candidate`, copy the exact baseline/candidate floor source and root package plus original public/media/dealer-howard.jpg to media/dealer-howard.jpg, pinned root Three module (build/three.module.js) to floor directory as three.module.js. Use Node 24 and Chromium via Python Playwright, set CHROMIUM to a valid executable. Ensure evidence/ exists in the paired root. Run `node mall_guard_geometry.mjs /path/to/pair`, `python mall_guard_fixture.py /path/to/pair`, `python mall_guard_input.py /path/to/pair`. Full npm repository build is recommended for final release tests. The probe does not alter game source and temporary renderer, campaign offline and DOM mocks are diagnostic only, never ship as gameplay.

## Aerospace source review and current engine gate

NASA/JPL NAIF [SPICE Toolkit N0067](https://naif.jpl.nasa.gov/naif/toolkit), 2022-01-03, and [NAIF rules](https://naif.jpl.nasa.gov/naif/rules.html) reviewed as a civilian ephemeris/reference-frame and planetary visualization candidate. Custom NAIF terms, not an asserted SPDX open-source license: LicenseRef-NAIF-SPICE (provisional identifier, do not claim OSI approval). Commercial tools may incorporate relevant modules subject to terms; redistributing the unmodified Toolkit as a mirror requires written clearance. Acknowledgment encouraged; modifications should be identified, third-party kernels have individual terms, no endorsement. This is a terms/source-catalog review only; no toolkit files, kernels, SpaceX assets or source copied. Native toolkit platform and WebAssembly/browser packaging/CSP, exact binary hash, dependencies, security, kernel provenance and numerical checks pending. Do not import or redistribute until those gates pass. Other spaceflight candidates in prior ledger remain on hold.

Latest main `engine/axiom/src/fixedpoint.js` blob `03f69d6795259a5f4741ec059d6dd918d878733e` examined and hash verified. Signed multiply and division for (-3,+3)×(-2,+2) now **4/4 pass** (previous 3 failing sign combinations), but 721 angular samples (-360° to +360°, integer degrees) give max abs sine/cos error **0.524043909**. cosApprox(π/2)=0.5240439086, expected 0. This is materially inaccurate for a civilian attitude vector; do not integrate as a validated aerospace protocol. Flag engine owner; do not compete with today's two aerospace commits. No code imported, no physical performance or actual-spaceflight claims.

Next: Infinite Queen (independent character/asset defect), then Paseo and oldest unvisited titles; continue dedicated DON narration reconciliation only on its existing isolated branch, and Mall gait after coordination. Prior branches remain held.
