# St. Louis commercial driver school — dev-kit cab reserve

Based solely on draft #294's head 1c1bd80f9f81eb12ad4fd623cc2d9aa338b71dff. The St. Louis-origin training course now chooses the original user-supplied concept dev-kit cab at dispatch. KC retains the prior cab default; either origin can select the old cab, the new one, or chase. No school fleet, route, checkpoint/ground dynamics, map, existing original asset, game, backend, or release workflow is removed or transferred. Parent branch remains unchanged. All additions are reserve-only. No new paid asset or dependency; Three r170 is existing pinned repo dependency.

Implemented named procedural shell, wheel, cluster, navigation screen, 3 developer monitors (schematic perception, telemetry, trailer articulation), transparent simulated HUD and two actually rendered rear scene mirrors. The mirror render targets match mirror aspect (160×224), alternate to bound render cost, and do not render the cockpit recursively; desktop and lower-power cadence at most ~5.9/3.8 total refreshes/sec, each mirror half that. Drag-look and reset, keyboard/touch existing driving, mobile FOV and original controls preserved. The 10 Hz simulated ticks drive bounded 60-entry telemetry history using speed, steering, acceleration derived from samples, lane/mile/articulation and train length. No random pseudo-CAN data, actual lidar/radar object detection, real air-brake pressure, sensor calibration, OEM dimensions, physical player location, live transport feed, or external browser request. Readable HTML readouts remain available. No audio change. Reusable named group; GLB/USD export of dynamic screens/render targets not implemented. Standalone index.html via local server, uses same asset, schematic test drive.

## Evidence
Run isolated builder from repository root:
```sh
THREE_MODULE_FILE=axiom0-casino/floor/three.module.js node school-simulators/build-i70-cdl-corridor-preview.mjs
cd dist-i70-cdl-preview
node --test school-simulators/cab-devkit.test.mjs school-simulators/i70-cdl-corridor.test.mjs school-simulators/immersive.test.mjs
python school-simulators/cab-devkit-browser.py
python school-simulators/i70-cdl-corridor-browser.py
```
Use existing installed Three r170 if floor module absent; Python Playwright and Chromium executable required. Serve dist-i70-cdl-preview locally. 53/53 Node tests: 3 new telemetry cases, 12 corridor and 38 prior immersive. Both desktop + touch mobile emulated browser dev-kit and standalone cases passed; 200 roster, all three configuration selectors, default new cab, original cab/chase, mirror refresh, throttle/brake, pause frozen, no overflow or external request. Old corridor regression passed both profiles + no-WebGL, including context recovery, local export and short movement. Whole round-trip results are prior scripted tests, not human manual completion. Browser software SwiftShader Chromium 158, desktop 1280×800 DPR1/mobile 390×844 DPR1 (emulated), reduced motion on mobile. Software frame-pacing is below target on desktop; no real-device FPS/latency or certified vehicle physics claim. The rendered visual is basic prototype, not high-fidelity commercial-quality cab. Mirrors schematic not calibrated.

- [Screenshots and raw test evidence](evidence/stl-cab-devkit-20261227/)
- Before baseline is original cab still selectable. Existing 200 STL / 24 KC virtual roster unchanged.

## Map coordination
Read-only comparison of reserve/missouri-living-map-125k-20261227 to main (head 197af955... observed) returned diverged, two ahead and three behind at inspection. Its [implementation notes](https://github.com/therealstablegenius/blueback-gaming/blob/reserve/missouri-living-map-125k-20261227/docs/missouri-living-map-reserve.md) explicitly describe same map extension through all existing I-70 samples, 75k fictional STL profiles, original KC IDs retained, and 62 reported tests, but physical browser/cross-state drive, full production checks, real geo inventory and docking pending. No asset copied out or map branch changed; actual terminal access roads and cross-world docking are deferred for map owner's validation. No claim that the map expansion is live.

Full shared build and graphics regression, real-device performance, accessibility and user release authorization remain gates. The exact isolated school release workflow deploys on its specific release branch only; no workflow changes or production publishing in this child of #294.
