# I-70 Across Missouri · December 23, 2026 CST

The highway opened through /i70 at 16:51 and returned HTML. Its live i70.js bytes matched 8a3d68e when checked at 16:53. At 17:00 a 1280 × 720 software-rendered Chromium visit chose Open Road, started low-tier play and drove 3.09 game metres using W, without page errors. The restricted test allowed only public same-origin GETs and blocked sockets, media and optional APIs. The 34.47 seconds from navigation through driving include scripted waits and shared-host overhead. [Browser record](public-drive.jsonl). The server's automated release monitor for that revision passed 36 service checks and five browser launches. Those five cover other scenes and do not include a completed highway drive. [Live highway](https://bluebackgaming.com/i70) · [Production monitor](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51457085550) · [Source](https://github.com/therealstablegenius/blueback-gaming/commit/8a3d68ebcd00b2287b2c0d5b8d0341fac84b64d5).

## Result

On both profiles, synthetic focus loss, page hiding and leaving the page left the throttle pressed in the original script. The next 1/60-second simulation step from rest added 0.1583 m/s, with no new input. The candidate added 0.0000 m/s in all three cases and preserved 0.1583 m/s for a deliberate press. Holding P stopped flipping repeatedly between pause and resume. The touch test also held the second of two gas pointers after release of the first, and released throttle after canceling the last pointer. Current speed still coasts through the original physics. The test resets speed solely to isolate new acceleration.

| View | Before | Candidate |
|---|---|---|
| Desktop 1280 × 720 | [Road and HUD](before-desktop.jpg) | [Road and HUD](after-desktop.jpg) |
| Touch emulation 390 × 844 | [Road and HUD](before-phone.jpg) | [Road and HUD](after-phone.jpg) |

The screenshots show the same entry, seed, vehicle and graphics tier. They capture the dashboard during normal rendering around the test, so they are illustrative and can differ in camera pose and radio state. External video was blocked by the test. The blank radio area in screenshots therefore says nothing about live playback. No new media or art was imported. The candidate preserves the existing original meshes, textures, day and night lighting, weather, map, radio, driving behavior and scenery.

## Per-game scorecard

Scores follow the [portfolio rubric](../../graphics-quality-baseline.md). 0 means unusable, 1 prototype, 2 coherent stylization, 3 convincing production quality for the slice and 4 demonstrated leadership with comparable evidence. U means unverified. These are qualitative scores for the sampled daytime Open Road scene.

| Dimension | Baseline → candidate | Finding |
|---|---|---|
| Materials | 2 → 2 | Readable street signs and road markings. Shoulder, grass and concrete still have flat response at typical driving distances. |
| Geometry and scale | 2 → 2 | Interchange reads cleanly as a road network. Sparse distant buildings and vegetation reveal the procedural scene. |
| Lighting and atmosphere | 1 → 1 | Clear-day lighting supplies depth cues. Matte terrain, uniform sky and limited bounce still leave the environment stylized. Night and snow evidence from the previous pass is separate. |
| Character anatomy and animation | U | Sample is a car drive. Rider rig quality and animation need a bike-specific pass. |
| Camera and staging | 2 → 2 | Camera gives useful view of road markings. Need physical-device comfort and motion checks in curves and at night. |
| Input and feel | 1 → 2 | Lost throttle releases reproduced and corrected in both profiles. Controller hardware and input-to-photon measurements U. |
| UI and access | 2 → 2 | Touch controls and route signs are readable. Expanded radio occupies much of the top of the portrait scene. Focused control and screen reader checks remain limited. |
| Frame pacing, load and memory | U | Instrumented startup and software frame intervals only. Real GPU, phone, memory and network timings U. |
| Polish and recovery | 1 → 2 | Pause repeat and interrupted input corrected. Session persistence, long drive reliability and online co-play U. |

| Peer | Outperforming | Comparable by feature | Below reference | Unverified |
|---|---|---|---|---|
| Slow Roads, released browser edition | None established | Keyboard and touch driving, weather and scalable WebGL scenery. I-70 also offers route-specific errands. | Slow Roads documents configurable drive aids including cruise and autodrive. I-70's sampled Open Road leaves throttle and steering with the player. | Relative art and motion, hardware timing, accessibility, listening, memory, onboarding depth, persistence, and network behavior. |
| Trackmania, released PC comparison for racing | None established | Both present 3D driving and keyboard controls. Rules and platform differ. | The official Starter edition lists personal-best ghosts and cross-platform play. Those features were unverified in the I-70 sample. | No matched hardware, course or timing. No purchase or account was used. |

