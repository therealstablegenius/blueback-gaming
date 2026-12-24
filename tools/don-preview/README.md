# THE DON • Vehicle Operations

## Play offline

Open **the-don-complete.html** in a desktop browser with WebGL 2 enabled, then choose **Start operation**. The HTML includes its own rendering engine, models, sounds driven by browser APIs, course and interface. You can move the file by itself. No account, server, install or network connection is needed to play. A mail or files app may only show a static attachment preview. Open the downloaded file in the browser.

The fictional escort pilot and crew are original procedural characters. This is an arcade course. There is no real navigation, flight training, physical location, live radio feed or connection to the campaign save.

| Control | Action |
| --- | --- |
| 1 / 2 / 3 | Transform into aircraft, submersible or rover |
| A / D or left / right | Steer across the tunnel |
| W / S or up / down | Climb or descend in air or water |
| + / − | Adjust power in steps of 10 percentage points |
| C or standard gamepad Y / Triangle | Toggle chase and cockpit views |
| L or X | Switch both headlights |
| M | Switch between Fly with The Don and Play as The Don |
| V | Toggle radio sound and speech. Text callouts stay on. |
| R | Use the rescue beacon to return to the next approach |
| Esc or P | Pause or resume |
| Reset | Return to the hangar and clear this run |

Touch controls appear on touch screens during a run. Use the arrows and the two power buttons. A standard gamepad uses its left stick for steering and pitch, shoulder buttons for power, X / Square for lights, B / Circle for rescue and Menu to start or pause. Center the stick and release the buttons after connecting. Support depends on the browser. Focus loss pauses the run. Reduced motion disables formation sway, bank effects and ring rotation.

## Course and scoring

Fly through the eight rings in order. The first ring is 48 m beyond the course origin and the remaining rings are 52 m apart. The vehicle starts 8 m behind the origin. The launch lane limits sideways movement near the crew. The aircraft and sub gain height automatically on launch. Gate guidance shows the next distance and the correction to make.

A ring has a 9 m radius. The center of the vehicle must cross the ring plane inside that radius. The rover uses a fixed lane height of 6.5 m for gate checks so it can drive through every arch. Each clear awards 100 points plus up to 50 for accuracy. A miss costs 25 points, with a floor of zero, and rewinds that approach. The timer continues. Crossing the same gate twice cannot score twice.

Reserve falls above 75% power and recharges at or below that setting. At empty reserve, available thrust is limited to 25%. Rescue returns you to a centered approach 30 m from the next gate with up to 45 reserve points restored and power set to 50%. Any rescue gives rank B.

| Rank | Maximum active time | Minimum reserve |
| --- | ---: | ---: |
| S+ | 38.25 s | 50% |
| S | 45 s | 30% |
| A | 56.25 s | 15% |
| B | Any completed run | 0% |

The final card uses the role and vehicle at the finish. Fastest times are stored by role on the current browser when available. Local file storage policies vary. The game keeps session records if storage is blocked. The rank card downloads as a 1200 × 630 PNG. Copy score offers a text fallback if clipboard access is blocked. Share on X opens a draft only when selected and requires internet access. Speech uses an installed English voice if one is available. The radio opening sound uses the Web Audio API after a user gesture.

## Rebuild and integrate

From a checkout with the repository dependencies installed, run `node tools/don-preview/build.mjs`. The output is in `dist/don-preview/`. The HTML is a classic inline script bundle with no engine download or external runtime imports. The downloadable kit also includes the requested preview filename as a copy of the complete eight-gate build.

For development, use the separate `DonWorldModules.js` ES module from the kit. It includes Three.js r170 and exposes the same instance as `THREE`. Import it over HTTP or HTTPS. Keep the codecs directory alongside the hosting page, or pass explicit decoder and transcoder directory URLs ending in a slash. External compressed assets need a host policy that supports the relevant WebAssembly and decoder workers. The standalone course uses procedural geometry exclusively.

```js
import {THREE, createFullScaleAssetLoader, createTransformingCraft,
  HumanScaleHangarScene, HumanScaleCameraRig, CameraToggleController,
  WingmanFormationController, CaveSectorGenerator} from './DonWorldModules.js';

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, 16/9, .1, 2500);
const vehicle = createTransformingCraft();
scene.add(vehicle.mesh);
vehicle.mesh.position.set(0, 1.35, 8);
const bay = new HumanScaleHangarScene(scene);
const sector = new CaveSectorGenerator(scene, {
  startZ:48, segmentCount:8, spacing:52, amplitude:11, centerY:6.5, rise:2.5
});
const formation = new WingmanFormationController(scene);
const rig = new HumanScaleCameraRig(camera);
const views = new CameraToggleController(rig, '#btn-view');
const lamps = CaveSectorGenerator.attachVehicleHeadlights(vehicle.mesh);
formation.setEnabled(true);
function update(dt, domain, next, speed, steer, pitch, lights, paceRatio) {
  views.pollGamepad();
  vehicle.setDomain(domain);
  vehicle.update(dt, speed, steer, pitch);
  vehicle.pilot.mesh.visible = rig.mode !== 'cockpit';
  bay.setVisible(vehicle.mesh.position.z > -54);
  lamps.setLightsOn(lights);
  sector.update(dt);
  formation.update(vehicle.mesh, sector.checkpoints[next]?.position, dt);
  rig.update(vehicle.mesh, domain, dt, paceRatio);
}
```

Use metres with +Y up and −Z forward. The host owns the render loop, movement, lighting, resizing and teardown. Dispose controls and any asset loader on exit. For a model use `const loader = createFullScaleAssetLoader(renderer)` followed by `await loader.loadMetricAsset(url, {axis:'z', targetMeters:11})`. Call `loader.dispose()` after use. The default axis is Y and default height is 1.82 m. Grounding aligns the lower Y bound to zero.

The Blueback branch uses the existing shared Three.js build. It keeps the existing five-gate game, original controls and fleet, and limits the new formation to allied aerial vehicles. The portable loader includes Draco, Meshopt and KTX2. The shared live-site adapter uses Blueback's existing glTF loader by default and accepts injected codecs. The standalone course's eight gates, transform rules, radio and ranking do not change campaign rules.

## Reproduce the checks

1. Run `npm run build:casino`. In a disposable checkout stage the built three.module.js and game-input.js under public/casino-floor as in the existing THE DON release workflow, then run `node --test the-don-tests/*.test.mjs`. Remove only those staged copies before rebuilding the site.
2. Run `node tools/don-preview/build.mjs`. With Playwright for Python and Chromium installed, run `python tools/don-preview/offline_test.py`. Set CHROMIUM_EXECUTABLE to an alternate Chromium executable if needed. This tests the local HTML with networking disabled, simulated gamepad input and an accelerated clock. The share and clipboard checks are intercepted locally.
3. For real-world validation use a physical phone and a hardware GPU. Test an installed English voice, device audio, controller connection and reconnection, frame pacing, clipboard permission and actual file download. The automated suite cannot establish physical performance or listening quality.

## Provenance

The procedural characters, hangar, vehicles, cave geometry, radio dialogue and scoring adapt the supplied design and code for this original Blueback experience. No external game art, recordings or music are included. Three.js r170 is MIT licensed. The engine license is embedded in the generated files. Optional codecs are the versions distributed with the pinned Three.js dependency. The kit includes their notices.
