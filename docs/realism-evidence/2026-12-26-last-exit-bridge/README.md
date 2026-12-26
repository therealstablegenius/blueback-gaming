# The Last Exit — schematic river bridge deck and railing contact

**Isolated verified visual candidate; release HOLD.** Baseline `b15a4ca9d784cc772e479f6e5b146bfc7702b6ef`, source blob `ffdbe012ce07f32e52d3a1de39c7182a4f4dd51e`, branch `realism/last-exit-bridge-contact-20261226-0547`. Rechecked main, all 59 universe doors, the prior realism ledger, 62 open PRs and relevant branch searches. Inspected AXIOM renderer/asset manifest and existing Three r170 pipeline before choosing this local visual repair; importing the shared I-70 GLB/loader would change the Last Exit's deliberately schematic geometry without established compatibility. No overlapping Last Exit branch/PR identified, no competing THE DON edits.

## Defect and design

The two old tangent-straight 70 m barriers deviate from the road's actual 6 m piecewise-linear centreline. Rails and posts sit outside the road ribbon without an authored deck. Keep the existing 14.8 m roadway, river, label, lighting, seven posts each side and rail offsets/material; add a closed 16.6 m wide original concrete deck (0.9 m shoulder each side), with deck top 12 mm below the road and continuous bent closed rails seated on it. Both use the same globally snapped road grid as layRoad rather than a tangent approximation. Counter-rotate the bridge child so water and sign retain their original transform. Only when recycled to a new crossing or curvature does it rebuild the two static meshes; it disposes the old geometry. No new texture, shared asset, change to collision/physics, game logic, vehicle, music, narration, mission/save controls or production service.

