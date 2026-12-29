# Construction studio — align visible solid envelope with virtual interlock
**2026-12-29, 03:47 CST · reserve only · no merge/deployment.** Exact parent [draft #382](https://github.com/therealstablegenius/blueback-gaming/pull/382) `d6c3f7632f22d56a7cc3fcdf3a79b8159b4c0831`, stack on its reserve branch only. Main inspected at `0de1b22e08a82f660b7c8807d7bea73c56a80009`; independent school release `194eb8022aa24a0db9316f13481be3345e9e14d1`; CDL roster `ed32a26704756eaf04a8c0181f5171a1bb3039cf`. Parent unchanged; compared exact workflow paths to previously audited main and school (2 and 39 changed files, zero workflow changes). Main push Cloudflare run 52480661873 succeeded, Azure 52480661885 failed; direct public homepage retrieval unavailable in this session. Do not interpret as website outage. Full current shared graphics and build not verified here.
 
## Scope / verification
Independent construction specialist reproduced mismatch using exact parent core. Parent virtual trolley half-length is .45 model m, but solid pod housing ends .4825, fascia .510 and lens .526, i.e. 76 mm forward of its authored collision envelope. Symbolic cyan line is not a solid. Actual original barrier has longitudinal AABB .66..1.14 after rotation/scaling. Its inset orange body and central stripe overlap the lens in height/width; AABB is a deliberately conservative longitudinal model, not a full mesh/mesh contact solver. At 60 Hz the visual solid forward face underreports obstruction by 76 mm.
 
Refactor original geometry into `construction-rig.js`; same materials, wheels, axles, deck, original scaffold/crate/sign/barrier, lighting, camera and UI. Sensor assembly and symbolic beam move inward .076 model m; solid lens ends at .45 and no solid element protrudes beyond model half-length. Separate solid group from symbolic beam without changing animation, sensor data, control, or physics. No normal game behavior, content, credentials, external feed, audio, payment, auth, or school deployment edits. Wheel geometry retains its prior nominal .09 m rail-top tangent at resting orientation; faceted cylinders are not continuously rolling-contact validated.
 
| Virtual step | Parent reported gap | Parent conservative solid clearance | Candidate analytical clearance |
|---|---:|---:|---:|
| 1/60 s | .2111904762 | .1351904762 | .2111904762 |
| 1/120 s | .2111904762 | .1351904762 | .2111904762 |
| .013 s | .2148571429 | .1388571429 | .2148571429 |
 
All units invented model metres; analytical values from exact core replay in V8, independent source-dimension computation, no real measurements/physical equipment claims. Required margin is .20 model m. Original core file unmodified. All 20 exact inherited callbacks passed in JS isolate with small assertion and clone adapter (not native Node); first attempt lacked structuredClone, repeat used recursive data-only clone incl NaN. Direct source-derived sensor extents tested .4065/.434/.450. Native Three exact geometry tests: solid+symbolic separation, 201 transformed poses, four wheel tangents, three step sizes, nominal record. Browser test computes actual rendered cart and original barrier world bounds with `Box3` using disposable local-only module instrumentation (no global debugging hook). Parent and candidate same preview except parent room source restored from exact parent; candidate rig module unreferenced by parent. Paired screenshots at same virtual barrier stop with separate nominal/sensor/dropout/blur/context-loss tests. Actual native/browser status at commit: **pending**, PR CI comment records exact-head result. 
   
```sh
npm install --no-audit --no-fund
node --test school-simulators/construction-rig.test.mjs school-simulators/construction-room.test.mjs
node --test school-simulators/*.test.mjs institute/test/*.test.mjs
node school-simulators/build.mjs
mkdir -p parent382
cp -a dist-school-preview parent382/dist-school-preview
git show d6c3f7632f22d56a7cc3fcdf3a79b8159b4c0831:school-simulators/construction/construction-room.js > parent382/dist-school-preview/casino-floor/construction-room.js
python school-simulators/construction-rig-browser.py
```
Browser script requires Playwright 1.55.0 and Chromium; test instruments only disposable previews. Exact workflow limited to pull_request on reserve parent and exact head branch, contents read; no push, secrets, deployments, cloud service calls. No added dependency in shipped room. Source: existing Blueback author-created procedural geometry; no purchased or proprietary external assets. Existing pinned Three r170 MIT. [Box3 official world-bounds API](https://threejs.org/docs/pages/Box3.html), [r170 license](https://raw.githubusercontent.com/mrdoob/three.js/r170/LICENSE), [NASA-STD-7009B Change 1](https://standards.nasa.gov/standard/NASA/NASA-STD-7009) (public 2024-03-05 revision; credibility approach only). Prior ASAM OSI 3.8.0 research only, no calibration, protocol or formal conformance. No physical validation or qualification.
 
## Dated game scorecard: construction room
Reference leading released genre neighbors: publisher's [Construction Simulator PC/consoles, 2022 release](https://www.astragon.com/news/detail/construction-simulatorr-now-available-for-pc-and-consoles) and [Construction Simulator 4 mobile/Switch](https://www.construction-simulator.com/en/cs4.php). The released PC game documents 70+ licensed equipment types and four-player co-op; mobile game documents 80+ machines and two-player mode, model cockpit views. No purchases or copied assets. Different scope (small browser classroom vs commercial construction sandbox); no side-by-side executable/hardware/settings data. Do not compare frame rates or fidelity from marketing images.
 
Internal source/evidence maturity rubric: 0 absent, 1 schematic, 2 functioning with repeatable local evidence, 3 validated calibrated intended-use quality, 4 matched measurable leader-beating quality; U unavailable. Scores below are restricted to room and prior source/evidence, not whole portfolio; corrected geometry 2 contingent on exact native/browser evidence. Benchmark statuses: **below** where documented functional scope is smaller; **comparable** only matched measurements; **outperforming** only measured same method; **unverified** otherwise. No outperforming/comparable claims.
 
| Rubric | Parent → candidate | Industry comparison / remaining gap |
|---|---|---|
| Material/photorealism | 1→1 | Unverified comparable visuals; stylized procedural materials, no high-res calibrated PBR/texture or GI evidence |
| Geometry/scale/environment | 1→2 pending | Below scope: one fictional trolley vs diverse detailed commercial machines; exact solid clearance repair only |
| Lighting/reflections/shadows/atmosphere | 1→1 | Unverified; existing hemisphere/direct light, no calibrated HDR/GI/reflection |
| Character anatomy/rigging/animation | U | No character animation in room; wheel roll scoped only |
| Cinematic camera/effects/staging | 1→1 | Unverified; existing overview/detail |
| Game-feel/depth/input | 2→2 | Below breadth; joystick/force-feedback/terrain/load and actual latency unverified |
| UI/navigation/onboarding | 2→2 | Unverified matched UX; room actions and text, no Q&A. Compact mobile scroll-distance remaining |
| Desktop/mobile/reduced motion | 2→2 pending | Prior room tested software WebGL; new paired keyboard/touch 1280×800/390×844 DPR1; no physical mobile, AT or matched title tests |
| Frame pacing/load/memory | U | CI software RAF 60 sampled intervals after warm-up pending; not GPU or 60 FPS claim; load/memory/GC/input lag not measured |
| Audio/accessibility | 1→1 | Browser narration unchanged, actual listening/AT unverified |
| Save/recovery/network | 2→2 pending | Local export/GL failure/reset tested previously; online multiplayer below commercial scope; no remote network by design; actual context recovery reload pending test |
| Map fidelity | N/A | Fictional tabletop; opt-in KC3D/Truth Ave only proposed |
| Polish/regression safety | 1→2 pending | 20/20 adapter callbacks, native geometry/browser + shared build outstanding |
 
Follow-up: next least recent eligible specialist zoo. Construction next: mobile control reach and validation, actual physical device/AT/audio, 3D lighting/material and authentic equipment depth, instructor review; ordinary-game opt-in entrances separate, preserve existing games. No release until full regression, graphics, visual, physical device, accessibility and explicit authorization gates pass.