For the next graphics pass, compare the visible seams, far geometry and near roadside detail with the developer's documented progressive scenery generation and object reuse. Do not copy peer assets. [Slow Roads Web Edition](https://topographinteractive.itch.io/slow-roads) · [Developer's WebGL case study](https://web.dev/case-studies/slow-roads) · [Trackmania Starter features](https://www.trackmania.com/access?lang=en).

**Map fidelity.** The source uses the MoDOT I-70 carriageway and reference checkpoints. The release suite confirmed that the GPS and rendered centerline share the measured MoDOT route. The test makes no device location request. Road-level source provenance does not establish exact ramps, roadside architecture, exit geometry, traffic, or day-of-drive conditions. [Ten reference checkpoints](../../street-atlas/v13-route-checkpoints.csv) · [MoDOT road service named in source](https://mapping.modot.org/arcgis/rest/services/BaseMap/RoadsDynamic/MapServer).

## Reproduction and measurements

Linux host reported AMD EPYC 9V74. Node 24.24.0 and Playwright Chromium 158.0.8127.0 used ANGLE Vulkan SwiftShader software rendering. Both contexts ran with DPR 1 and the browser's reduced-motion preference. One navigation from loopback to the instrumented I70 object took 4.00 and 4.90 seconds on the desktop baseline and candidate, and 4.55 and 5.98 seconds on the phone profiles. These are single startup readings with software rendering. CPU scheduling, assets and browser state contribute uncertainty. The paired data show input behavior, with startup readings for context. [Paired data](control-results.json).

The supplemental low-tier run measured 35 consecutive Chromium animation callbacks per profile after dropping the first five intervals. On the shared software-rendering host, desktop median was 350.1 ms and P95 was 849.9 ms. Emulated phone median was 133.3 ms and P95 was 333.3 ms. Another browser regression was active, so these are contaminated shared-host diagnostics. They cannot establish isolated FPS, a change relative to baseline, or physical-device behavior. [Raw intervals](software-frame-intervals.json).

The complete build and release suite passed 259 root, 51 nested, 154 release and 5 SaaS tests (469 total), with 22 mock adapter checks and the sandbox demo. The earlier availability outage did not recur in the sampled live monitor. In its software-rendered smoke, arena first wave took 61.3 seconds, Truth Ave startup 31.2 seconds and 3D walk 17.9 seconds. Those durations include harness actions and waiting and are not player load metrics.

```sh
npm run build:casino
git show 8a3d68e:axiom0-casino/floor/i70.js > /tmp/i70-original.js
I70_BASELINE_JS=/tmp/i70-original.js node deploy/test-i70-control-release.mjs
I70_SAMPLE_FRAMES=1 node deploy/test-i70-control-release.mjs
npm run verify:saas
baseline="$(mktemp -d)"
cp -a dist-casino/. "$baseline/"
cp /tmp/i70-original.js "$baseline/casino-floor/i70.js"
ONLY=input,trace BASELINE_DIR="$baseline" node deploy/test-i70-kit-visual.mjs
```

The browser test takes CHROMIUM_EXECUTABLE_PATH and PLAYWRIGHT_MODULE when required. It enters the game via Open Road and Hit the Road, then uses controlled input and lifecycle events to isolate the recovery behavior. No production actions are performed. The [existing driving test](driving-regression.json) compared seven drives, 8,400 samples and 2,058,000 recorded values exactly, using the same built assets and replacing only i70.js for the before run. Desktop high and emulated touch low both completed keyboard or touch acceleration, steering and braking with the daytime car and the night motorcycle. A [supplemental low-tier check](low-tier-driving.jsonl) passed ordinary controls and pause on both profiles. No comparison used a production account.

The candidate remains on an isolated branch. Real OS focus and touch interruptions, gamepad behavior and listening were outside this browser harness. Main was at 8a3d68e after verification. No merge or deployment was performed.

## Portfolio coverage and backlog

Use the [full historical route matrix](https://github.com/therealstablegenius/blueback-gaming/blob/02251b0a57bf1a57756b4ea79907608de4ae3207/docs/industry-benchmark-coverage.md) and the [current graphics ledger](../../graphics-quality-baseline.md) together. This pass updates I-70 only. Live monitor coverage for Truth Ave, arena, Blackjack entry, hallway and Oracle walk is marked launch smoke in the linked run. Silver Solitaire and Estates have separate dated interaction evidence. Cabinet receipts and demo flows have release tests and await fresh direct interaction and accessible reading checks. Cards, dominoes, Ezmerelda audio, full door destinations, further 3D worlds and simultaneous multiplayer need individual follow-up. The map v23 changes in this release pertain to Anchorage and St. Louis. Their surveyed accuracy is not scored by the I-70 test. [Map update](https://github.com/therealstablegenius/blueback-gaming/commit/8a3d68ebcd00b2287b2c0d5b8d0341fac84b64d5).

1. Retest desktop focus changes, phone gestures and controller hardware before incorporating the control branch into a release.
2. Rotate next to 777 demo signage and receipt legibility, then card and domino inputs and audio. Preserve practice-only flows.
3. Return to I-70 for the portrait radio panel, low-detail terrain and contact lighting. Record long-form interval percentiles on actual phone and desktop graphics hardware, including the night and snowy tiers.