Consulted [FHWA PDDM section 8.5.3.4](https://highways.dot.gov/sites/fhwa.dot.gov/files/Chapter_08.pdf#page=41) for the general factual principle of barriers supported by a deck. Original dimensions are fictional scenery, not a standard, real bridge reconstruction, structural validation, safety engineering or road GPS advice. No external geometry/textures or protected drawings copied. [Provenance](asset-provenance.json).

## Paired evidence

The tests load the actual source sections for road position geometry and its terrain/crossing constructor, using unchanged pinned Three r170. Raycast actual transformed meshes at 0.5 m intervals, each side, ±33 m around 6 recycled crossing centers (-2500 through 5500 m), across 8 distinct authored curvatures. Independent road-center interpolation is taken from actual road vertex buffers. The expected gameplay-art shoulder clearance is 0.150–0.225 m (different rail and post widths); this is not a highway standard. Tolerance 10 μm accommodates Float32. Downward support rays test the added deck at the 7.8 m rail center offset; former unsupported parts are not claims of structural strength. Baseline 12 missing rail hits excluded from its support probe count.

| Geometry / contact metric | Before | After |
|---|---:|---:|
| Clearance failures (includes missed rail) | 10,620 / 12,768 | 0 / 12,768 |
| Missing rail hits | 12 | 0 |
| Actual hit clearance min–max (m) | 0.0500–0.6757 | 0.1500–0.2250 |
| Deck surface contact hits | 0 / 12,756 | 12,768 / 12,768 |
| Rail + added deck mesh objects per river | 16 | 2 |
| Rail + added deck triangles per river | 192 | 484–508 |
| New texture maps | 0 | 0 |

Positive non-degenerate triangle areas and finite unit normals for all candidate samples; cached geometry stays identical across in-band frames, both buffers disposed after changes; terrain hide/reappear, identical road arrays, water/sign transforms and unchanged source outside bridge section verified. Existing two crossing objects retained. Same small geometry budget for desktop/mobile; max simultaneous 1,016 tris vs 384 before, four bridge mesh objects vs 32. These are object/triangle counts, not measured GPU draw calls/FPS. No three distinct quality tiers, LOD, streaming or physical vehicle/deck collision changes claimed.

### Executed
- [Paired CPU groups](contact.log) **3/3**; [raw metrics](metrics.json).
- [Existing baseline](baseline-rules.log) and [candidate](candidate-rules.log) Gate70 rules suite **20/20 each**, including 27 city missions, 24 highway legs and house/side-quest simulations as exercised in the existing suite; syntax check.
- **4/4 actual source-page browser sessions** with Chromium 158.0.8127.0 + ANGLE SwiftShader: 960×600 desktop keyboard and 390×844 touch-emulated CDP gas/right steering on both source revisions. Click actual first mission and start, test gas + right steer, identical simulated longitudinal/lateral/speed state, pause (keyboard), move local debug simulation player to 660 m, advance identical seeded camera ticks, capture, resume and return to menu. No page errors or missing source module requests. The capture position is an explicitly controlled debug scene, not a completed drive; the screenshot is actual game renderer output, not a mock. CSP blocked requested hide stylesheet, so identical overlays remain. No actual listening, no physical device, no long continuous mission or full route browser completion.
  - Desktop: [before](baseline-desktop.png) · [after](candidate-desktop.png)
  - Touch: [before](baseline-touch.png) · [after](candidate-touch.png)
  - [Browser results](browser-results.json) / [log](browser.log).

Mobile title/objective overlap and controls overlay on the paused screenshot were seen in baseline and candidate; river trees remain in water. No attempt to fix unrelated HUD, prop placement or character geometry in this milestone.

### Reproduce
From candidate branch checkout root with existing pinned Three r170 installed:
```sh
D=docs/realism-evidence/2026-12-26-last-exit-bridge
node --test "$D/bridge.test.mjs"
node --test test-gate70.mjs
```
Fetch the baseline ancestor if checkout is shallow, or set BASELINE_SOURCE to its exact source file. THREE_MODULE and EVIDENCE_DIR are optional. Browser script expects a scratch root containing baseline/ and candidate/ directories, each an exact source copy of `axiom0-casino/floor/{gate70.html,gate70.css,gate70.js,gate70-core.js,gps-mapper.js,gate70-farm.js,motor-pool.js,i70-fleet.js,i70-bike.js,i70-vehicle.js,i70-car.js,i70-light.js}` plus the exact existing r170 ES module as three.module.js, and evidence/ for output. Run with Python Playwright and CHROMIUM pointing to a working local binary:
```sh
cd /path/to/scratch-root
CHROMIUM=/path/to/chromium python /path/to/repo/"$D/browser.py"
```
No full root build/CI, dense-scene timing, GPU/physical mobile, continuous complete route, accessible-assistive-tech or physical audio verification performed. Release gate remains closed.

## Civilian aerospace code acquisition review

NASA [GMAT R2026a software catalog](https://software.nasa.gov/software/GSC-19640-1) and [official tagged release](https://github.com/nasa/GMAT/releases/tag/R2026a) checked. Exact tag commit `08c2a2aae0b5fed077b2e7b4fda992ff54386c60`; root [License.txt](https://github.com/nasa/GMAT/blob/08c2a2aae0b5fed077b2e7b4fda992ff54386c60/License.txt) and [application README](https://github.com/nasa/GMAT/blob/08c2a2aae0b5fed077b2e7b4fda992ff54386c60/application/README.txt) confirm Apache-2.0. Pinned `CMakeLists.txt` identifies native C++17 preferred, CMake 3.19+, wxWidgets 3.2.9; application credits list SOFA, SPICE, Xerces, Boost, f2c, OpenFramesInterface and atmospheric models, among others. Separate dependencies, bundled planetary imagery and notices must be reviewed individually; root license is not blanket copyright/trademark or data permission. Retain license, notices, modification indication and attribution obligations (SPDX Apache-2.0), no endorsement. Native application unsuitable for direct browser bundle; promising offline validation reference for educational civilian ephemerides/mission planning, not an off-the-shelf Blueback SDK. Security scan, full dependencies, source integrity checksums, reference cases, native build, browser adapter performance remain open. No source/model/data imported, no acquisition of SpaceX-specific materials or spending. Previous Astronomy Engine and NASA Trick candidate reviews retained in prior ledgers.

[Portfolio rotation ledger](coverage.md). The isolated Don branch is unchanged; earlier 29/230 approved recordings and their timing evidence retained, 201 remain.
