# THE DON: Warrior in the Garden — development candidate
An original fictional nine-episode Blueback Gaming action campaign. All military activity and gameplay dialogue are invented; separately labeled archival quotations are not simulated speech. Actual geography is restricted to an offline regional atlas; playable arenas are fictional. No real-world target coordinates, location tracking, online account, payment or ledger changes.

## Implemented
* Nine scenarios with rescue, escort, timed defense, evidence collection and final machine boss mechanics. Both play-as-Don and play-alongside-Don modes, a persistent local campaign save, protective field, companion support, map and fictional dialogue.
* An original stylized procedural character and environment rendering using Blueback's locally bundled Three.js r170 and shared optional game-input settings/controller module. Character geometry is an early art prototype, not photorealistic and not a scan.
* Actual Natural Earth 1:50m cartography cropped to the wide regional extent: 39 country polygons, 31 river features, 15 lake features. Source: https://github.com/nvkelso/natural-earth-vector (public-domain terms https://www.naturalearthdata.com/about/terms-of-use/). Boundaries are generalized and do not constitute political claims. NASA Worldview is linked for regional satellite reference, not packaged high-resolution imagery.
* Nine original chapter narration scripts and historical notes. As of the December 25 narration reconciliation, 29 original recorded cues are locally installed (all nine briefings and success endings, opening, failure, seven mission cues and two fictional check-ins). The manifest is explicit; 201 authored cues remain unrecorded. No synthesized replacement or background music was added.

## Run inside Blueback
The existing `deploy/build-casino.mjs` copies public/ and ships `/casino-floor/three.module.js` and `game-input.js`. After an authorized full build, visit `/the-don/index.html`. This branch has not been merged to main or deployed. Do not add a lobby door until the browser regression gate passes.

## Character continuity milestone — 2026-12-23
* `character-runtime.js` adds 36 original fictional dialogue lines across nine chapter banks and nine situational banks, plus the nine existing chapter openings. Manual check-in (E or mobile Interact / talk) is secondary to mission-objective interaction. The speaker name is role-aware in both modes; every character line is explicitly marked fictional.
* Local deterministic goal, morale, and trust values respond to proximity, injury, recovery and progress. Only a completed chapter records a bounded outcome; failed runs and replays cannot rewrite completed outcomes; replaying earlier chapters cannot expose later memories. Existing save and scoring remain unchanged. The new `bb-the-don-character-v1` key stores only simulated chapter outcomes, not account information. These values are game mechanics, not cognition or real memories.
* Two brief verbatim presidential remarks are separated into Historical quotation (not gameplay) records with date, context and archival White House transcript links. These are never spoken by the fictional game character. No actual military experience is claimed.
* Evidence: `node --test the-don-tests/*.test.mjs` — 12/12 test groups passed (4 original mission-core groups, 8 new continuity/provenance groups). Tests cover all nine chapters in both roles; all nine chapter records across reload and mode switching; situational lines, cooldown, bounds and malformed/blocked storage. Both changed JS modules passed `node --check`.
* Browser smoke: `the-don-tests/browser_smoke.py` is portable with Python Playwright and Chromium against a static server serving the built game assets. Set `THE_DON_BASE_URL` if needed, `CHROMIUM_EXECUTABLE` for an explicit binary and optionally `THE_DON_SCREENSHOT_DIR`. Use the isolated build (local server only), not the production site.
* Browser evidence: 4/4 isolated Chromium 158 smoke cases passed using Three.js 0.170.0 and the branch-pinned shared game-input module. Desktop 1366×768 and touch-emulated mobile 390×844, each in play-as-Don and play-alongside-Don modes. All four loaded Episode 1, verified two archival quotes and the correct fictional speaker, invoked a manual check-in, observed trust change, moved via actual keyboard or emulated touch, paused/resumed, and reported zero uncaught page errors. All four screenshots were reviewed. Software WebGL, not physical devices or production. The measured positive X displacements were 0.767/2.133 arena units (desktop ally/Don) and 2.733/3.667 (mobile ally/Don); these indicate motion only, not performance.
* Remaining release requirements: physical desktop GPU/iOS/Android and hardware controller checks, all nine full browser playthroughs, frame/performance profiling, high-resolution facial likeness/rig, animation and recorded speech/lip-sync validation. This milestone is not an asset/photorealism claim; no voice or music was generated. Next character milestone: improve articulated body/face rig and camera visibility in a separately verified isolated change.


## Articulated character and paused inspection milestone — 2026-12-23
* Replaced the rigid, single-pivot limb prototype with `character-rig.js`: an original procedural sculpt with cheeks, jaw, nose bridge, eye apertures, lids, brows, separate mouth controls and swept hair ridges; separate collar, lapels, tie, clothing and skin materials. The Don contains 66 mesh parts / 17,948 triangles, the partner 52 / 15,756, and a civilian 49 / 15,380 (geometry counts, not frame-time benchmarks). All surfaces use Three MeshStandardMaterial roughness/metalness. No photographic scan, texture maps, licensed external reference asset or external voice was used.
* The shared hierarchy has independent hip/knee/ankle and shoulder/elbow/wrist pivots, head and chest transforms, a pace-blended gait, shortest-path heading blending, breathing, blinking and a bounded injury expression. The fictional device is attached to its hand. This is a transform rig, not a weighted skinned mesh or motion-capture asset. Civilian markers retain their previous static pose. Gameplay positions, movement rules, companion logic and story data are unchanged.
* Pause → Character view displays the fictional Don in either playable role, suppresses distracting HUD/input overlays, and uses a separate camera. Arena view or Resume restores the original gameplay camera without altering simulation state. No audio or lip-sync was added; expressions are silent, not voice-driven.
* **Actual local evidence:** 15/15 Node test groups passed, including the previous 12 plus three new geometry/hierarchy, gait/settling, and blink/injury/heading regression groups. `node --check` passed on game.js, render.js and character-rig.js. Isolated Chromium 158.0.8127.0 software WebGL smoke: 4/4 role/viewport cases passed (1366×768 desktop, 390×844 touch-emulated mobile). Each launched Episode 1, confirmed the role-aware speaker and archival labels, checked in and moved, paused, inspected the correct Don model without moving the player or ally or changing mission progress, restored arena view and resumed directly from inspection. Positive X displacement: desktop ally 1.200, desktop Don 1.800, mobile ally 5.233, mobile Don 1.800 units; zero uncaught page errors in each. Eight screenshots (four arena and four character) reviewed. The existing mobile arrow glyphs were absent in this headless font environment despite movement working; physical-device verification remains necessary.
* `node --test the-don-tests/*.test.mjs` supports the package-pinned Three 0.170.0 dependency in a clean installed tree or a local static-build copy. Browser smoke uses the branch-pinned shared input module and exact Three 0.170.0 distribution. This was an isolated static fixture, not a full Blueback release build, real hardware, or production deployment.
* Next priority: replace the stylized segmented prototype with an approved high-resolution skinned likeness, facial blendshape/viseme set, retargetable walk cycles, and properly licensed aligned speech; then profile LOD and actual mobile GPU performance. Full nine-episode browser playthroughs, iOS/Android hardware, controller hardware, voice and photorealism remain unverified. Keep reliability, arsenal and other game code untouched.


## Character personality and situational humor
* Added 67 original fictional comedy lines: 45 episode-specific lines across all nine chapters and two playable roles, six general remarks, ten callbacks to five running-joke topics (coffee, roofing, maps, paperwork and gardening), and six post-mission debrief lines. The role-aware speaker is The Don when the player accompanies him, and the coalition partner when the player controls The Don. Existing archival quotes remain separately labeled and unchanged.
* Existing E/Interact / talk and automatic captions use a minimum 26-second interval between jokes; jokes are eligible after 12 seconds, rotate without repeating within an episode, and yield to objectives, injuries, separated companions, extraction, urgent events, low morale, nearby fictional machines and projectiles. Successful healthy debriefs provide another optional moment of humor. Failed or injured debriefs have no joke. Jokes do not affect health, score or movement. No voice imitation or audio assets are added.
* Completed chapters can persist one allowlisted running-joke topic in the existing version-1 local character memory. Failed runs, later episodes and replays cannot fabricate past memories; old saves remain valid. All humorous lines are fictional, never presented as real quotations or consciousness.
* 21/21 local Node test groups passed, including six humor-specific groups for both roles and all nine chapters, cooldown and rotation, danger gate, persistence, invalid data and success-only debriefs. Isolated Chromium 158 software-WebGL browser smoke passed 4/4 on desktop (1366×768) and touch-emulated mobile (390×844), both roles. Each case loaded the actual game and verified dialogue speaker, controls, motion, pause/inspection/resume; a separate in-browser deterministic quiet-state fixture exercised a joke and success-debrief response with the correct fictional label and speaker. Zero uncaught page errors. Full live-arena joke timing and the rendered success result panel were not exercised through full mission completion; physical devices and nine-episode playthroughs remain unverified. Future vehicle, meal and leisure scene-specific comic hooks should be integrated when those scenes have a verified shared-branch runtime.

## Close gameplay camera — 2026-12-23
* The original wide arena camera rendered the human rigs as tiny markers. Gameplay now starts in a closer, fixed-heading, full-body view, with a responsive portrait adjustment and a bounded companion-aware framing offset. Select Wide view to recall the original tactical overview; select Close view to return to the larger view. The camera can be switched while playing or paused. The independent paused character inspection remains available.
* Only the presentation changes: no character/world geometry scale, collision radius, movement speed, mission scoring, dialogue, or AI behavior changes. The original world-axis keyboard/touch mapping and gameplay-camera ground-ray mapping are retained. Switching clears stale pointer fire/aim. The portrait caption is constrained beside the minimap rather than overlapping it.
* The isolated browser smoke harness compares the actual projected 3D rig bounds in both camera modes while paused (CSS pixel height; bounding-box projection, not a silhouette pixel count), verifies that both characters fit the viewport and both player/ally state and objective progress remain unchanged, and exercises the existing keyboard/touch, check-in, archival labels, character inspection and pause/resume flow. Measured results below.
* **Actual evidence:** 21/21 Node regression test groups passed; both changed JavaScript files passed syntax checks; Python smoke harness compiled. Chromium 158.0.8127.0 software-WebGL isolated static game fixture (pinned Three.js r170 and branch-pinned shared input): 4/4 smoke cases passed. Desktop 1366×768 and touch-emulated mobile 390×844, both modes. Zero uncaught page errors; mobile caption/minimap spacing passed; positive X movement in all four cases. No full production build or real hardware tests.

| Viewport / role | Player wide → close | Companion wide → close |
|---|---:|---:|
| desktop / ally | 37 → 174 px | 39 → 201 px |
| desktop / don | 36 → 173 px | 39 → 201 px |
| mobile / ally | 38 → 145 px | 41 → 163 px |
| mobile / don | 38 → 144 px | 41 → 163 px |

All eight measured character bounds fit the viewport in both views. This measures framing, not GPU performance or photorealism. The original gameplay input paths were retained; pointer-driven firing in both views and landscape/physical device testing were not independently exercised.

* Next priority: original/approved high-resolution skinned likeness, proportions, surface textures and skin/cloth deformation; better close-range detail is now particularly important. No photorealistic or voice asset claims. All nine live browser playthroughs, physical mobile/desktop GPU performance, controller hardware and recorded voice/lip-sync are still release gates.

## Companion check-in animation — 2026-12-23

Use E or the touch interaction control to talk to a nearby companion. When the companion finishes approaching, the speaking character turns toward the player and gives a short nod. The Don responds in play-alongside mode. The coalition partner responds in play-as-Don mode. The gesture blends out within two seconds of game time or when the player walks away. Mission interactions still take precedence. This uses the existing character rig and keeps actor coordinates, simulation heading, mission logic and campaign saves independent of the gesture.

On the previous branch head, a browser reproduction delivered The Don's check-in caption with his body facing 1.789 radians (103°) away from the player. The updated browser regression deliberately walks past the companion before checking in, then checks the speaking rig's heading and nod. It also checks that the gesture clears after movement and exercises the existing camera and paused inspection controls.

22/22 Node test groups and 4/4 Chromium 158 software-WebGL smoke cases passed, with zero uncaught page errors. The static fixture used Three.js r170 and the branch's shared input module. Desktop (1366×768) and touch-emulated mobile (390×844) both exercised episode one in both roles.

| Viewport / role | Initial facing error | Facing error during the nod |
|---|---:|---:|
| desktop / alongside | 1.844 rad | 0.079 rad |
| desktop / as Don | 1.854 rad | 0.070 rad |
| mobile / alongside | 0.762 rad | 0.002 rad |
| mobile / as Don | 0.921 rad | 0.006 rad |

Physical devices, controller hardware, full nine-episode browser playthroughs and recorded speech/lip-sync require separate verification.

## Spirit and purpose — 2026-12-23

The fictional coalition now carries a shared spirit across all nine episodes and either playable role. Conviction reflects following through on the mission purpose, courage reflects staying together during hardship, and hope responds to strain, separation, support, recovery and objective progress. Values are bounded from 0 to 100; they describe authored simulated character behavior and do not determine combat ability, movement, score, or mission outcomes.

The HUD shows the three values and a stance (Strained, Steadfast or Resolute). The episode results show the session's spirit. Successful chapters retain their first finalized spirit outcome locally with the existing character memory. Older saves without spirit data retain compatible default values or the most recent recorded prior spirit. Failed missions and replays cannot replace a finalized memory or expose a future chapter.

Thirty original lines include a purpose reflection for every chapter in each role and two distinct lines for each stance in each role. Faith and hope are expressed as fictional story dialogue. The existing joke bank and historical quotations remain separate. Reflections rotate without repeating within a session, with an 18-second initial wait, a 26-second cooldown, and the existing calm-arena gate. Immediate objectives, injury, separation and existing humor retain priority.

Verification: 26/26 Node test groups (including all nine chapter outcomes, both role voices, recovery and rotation, legacy saves and state bounds), four JavaScript syntax checks and Python smoke-harness compilation passed. All 4/4 Chromium 158 software-WebGL cases passed on desktop (1366×768) and touch-emulated mobile (390×844), with zero uncaught page errors. Each case launched episode one, exercised a reflection in an isolated browser-module fixture and then loaded episode two from a seeded local save. The actual restored HUD displayed conviction 82, courage 78, hope 83 and Resolute in every case. Existing movement, camera and gesture tests passed as well. Full live campaign completion, the rendered result panel through normal mission completion, physical hardware and audio remain to be verified.

## Contextual silent facial performance — 2026-12-23

The previous rig used the same brow and lip transforms for every healthy companion dialogue context. It now blends four authored conversational expressions (warmth, concern, resolve and attention) back to neutral, using eyebrow position/tilt, eye aperture, lip width and two independent lip-corner controls. The speaking companion alone receives the current fictional caption context in either role; injury takes precedence. Mission/system captions, caption expiry and panel changes clear the context. No speech, voice likeness, historical quotation playback, or lip-sync is implied. This is original procedural art on the existing rig, not a scan or a new photorealistic likeness.

Measured on the previous and updated Don rig after 70 updates at 20 ms (actual geometry transforms in arena units, not facial recognition or subjective fidelity):

| Caption context | Prior brow Y | New brow Y | Prior lip half-width | New lip half-width |
|---|---:|---:|---:|---:|
| Opening | .1600 | .1470 | .0730 | .0672 |
| Check-in | .1600 | .1770 | .0730 | .0730 |
| Humor | .1600 | .1710 | .0730 | .0861 |
| Low morale | .1600 | .1820 | .0730 | .0642 |
| Neutral | .1600 | .1600 | .0730 | .0730 |

Verification: 28/28 isolated Node groups passed (26 pre-existing plus context coverage and blended geometry/injury/neutral regression), three JavaScript syntax checks and Python harness compile passed. Focused live-page Chromium 158.0.8127.0 software-WebGL assertions passed for all four desktop (1366×768) and touch-emulated portrait mobile (390×844) role combinations across attempts, with no uncaught page errors in the successful cases. Used low-quality rendering and the pinned Three.js r170/shared input fixture. Each case launched Episode 1, verified the speaker-only opening pose and neutral player, used keyboard E or the touch interaction, measured the attention pose, then paused/resumed and measured the return to neutral. In these checks the opening brow reached .1514–.1526, check-in .1682–.1689, and neutral .1607–.1609. Mobile-as-Don passed before a harness-only teardown/init-script hardening; later reruns were interrupted by browser target closures. The longer existing browser suite was attempted but did not complete because Chromium targets closed/crashed; the existing harness is unchanged. Physical GPUs, real phone/controller hardware, all nine full playthroughs and recorded speech/lip-sync remain unverified.

To reproduce a focused role/viewport run against a locally served build: set THE_DON_BASE_URL, THE_DON_VIEWPORT (desktop or mobile), THE_DON_MODE (ally or don), and CHROMIUM_EXECUTABLE as needed, then run `python the-don-tests/expression_browser.py`. THE_DON_CONSTRAINED_BROWSER=1 selects optional software-renderer launch flags for constrained test hosts. No changes to scoring, mission state, controls, character memory, geographic data, other games, or deployment.


## Human proportions and face inspection — 2026-12-24

The original procedural Don and partner measured 2.616 and 2.615 arena units tall, respectively; the head (including hair or helmet) occupied 26.6% of standing height. The revised original rig reduces that oversized silhouette, grounds the feet, shortens the neck, adds a shirt collar to the Don, and normalizes the visual body scale without moving the simulation root. The Don's head-to-height ratio is now 17.4% (height 2.610 arena units, head 0.454 units); the partner is 17.4% (2.609 units), and civilian 17.2% (2.605 units). The Don remains within 0.3% of the original standing height. These are measured geometry bounds, not a claim that game units are calibrated meters, anatomical accuracy, or photographic likeness. Existing individual facial transforms, animated limbs, gait, injury response, dialogue and simulation state remain unchanged. The paused inspection camera now targets the actual head and frames the face and upper torso with a portrait-aware offset; close and wide arena cameras are unchanged.

**Actual verification:** 29/29 Node test groups (28 existing plus a geometry/neck/standing-scale regression covering both characters and civilian), JavaScript syntax checks, and Python harness compile passed. Using pinned Three.js r170 and shared input in a local static fixture, final focused Chromium 158.0.8127.0 software-WebGL checks passed 4/4: both modes in 1366×768 desktop and 390×844 touch-emulated mobile. Close and wide full-body bounds fit each viewport; paused inspection bounds fit the selected Don face; inspection preserved player/ally state, progress and score; returning to the arena and resuming allowed keyboard or CDP touch movement with zero uncaught page errors. Close body heights ranged 174–198 px desktop and 146–160 px mobile, compared to 38 px and 39 px wide; the projected face bounds were 216 px desktop and 208 px mobile. Positive X displacement ranged 0.641–0.834 arena units in the four successful cases. One additional desktop-alongside screenshot run passed and the captured face view was visually reviewed. Earlier browser attempts were interrupted by target closures; the constrained harness subsequently capped animation scheduling and invoked visible menu controls via DOM clicks to avoid excessive software-renderer frames while still exercising the actual renderer, game handlers, keyboard and touch input; this is not a performance benchmark. Physical devices, full nine-episode browser playthroughs, real controller hardware, high-quality GPU rendering, and a full release build were not executed.

Reproduce the focused check using `THE_DON_VIEWPORT`, `THE_DON_MODE`, `THE_DON_BASE_URL`, optionally `CHROMIUM_EXECUTABLE` and `THE_DON_CONSTRAINED_BROWSER=1`, then run `python the-don-tests/silhouette_browser.py`. An optional `THE_DON_SCREENSHOT_DIR` captures the paused face. The art remains a visibly stylized mesh assembly; next priority is a unified, deformable head/skin and clothing mesh with refined facial features, followed by approved voice/lip-sync assets and physical-device verification. No audio, new reference assets, other games, geographic data or production deployment changed.


## Rescue and escort character motion — 2026-12-24

Rescued civilians and the fictional witness previously translated across the arena with a static upright character mesh. They now use the same articulated, pace-blended gait and smoothed heading as The Don and the coalition partner. Idle participants breathe and blink; moving participants swing arms, flex hips and knees, and settle when they catch up. The gold interaction ring remains grounded on the world-space root. Data modules retain their original non-character spin. The simulation still owns positions, heading, mission interaction, scoring and evacuation state: no change to `game-core.js`, objectives, dialogue, geography, character memory or other games.

In an identical controlled episode-one fixture after 32 simulation steps of 20 ms, the survivor travelled 5.12 arena units. The baseline mesh showed zero knee flex and retained heading 0; the revised maximum knee flex was 0.757 rad, and heading converged to 1.5704 rad against the simulation's 1.5708 rad. This is measured rig motion, not a motion-capture or photorealism claim.

**Actual evidence:** 31/31 Node test groups passed, including six rescue/escort episode-role combinations (episodes 1, 4 and 7) inside the new motion regression plus non-character data marker geometry. Both changed JS files passed syntax checks and the focused Python browser harness compiled. Local pinned Three.js r170 and branch-pinned shared input, Chromium 158.0.8127.0 software-WebGL, four actual Episode 1 play sessions passed: 1366×768 desktop keyboard and 390×844 emulated mobile touch movement, both roles. Each approached and recruited a survivor, led them, measured the animated rig turning and flexing, let it settle, then paused. No uncaught page errors.

| Viewport / role | Survivor Z displacement | Moving knee flex | Resting pace |
|---|---:|---:|---:|
| desktop / alongside | 1.817 | .291 rad | .035 |
| desktop / as Don | 2.206 | .563 rad | .032 |
| mobile / alongside | 1.716 | .514 rad | .022 |
| mobile / as Don | 2.329 | .719 rad | .049 |

Reproduce with `node --test the-don-tests/*.test.mjs` and `python the-don-tests/civilian-browser.py` against a locally served static build; set THE_DON_VIEWPORT and THE_DON_MODE per case, optionally CHROMIUM_EXECUTABLE and THE_DON_CONSTRAINED_BROWSER=1. The harness caps frame scheduling on constrained software renderers; this is not a performance benchmark. Full live evacuation to the result panel, full nine-episode browser playthrough, physical devices, recorded dialogue/lip-sync and production build/deployment remain unverified. Next priority is a higher-detail original deformable Don head, skin and clothing rather than further static mesh scaling.

## Continuous facial skin deformation — 2026-12-24

The previous silent expression system moved isolated brows, eyelids and lips while the underlying head remained rigid. The Don and coalition partner now use an original 1,617-vertex head surface (previously 825 vertices) with four continuous position-and-normal morph targets: warmth (cheek lift), concern, resolve (brow and chin tension), and attention. Each target is blended at the existing facial-expression rate; injury retains priority, the listener stays neutral and the previous facial-feature transforms are preserved. Rear head and neck vertices are pinned. Civilians retain their original 825-vertex non-morphing head to limit render cost. No additional mesh draw calls, external likeness assets, voice audio, music, mission changes or changes to other games were introduced. This is still stylized procedural geometry, not a scan, photorealistic likeness, weighted facial skeleton or speech-driven lip sync.

Measured maximum local head-surface vertex displacement for The Don at full expression weight, using the same role and fixture on parent commit 29a6c63 and this revision (feature transforms excluded):

| Fictional context | Parent head surface | New head surface | Vertices moving > .005 local units |
|---|---:|---:|---:|
| Humor | .00000 | .02349 | 70 |
| Wounded | .00000 | .01399 | 68 |
| Opening | .00000 | .00994 | 35 |
| Check-in | .00000 | .01282 | 34 |

**Actual evidence:** 33/33 Node regression groups passed (31 prior + two surface-specific groups). Both hero meshes have four named position and normal targets, finite normals, unchanged rear vertices, smooth transition, injury override and return to neutral; the civilian budget and actor world coordinates remain unchanged. JavaScript syntax and the Python harness compilation passed. Four actual local Chromium 158.0.8127.0 software-WebGL browser sessions passed with pinned Three.js r170 and branch-pinned shared input at 1366×768 desktop and 390×844 touch-emulated mobile, in both roles. The opening caption transitioned into a manual keyboard E or touch check-in, paused character inspection, and return to neutral after resuming. The listener had zero surface weights; inspection preserved player/ally state, progress and score. No uncaught page or WebGL shader errors in the successful sessions.

| Viewport / role | Resolve opening weight | Attention check-in weight | Attention after resume |
|---|---:|---:|---:|
| desktop / alongside | .7246 | .7249 | .0091 |
| desktop / as Don | .7246 | .7405 | .0080 |
| mobile / alongside | .8021 | .7835 | .0090 |
| mobile / as Don | .7075 | .7410 | .0075 |

Run `node --test the-don-tests/*.test.mjs` and `python the-don-tests/skin-morph-browser.py` against the locally served static build using THE_DON_VIEWPORT / THE_DON_MODE per case, optionally CHROMIUM_EXECUTABLE and THE_DON_CONSTRAINED_BROWSER=1. An initial browser attempt could not connect to a server in a separate command session; all four retries succeeded with server and browser in the same session. The harness uses low-quality mode and capped scheduling on the constrained renderer; this is not a GPU/frame-rate benchmark. The four cases do not complete full chapters or test physical devices/controllers. No recorded speech/lip-sync, real-device profiling, production build or deployment was performed. Next priority: cohesive skin/feature transitions and clothed deformation with an approved higher-detail original reference workflow; verify hand and cloth motion and physical mobile performance before a release.

## Continuous weighted clothing — 2026-12-24

The previous hero outfits used separate taper cylinders and spherical knee/elbow joints, producing rigid, toy-like segment breaks even when the gait articulated correctly. Both The Don and the coalition partner now have four closed, original PBR garment meshes (two sleeves and two trousers) with smooth normalized two-bone weights around each joint. The existing hip, knee, shoulder and elbow pivots directly drive the garments; they do not change any animation timing, world position or movement logic. The sleeve color blends from the original cloth to the original forearm color, the ring topology includes subtle authored fold relief, and each cuff follows the same wrist or ankle. Civilian rigs keep the original lighter geometry. The renderer disposes the new skeleton GPU resources whenever it replaces a world. This is weighted limb clothing, not physical cloth simulation, cloth textures, a photoreal body scan, or a unified full-body character mesh.

Measured in Three.js r170 against the actual isolated parent ab037b0b:

| Geometry measure | Parent | Revised |
|---|---:|---:|
| Don rig mesh objects (including all equipment and face parts) | 69 | 59 |
| Partner rig mesh objects | 54 | 44 |
| Continuous weighted garment meshes per hero | 0 | 4 |
| Weighted garment vertices per hero | 0 | 768 |
| Mixed-weight fabric vertices per sleeve / trouser | 0 / 0 | 96 / 80 |

The fixed flex fixture (hip .50 rad, knee .76 rad, shoulder -.31 rad, elbow -.53 rad) measured maximum displacement among mixed-weight vertices of .400 (trouser) and .183 (sleeve) local arena units in each role. The cuff center-to-joint distance stayed below 0.00001 world units before and after translation/rotation; all 48 garment rings per hero retained nonzero cross-sections, and the indexed cloth was closed. Mesh object counts are not measured frame rates or likeness scores.

**Actual verification:** 35/35 Node regression groups passed (33 prior and two new garment groups, which exercise both role rigs: normalized weights, closed topology, finite normals, continuous bending under an 80-update gait, attachment to moving joints, civilian scope and unchanged simulation transforms). Both changed JavaScript files passed syntax checks, and the new Python harness compiled. Four actual local Chromium 158.0.8127.0 software-WebGL sessions passed against a static fixture with the pinned Three.js r170 and the branch-pinned shared input module. Each launched Episode 1, rendered both weighted characters, used keyboard or CDP touch movement, measured moving knee flex, paused, inspected The Don, checked that score/progress and actor coordinates were preserved, resumed and settled. No uncaught page or WebGL/shader errors were captured. Desktop-alongside and mobile-as-Don paused screenshots were visually reviewed.

| Viewport / role | Player X travel | Moving knee flex | Settled pace |
|---|---:|---:|---:|
| 1366×768 desktop / alongside | .766 | .263 rad | .056 |
| 1366×768 desktop / as Don | .934 | .322 rad | .059 |
| 390×844 touch-emulated mobile / alongside | .600 | .303 rad | .055 |
| 390×844 touch-emulated mobile / as Don | .666 | .236 rad | .057 |

Reproduce using `node --test the-don-tests/*.test.mjs` and `python the-don-tests/garment-browser.py` with THE_DON_BASE_URL, THE_DON_VIEWPORT (desktop/mobile), THE_DON_MODE (ally/don), optionally CHROMIUM_EXECUTABLE, THE_DON_CONSTRAINED_BROWSER=1 and THE_DON_SCREENSHOT_DIR. The constrained fixture capped frame scheduling and used low-quality software rendering; this is not a real-device performance benchmark. Full nine-episode browser playthroughs, physical mobile/controller hardware, high-quality shadows/GPU performance, recorded speech and production build remain unverified. Next priority: cohesive original head/neck/torso transitions and hands, higher-detail approved likeness/material pipeline, followed by approved voice and actual viseme alignment when audio is available. No changes to campaign, historical/fictional dialogue, geography, other games, or deployment.

## Articulated hands and conversational acknowledgement — 2026-12-24

The Don and coalition partner previously used one rigid palm ellipsoid and one thumb ellipsoid per wrist, with no finger joints. Each hero now has two original weighted PBR hands with five modeled digits, independent two-joint digit chains, normalized weights, and a stable palm/wrist anchor. Each hand has 410 vertices and 11 bones; both hands replace four rigid mesh parts with two skinned mesh objects, reducing the total hero mesh counts from 59 to 57 (Don) and 44 to 42 (partner). The palm and finger shells are individually closed and overlap at the digit roots; they are not a unified anatomical scan. Civilians retain their lower-cost original palms. The existing rig disposal handles the new skeletons.

An accepted stationary manual check-in now blends in a brief free-hand acknowledgement with a slight elbow lift, opening digits and subtle spread. Walking and physical injury take precedence, and the other wrist retains its existing fictional prop mount and motion. These are authored, nonverbal fictional animations, not actual Donald Trump mannerisms, hand-object collision/IK, voice, lip-sync, or a new combat mechanic. No source likeness asset, music or recorded speech was introduced. No arena, score, input, dialogue, campaign-memory, geographic data or other game changes.

Measured in the pinned Three.js r170 local fixture, the former palms had zero internal joint deformation. On the new hero hand mesh the maximum rest-to-authored-curl displacement was .03696 local units on the free hand and .11958 on the other hand in both role rigs. The fixed palm vertices remained within 0.000001 local units of their undeformed positions. In a controlled 50-update stationary check-in the gesture blend peaked at .986 and the free-hand curl decreased from .21 idle to .0444 before returning. Curl and acknowledgement are animation weights, not physical angles or validated likeness scores.

**Actual verification:** 37/37 Node test groups passed (35 existing plus two hand-specific groups; both role rigs, closed shell topology, finite normals, normalized weights, bone deformation, independent listener pose, injury priority, locomotion/reset, and unchanged actor/prop coordinates). JavaScript syntax and Python browser harness compilation passed. Four actual local Chromium 158.0.8127.0 software-WebGL sessions passed with pinned Three.js r170 and branch-pinned shared input in both playable roles at 1366×768 desktop keyboard and 390×844 touch-emulated mobile. Each launched Episode 1, used E or the actual touch interaction, observed the companion's open hand with the player's hand neutral, moved using keyboard or CDP touch, verified the gesture decayed, paused/inspected the Don without changing actor positions, score or progress, and resumed/settled. No uncaught page or WebGL/shader errors in the successful cases. The first four attempts did not launch because the system Chromium wrapper pointed to a missing binary; all four retries using an available Chromium executable succeeded.

| Viewport / role | Acknowledgement blend | Free-hand curl during check-in | Moving-player curl | Player X travel |
|---|---:|---:|---:|---:|
| desktop / alongside | .5289 | .1483 | .3928 | 1.800 |
| desktop / as Don | .5612 | .1365 | .3928 | 1.800 |
| mobile / alongside | .5964 | .1267 | .3928 | 1.800 |
| mobile / as Don | .5307 | .1408 | .3928 | 1.800 |

Reproduce using `node --test the-don-tests/*.test.mjs` and `python the-don-tests/hand-browser.py` against a local static build with THE_DON_BASE_URL, THE_DON_VIEWPORT and THE_DON_MODE, optionally CHROMIUM_EXECUTABLE and THE_DON_CONSTRAINED_BROWSER=1. The browser fixture capped frame scheduling, used low-quality software rendering and invoked visible menu/pause controls by DOM click on constrained hardware; actual keyboard/touch game inputs were exercised. This is not a frame-rate benchmark or hand-art visual QA review. Physical devices/controller, high-quality GPU rendering, full nine-episode browser playthrough, recorded speech/lip-sync, collision/IK and production build remain unverified. Next priority: cohesive head/neck/torso transitions and approved high-detail likeness/material pipeline, then voice/viseme alignment only after approved recordings exist. Development branch only; no production deployment or main merge.


## Conversational eye tracking and independent blinking — 2026-12-24

At the previous development head b40b81ec, the iris/pupil geometry remained centered at X=0 through every check-in and both hero actors shared an identical blink phase. The hero rig now has a separate gaze carrier per eye, allowing the speaking companion to track the listener horizontally during an accepted check-in as the existing head and torso turn. The iris and pupil move together, stay within the sclera, and follow its front depth. Walking and injury suppress the tracking, and the gaze smoothly returns to neutral. The listener remains neutral; civilians retain their original gaze and blink timing. The partner's blink phase is offset by 1.37 seconds from The Don's. This is bounded authored animation, not a measurement of the real person's mannerisms, procedural consciousness, lip-sync, or a new gameplay or perception system. No dialogue, memory, score, input, simulation or other game data was changed.

Measured in the same Three.js r170 fixture at 20 ms per update for both hero rigs, with a 1.4-radian check-in target:

| Measurement | Parent | Revised |
|---|---:|---:|
| Peak iris carrier X displacement | 0 | .01612 local units |
| Neutral listener iris displacement | 0 | 0 |
| Simultaneous eye closure samples (420 updates; both aperture scales below .20) | 2 | 0 |
| Individual closure samples (Don / partner) | 2 / 2 | 2 / 4 |

The revised speaking gaze settled within 0.000001 local units of center after clearing the check-in. These are geometry and deterministic animation measurements, not subjective likeness scores or hardware performance results.

**Actual checks:** all 39 Node test groups passed (37 existing plus two gaze groups covering both rigs, left and right check-in, neutral listener, gaze bounds, depth, injury/movement suppression, civilian scope and independent blinking). Both JavaScript files passed syntax checks. The fixed branch source of Blueback shared input was retrieved (blob 4b86115c) and the local static dependency was verified as Three r170.

**Not executed:** Chromium launch was attempted but failed before any page loaded because the system browser wrapper's executable was missing after an environment reconnect (exit 127). Desktop and touch-emulated mobile browser smoke, visual eye inspection, physical device/controller performance, full episodes and production release build are therefore pending. Reproduce the new Node checks with `node --test the-don-tests/*.test.mjs`; rerun the existing hand and expression browser harnesses in both roles and both viewports when Chromium is restored. This is a Node-verified development-only increment, not browser or release sign-off. No main merge or deployment. Next priority: run those browser checks and inspect the face close-up before further refinement of the original likeness and head/neck/torso transitions.

## Companion recovery and relationship continuity — 2026-12-24

The recovery loop previously raised an unconscious companion's HP from zero to a positive fractional value in one frame. The active companion branch then immediately took over, leaving the companion at that fractional HP instead of reaching the existing recovery target of 40. Consequently, the character runtime could miss the downed state or never award its existing recovery-driven trust and simulated-spirit changes.

The revised isolated simulation maintains a separate in-run recovery accumulator. While the player remains within the original three-unit proximity threshold, recovery accumulates at the original 11 HP-equivalent units per second. The companion stays at zero HP, does not resume active movement or dialogue prematurely, and returns at 40 HP once the accumulator completes. Separation pauses progress; a later incapacitation starts fresh. A single recovery caption event is emitted. The existing relationship logic awards its existing recovery response once; no campaign save schema, mission objectives, score, enemies, dialogue bank, assets or other games have been changed. The accumulator is not saved between runs.

Measured in the same deterministic episode-one fixture at 20 ms per step, with external encounters disabled:

| Simulated time | Parent HP | Revised HP | Revised recovery progress |
|---|---:|---:|---:|
| 0.02 s | .22 | 0 | .22 |
| 1 s | .22 | 0 | 11 |
| 2 s | .22 | 0 | 22 |
| 3.64 s | .22 | 40 | complete (0 reset) |
| 5 s | .22 | 40 | 0 |

At the successful transition, trust rose from 50 to 56.004 (the existing +6 recovery award plus proximity accrual), and simulated hope rose from 57.647 to 67.649. Only one recovery event was emitted over five seconds. These are deterministic fictional state variables, not real consciousness or a physical injury model.

**Actual verification in this pass:** the prior production-development commit cb5d5285 reproduced the fractional-HP defect and failed both newly authored recovery regression groups. The revised source passed 24/24 pure-JavaScript test groups (22 existing core/character/humor/spirit groups plus two recovery groups). The first new group independently checks all nine episodes, both playable roles and three frame steps (54 controlled combinations); the second checks separation, repeat incapacitation, failed-run behavior and cross-role chapter memory. These tests executed in a V8 JavaScript isolate using the fetched module bodies with import/export declarations adapted and a compatible strict assertion harness, not under the Node test runner.

**Not executed:** the native terminal/checkout environment was unavailable, so the complete Node/Three.js rig suite, Chromium desktop/touch-emulated mobile role checks, physical devices and visual validation of recovery were not run in this pass. Reproduce the new groups with `node --test the-don-tests/recovery.test.mjs` and the full test set with `node --test the-don-tests/*.test.mjs` once the environment is restored. Next priority: execute the pending eye-tracking and companion recovery browser checks in both roles; inspect the downed/recovery presentation and head/neck/torso transitions before further visual work. Development branch only, no main merge or deployment.

## Companion recovery navigation feedback — 2026-12-24

The preceding recovery fix keeps the companion at zero HP until the existing 40 HP threshold is reached. However, the renderer still hides the downed character, the minimap retained its ordinary gold filled dot, the health HUD showed zero without any recovery progress, and the existing interaction hint could say to stay nearby even at four arena units, outside the actual three-unit radius.

This isolated presentation increment adds a secondary text row inside the existing companion health HUD, a hollow coral minimap marker while downed (distinct by shape, not only color), and state-aware manual interaction guidance. At separation the row says “Move closer” and retains the accumulated percent; inside the existing radius it says “Recovering.” The row clears and the normal gold dot returns immediately on the successful update. The HP bar still shows actual HP; the percent is derived from the existing accumulator and cannot display 100% before the companion is active. The thresholds are shared with the core's existing recovery calculation; no changes to values, timing, movement, scoring, save schema, objective interaction priority or relationship awards. This is fictional interface feedback, not a physical injury model, a new 3D recovery animation, or real-world navigation.

Observed against parent 5ed3a170 and revised source, using the actual `refreshHUD` and `doInteraction` function bodies with deterministic state plus DOM/Canvas test doubles in both roles:

| State | Parent | Revised |
|---|---|---|
| 20/40 recovery, distance 4 | Zero HP, no recovery row, ordinary filled dot, generic proximity caption | Zero HP, “Move closer · 50%”, hollow marker and explicit direction to resume recovery |
| 20/40 recovery, distance 2 | Zero HP, no progress indication | Zero HP, “Recovering · 50%”, stay-close hint |
| Fully recovered | 40 HP | 40 HP, recovery row cleared, ordinary gold filled dot |

**Actual verification:** 27/27 pure-JavaScript test groups passed in a V8 isolate (24 preceding core/character/humor/spirit/recovery groups plus three new recovery-presentation groups). The first new group tests all nine episodes in both playable roles (18 controlled fixtures), including the exact three-unit boundary, pause/resume at 27%, 99% immediately before completion, and transition to active. The other two groups exercise row visibility/text and marker shape/Canvas state restoration with test doubles. Both role fixtures reproduced the absent HUD/indistinguishable marker on the parent; actual revised HUD and interaction function bodies produced the expected text, marker and final cleared state on the same doubles. Three changed JavaScript module bodies parsed in the V8 isolate after adapting imports/exports and the browser-only import.meta URL for parsing. The compiled test harness is not the native Node test runner, a rendered browser or a visual QA review.

**Not executed:** native terminal/checkout initialization was unavailable (environment handshake failed), so the full native Node/Three.js suite, Chromium desktop/mobile and physical-device checks were not run. Reproduce with `node --test the-don-tests/recovery-presentation.test.mjs` and `node --test the-don-tests/*.test.mjs` when the executor returns. The pending browser review should check the recovery cue and touch layout in both roles, the existing gaze and recovery checks, and distinguish the downed companion in the 3D arena itself, which remains unresolved in this increment. Development branch only; no main merge or deployment.

## Visible companion recovery pose and arena cue — 2026-12-24

At parent ae61da9a the existing recovery HUD and minimap properly reported zero HP and progress, but the arena renderer still set the companion's visibility to false at zero HP. The character physically disappeared, even during a successful recovery interaction. Both role fixtures reproduced the invisible companion in the actual renderer update.

The isolated renderer/rig increment now keeps the companion model visible at its existing simulation coordinates. A bounded recovery animation blends the weighted leg and arm joints into an original, supported low crouch and returns to the ordinary locomotion pose after core recovery. The existing injury expression overrides a stale conversational mood. A boot-support projection based on the actual boot ellipsoid and leg hierarchy keeps the authored transition above the flat arena floor. Only the designated companion receives this pose; the player, civilians, actor size, inputs, HP, recovery accumulation, score, objectives, dialogue, and campaign memory are unchanged. This is an authored visual state, not a medical injury model, real-person mannerism, or a validated collision/IK system.

An original hollow coral ring in the arena marks the same three-unit recovery radius used by game-core. It follows the existing companion coordinates, clears immediately at positive HP, and is disposed with the episode. Close camera framing includes nearby downed companions as it does nearby active companions, without changing controls or actor positions. The ring is a visual radius indicator only; core continues to determine recovery eligibility.

Measured at a two-unit separation in episode one after 80 updates at 20 ms, with the actual Three.js r170 CPU-skinned geometry and scene/camera matrices updated before bounds and projection:

| Role and viewport projection | Standing top Y | Recovery top Y | Projected companion height | On screen |
|---|---:|---:|---:|---|
| Alongside / 1366×768 | 2.6211 | 2.0778 | 215 px | Both actors |
| Alongside / 390×844 | 2.6211 | 2.0778 | 186 px | Both actors |
| As Don / 1366×768 | 2.6205 | 2.0837 | 216 px | Both actors |
| As Don / 390×844 | 2.6205 | 2.0837 | 187 px | Both actors |

The parent companion was invisible in all four fixtures; the revised companion and ring were visible in all four scene states. The minimum CPU-skinned Y measured across down transitions was .008006 arena units; the direct standing-return fixture stayed at or above .008000 arena units. At the 1.6-second sample HP remained 0, recovery progress was 17.6/40, and the body was lowered by approximately .448 arena units without moving its world-space root. The test fixtures confirmed separation pauses accumulation and the ring disappears at the existing 40 HP recovery threshold. Projected heights are CPU geometry estimates, not screenshots, performance measurements, or visual fidelity scores.

**Actual verification:** 47/47 test groups passed in an isolated V8 JavaScript runtime: all 44 preceding core, character, humor, spirit, recovery, HUD, skeletal rig, garment, hand, gaze, civilian and skin-morph groups plus three new recovery-rig groups. We evaluated fetched module bodies with imports/exports adapted and used the official MIT-licensed Three.js r170 build (upstream tag r170, blob 282d1087; matching package.json's 0.170.0). The new tests exercise real Three scene objects, CPU skinning, transforms and projection in both playable roles and desktop/mobile viewport dimensions, with a no-WebGL renderer and 2D-canvas test double. The three new groups failed against ae61da9a; the direct renderer fixture also independently reproduced the prior invisible actor. No new third-party likeness or audio asset was added.

**Not executed:** the terminal and checkout environment failed to initialize, so the native Node test runner, actual Chromium desktop/touch-browser rendering, physical devices/controller input, GPU shaders, visual pose/occlusion review, full campaign playthrough and production build remain pending. Reproduce with `node --test the-don-tests/recovery-rig.test.mjs` and `node --test the-don-tests/*.test.mjs` when the environment recovers. Prioritize the four browser role/viewport checks (including recovery, gaze and actual 3D pose) before further character refinement. Development branch only, no main merge or deployment.

## Chapter-specific recollection and sparse-save continuity — 2026-12-24

Two related continuity defects remained at parent 77c1c2df: a completed chapter without a character-memory record (legacy or interrupted local writes) reset the next episode's morale and trust to 60/50 even when a valid earlier relationship outcome existed; the existing memory opening also repeated the same unspecific remark regardless of which chapter the coalition actually completed.

The isolated character runtime now takes the most recent available, strictly earlier finalized relationship record. The list of completed chapters still comes from the same validated union of campaign completion and finalized memory, and spirit still uses the most recent prior record that actually has spirit values. If no relationship record is available, the original defaults remain. There is no fabricated outcome, backfill, new storage key or schema change. Replaying earlier episodes cannot import future progress or modify finalized outcomes.

Sixteen original, explicitly fictional callbacks (eight preceding completed chapter objectives, each with a Don and coalition-partner variant) give the speaker a specific recollection of a prior assignment: survivors, relief beacon, evidence, witness, archive, volunteers, refuge or restoration modules. The ninth episode has no subsequent chapter to recall it from. The existing 36-line base bank, humor and spirit banks, role labels, dialogue timing, injury/urgent-context precedence and separately labeled historical quotations remain intact. Callbacks are based only on earlier recorded completion, not on the real person's biography or military experience. These are authored simulation mechanics, not actual memories or consciousness.

Measured in deterministic fixtures for both playable roles:

| Case | Parent | Revised |
|---|---|---|
| Prior recorded morale/trust 79/87, followed by a completed chapter lacking character memory | 60/50 | 79/87 |
| Chapter 3–9 following one sparse-save gap | Default relationship despite older record | Most recent valid earlier bond |
| Most recent completed assignment is the witness escort | Same generic memory line | Role-specific witness callback |
| No character record, or replay with only future records | Defaults | Unchanged defaults |

**Actual verification:** all three new regression groups reproduced failures against the parent; all 50 groups passed with the revised code (47 existing groups and three new groups, including 14 role/chapter gap fixtures, 16 distinct role-specific recollections and skipped/future-chapter checks). The fetched test and source module bodies executed in V8 with import/export and Node assertion/hook setup adapted, using the official MIT-licensed Three.js r170 build (blob 6bc78149; matching package.json's pinned 0.170.0) for the existing CPU-skinned geometry and camera projection tests. Existing recovery, rig, gait, gaze, gesture, HUD, dialogue and both role tests passed; this is not the native Node test runner or actual WebGL/browser verification.

**Not executed:** isolated terminal/checkout initialization again failed before the environment was available. No actual Chromium desktop/mobile rendering, screenshots, hardware controller, physical device, recorded audio/lip-sync or full campaign browser playthrough was performed. Reproduce with `node --test the-don-tests/continuity-gap.test.mjs` and `node --test the-don-tests/*.test.mjs` once the executor is restored. First priority is still the four pending desktop/touch browser role checks, including the preceding recovery pose and opening-dialogue expression; then approved skinned likeness and animation refinement. Development branch only; no main merge, release gate bypass, or deployment.

## Recorded campaign narration foundation — user-requested correction

The existing narration manifest on both main and the isolated development branch had zero audio files. Written scripts were present, but the game could not produce a recorded voice. The new `narration/scripts.json` production catalog contains 230 recording cues: the original opening, every chapter briefing and objective, nine endings, failure, both fictional role voices (including chapter-specific memory, humor and spirit) and mission/recovery notifications. It excludes archival quote playback and uses separately identified original fictional performance voices. There are **no audio recordings installed**; this catalog is not sound, a verified likeness, or a completed narrated build.

`narration-player.js` accepts only verified local MP3 filenames declared in `narration/manifest.json`, uses a single playback channel, supports opening/briefing sequences, gameplay caption queues, outcomes, pause/resume, scene cancellation, mute and explicit replay. The UI reports unavailable if the manifest is empty rather than implying sound is playing. Fresh saves default to narration enabled; saved mute is preserved. Captions remain available. Missing or blocked recordings do not synthesize audio. The 16-item queue is bounded, so fast-changing arena notifications can be dropped to avoid stale backlog. Historical quotations remain textual only. No other games or services are modified.

To install recordings: record each catalog entry using original or approved narrator/fictional character voices; put the exact MP3 filenames in this directory; only after verifying the files, add them to manifest `files` and map each matching catalog key to filename in `clips`. The catalog contains recording scripts from this branch snapshot and must be updated when authored dialogue changes. Main contains additional mobility content that needs its own narration inventory during integration; this milestone covers the isolated nine-episode campaign.

Verification: 9/9 adapted V8 test groups passed (five narration-specific and four existing mission-core groups), using simulated Audio objects for queue, pause, resume, blocked playback, missing recordings, file validation, catalog coverage and preferences. The changed game module body parsed with module imports and browser-only import.meta URL adapted. The native Node runner, actual audio files, physical playback, iOS/Android/desktop browser tests, production build and deployment are not verified. Run `node --test the-don-tests/narration.test.mjs` once the native environment is available. Do not represent this as fully narrated until the recordings are installed and heard on the release candidate.

## Narration interruption and confirmation — 2026-12-24

At parent 7e08ee38, pausing an outstanding media `play()` request could subsequently reject that promise and discard the active recording and queued dialogue. A late rejection could even silence a successful newer resume on the same Audio object. The player also reported `playing:true` before an asynchronous play request had resolved.

The isolated recording player now tracks each play attempt independently from the scene generation. Pause, stop, scene replacement and media completion invalidate old attempts. A successful resume retains the selected recording and queued cues; only the current, unpaused attempt can report successful playback or clear the queue for a real failure. The playing status waits for the media promise to resolve. Historical quotations, fictional role scripts, save preference, queue size, gameplay and rigs are unchanged. This is a media lifecycle correction and prerequisite for eventual audio-driven facial timing, not a lip-sync implementation or actual audio recording.

| Controlled test case | Parent | Revised |
|---|---|---|
| Pause interrupts pending media promise | Reports blockage; clears active clip and queued dialogue | Retains clip and queue for resume |
| Old rejection arrives after successful resume | Clears resumed clip | Continues current attempt |
| New play promise is pending | Reports playing | Reports not playing until confirmed |
| Current resume genuinely fails | Reports failure | Reports failure; stops and clears pending clips |

**Actual verification:** all 13 adapted V8 test groups passed (nine previously existing narration/core groups and four new async interruption groups, each using exact recording catalog cues for both playable roles). The parent passed 9/13, failing all four new groups. Tests used deferred Promise-based media doubles and a strict assertion harness with module imports/exports and native Node test registration adapted. The tests do not play audio.

**Not executed:** the isolated terminal/checkout environment failed to initialize. Native Node test runner, Chromium desktop and touch/mobile, physical audio interruption behavior, GPU character checks, voice quality, full playthrough and lip-sync remain unverified. The manifest still contains zero installed recordings out of 230 script cues. Reproduce with `node --test the-don-tests/narration.test.mjs the-don-tests/core.test.mjs` when native execution is restored. Before release, install and validate approved recordings, run all prior desktop/mobile and both-role gate checks, then validate caption/voice/viseme alignment with the actual media. Development branch only; no main merge or deployment.


## Narration startup and late manifest handling — 2026-12-24

At parent c57b24f1, a user selecting the opening or a chapter briefing before the asynchronous manifest fetch finished was told that the recording was not installed. The request was discarded even when the manifest subsequently confirmed the files. A subsequent installed status did not restart that requested narration. This affects cold starts on slow connections and is independent of the still-empty production recording inventory.

The isolated player now distinguishes a manifest check in progress from a checked, unavailable recording. It retains up to sixteen exact requested cue keys while the manifest resolves, maps only verified local filenames from the returned manifest, and starts the requested sequence when ready. Scene transitions and mute cancel outstanding requests; pausing before the manifest resolves keeps the currently selected role's recordings queued until resume. Explicit replay while muted continues to work. No obsolete opening/briefing plays over a newly launched scene. The header exposes a loading label and aria-busy status until the check completes; missing recordings remain unavailable with written captions. This does not add audio, generate a voice, supply phoneme timing, or override browser autoplay restrictions.

| Controlled case | Parent | Revised |
|---|---|---|
| User requests opening + chapter 1 while a manifest containing both files is still in flight | False unavailable alert; zero playback requests after the response | Loading state; both files requested in order after the response |
| Advance from brief to gameplay before manifest returns | Requested fictional opening dialogue can be lost | Only current scene's selected role cues retained |
| Pause during manifest load | Prior request already lost | No playback until resume |
| Mute or leave scene during load | No retained request | Retained requests cancelled |
| Manifest empty or unavailable | No audio | No audio; recording unavailable after check |

**Actual verification:** 17/17 adapted V8 test groups passed (nine existing narration groups, four existing mission-core groups, four new startup groups). New tests exercise nine chapter briefing sequences and 18 chapter/role fixtures for launch, cancellation, pause and resume, plus mute, forced replay, bounded queue and missing-manifest cases. Existing tests passed 13/13 against the parent; the four new groups require the new explicit loading lifecycle. A separate controlled integration exercised the actual game.js soundLabel, narrate and loadNarration function bodies with a deferred fetch, button and Audio doubles: parent returned false, showed one false missing-recording alert and made zero media requests; revised returned true, showed loading with aria-busy=true, then requested opening.mp3 and episode-1.mp3 in order, no alert, and cleared aria-busy. All changed JS module bodies parsed after adapting imports and browser-only import.meta URL. Both role fixtures use exact catalog cues. The existing script catalog and manifest are unchanged.

**Not executed:** native terminal/checkout startup failed, so no native Node runner, actual desktop/mobile browser, physical-device playback, GPU/rig verification or full playthrough was performed. The media results are controlled request/queue behavior, not recordings heard; delayed playback can still be restricted by browser user-activation policy, in which case the existing explicit replay control remains available. The manifest lists 0 installed recordings for the 230 prepared script cues, so the game remains text-only. Reproduce with `node --test the-don-tests/narration.test.mjs the-don-tests/core.test.mjs` once native execution returns. Next priorities remain verifying approved recordings on desktop/mobile in both roles, checking the prior character/rig browser gates, then actual recording-driven facial/viseme timing. Development branch only; coordinate through the release gate rather than touching main or live services.

## Preserve fictional dialogue through pause and inspection — 2026-12-24

At parent 7c8baa8d, the game paused a recording and resumed the same media channel, but permanently replaced its written caption and facial context with “Resumed.” This also submitted the resume UI message as another narration cue even when no recording was declared for it. A player inspecting the character, switching to the atlas, or pausing manually could lose the speaker's line while its audio was still pending or playing.

The isolated caption timeline now freezes the exact unexpired caption, its authored expression context and its remaining display duration before pause. Paused inspection and map overlays cannot replace the saved line. On resume, the game restores that line and context without sending it to the audio queue a second time. An expired or absent caption instead shows a silent one-second resume status. Leaving the scene resets both the displayed and suspended caption, so a prior episode or role cannot reappear. Active gameplay, objectives, inputs, voice cue catalog, historical labels, character memory and underlying media queue logic are otherwise unchanged. This is caption/pose continuity, not audio-timed viseme alignment; a newer game event can still supersede a caption independently of recording duration.

| Controlled case | Parent | Revised |
|---|---|---|
| Six-second fictional caption, pause after 1.25 s, 22 s inspection | “Resumed.”, neutral context; original caption lost | Same original fictional speaker and expression context, 4.75 s remaining |
| Second pause/resume | Old line gone; additional resume cue request | Same line, reduced remaining duration; no additional recording request |
| Pause after caption expiry | Resume status submitted as recording cue | Silent one-second resume status |
| Leave a paused episode and enter a new scene | No explicit suspended-caption state | Display and suspension cleared |

**Actual verification:** 43/43 adapted V8 test groups passed: 40 existing core, character, humor, spirit, recovery, continuity and narration groups plus three new caption timeline/handler groups. The new handler tests execute the actual game.js pause, resume, caption and panel function bodies against isolated DOM, renderer, clock and media doubles. They cover all 18 episode/role combinations, the exact 4.75-second remaining interval, repeated pause, inspection captions, expiry, scene transition and absence of a duplicate narration request. Against the parent handlers, both new integration groups failed (41/43 overall with the new standalone timeline unit included), reproducing lost dialogue and the extra resume cue. The revised game and timeline module bodies parsed in V8 after adapting ES module syntax. The focused expression browser harness is updated to assert the original fictional caption and speaking actor's expression return before natural neutral settling.

**Not executed:** the terminal/checkout connection failed before the environment initialized. The native Node runner, actual desktop/touch Chromium, Python harness compilation, physical phones/controllers, GPU scene checks, complete campaign sessions and audio/lip alignment remain pending. The installed manifest still has zero recordings for 230 prepared cues; no generated or cloned voice, music, or new likeness asset was added. Reproduce with `node --test the-don-tests/caption-timeline.test.mjs`, `node --test the-don-tests/*.test.mjs` and the existing `expression_browser.py` in all four role/viewport combinations when the executor returns. Next: install approved original recordings and verify actual cue/caption timing and facial motion, then complete physical-device/recovery pose release checks. Development branch only, no main merge or deployment.

## Preserve contextual companion dialogue during repeated advisories — 2026-12-24

At parent 2933ff61, every repeated generic damage advisory immediately replaced the current caption and reset its facial expression context. With one advisory per second, neither playable role could finish its six-second opening line or produce an automatic context-aware response; repeated messages also submitted the same potential recording cue every second.

The isolated gameplay caption scheduler now distinguishes only the existing repetitive safety advisory from other game notifications. Objective, recovery, shield and outcome messages still appear immediately; simultaneous repeated advice does not dilute those higher-priority captions. During ordinary play a visible fictional line retains its authored duration and facial context. When the caption expires, the actual character runtime gets its normal opportunity to respond before the generic advice is eligible again. An isolated advice can still appear when idle; it no longer extends its own duration each time it repeats. The scheduler drains each frame's events, preserves manual check-ins, and creates no new scripts or audio. This is solely a fictional presentation scheduling rule; mission mechanics, actor health, role state, memory, input, rigs, and recording manifests remain unchanged.

Controlled comparison using the actual game tick and caption handlers in chapter one, for both playable roles, with one supplied advisory per second for 14 seconds and the existing character runtime responding to a simulated low-health state:

| Observable output | Parent | Revised |
|---|---|---|
| Context at second 1 and 5 | Neutral; opening replaced | Original opening/role-specific chapter context maintained |
| Context at second 10 and 14 | Neutral; recurring advisory | Role-specific fictional wounded-context response |
| Narration cue submission count, including opening | 15 | 3 (opening, advisory, fictional response) |
| Important objective/recovery events | Immediate, mixed with recurring advisory | Immediate, distinct from the repetitive advisory |

These counts are media-request doubles, not recorded sounds or measurements of speech or rendered face quality. Gameplay advice is intentionally omitted while another caption is visible or a more important event takes precedence; the existing health HUD remains available.

**Actual verification:** 49/49 adapted V8 test groups passed (46 existing core, character, humor, spirit, recovery, recovery presentation, continuity, narration and pause-caption groups plus three new dialogue-priority groups). The parent passed 46/49, with all three new groups reproducing defects. The new actual-handler fixtures cover all 18 chapter/role combinations, preserving opening context, a context-aware response during repetitive advisories, objective/recovery events, caption expiry, manual check-ins and media-request deduplication. The entire revised game module parsed after adapting static imports and the browser-only import.meta URL. No native runner or browser was involved.

**Not executed:** the terminal/checkout connection remains unavailable; native Node/Three.js geometry tests, actual desktop/touch Chromium, physical devices, GPU expression and gesture rendering, complete gameplay sessions and sound/lip alignment were not run. Reproduce with `node --test the-don-tests/dialogue-priority.test.mjs` and the full existing suite when the executor returns. The manifest still contains 0 installed audio recordings for 230 script cues, so no claim of audible narration or lip sync is made. Next priority: install approved original recordings, verify both desktop/mobile roles against actual playback and facial timing, and complete the earlier recovery/character browser gates. Development branch only; no merge or deployment.

## Companion travel continuity and native verification — 2026-12-24

At parent 1a873729, the player travelled at 10 arena units/s while the companion followed at a fixed 8.5 units/s. Even with a clear path, six seconds of uninterrupted travel took the companion beyond the five-unit conversation radius and outside the default close camera. This was independently present in the inspected main game-core at 320e37d9; no main changes were made.

The fictional companion now increases follow pace continuously with separation from its normal three-unit spacing (8.5–12 units/s), using the existing collision-aware move function and a bounded final stride. It can keep up with the player's normal pace, settle at approximately three units when the player stops, and remain visible without changing the camera or actor scale. Downed-character recovery, dialogue labels, mission objectives, combat parameters, player input and save formats are unchanged. No teleportation or obstacle-routing algorithm was added: a blocking obstacle still prevents direct movement. This deliberately changes the companion's permitted travel pace, which can influence its proximity to a player or objective in general gameplay.

Measured using the actual deterministic game core, both role rigs, and actual Three.js r170 CPU scene and close-camera projection. The six-second straight travel fixture used a quiet fictional arena (no ordinary drone encounters), with the same initial positions and controls:

| Observation | Parent | Revised |
|---|---|---|
| Peak gap at 60 Hz | 11.721 arena units | 3.904 arena units |
| End gap at 25 Hz | 11.699 | 3.671 |
| End gap at 12.5 Hz | 11.663 | 3.271 |
| Full companion bounds within desktop 1366×768 or portrait 390×844 projection, both roles | 0/4 | 4/4 |
| Existing five-unit manual talk radius at end of uninterrupted travel | Out of range | In range |

**Actual verification:** native Node v24.24.0 executed 72/72 tests (69 existing, 3 new). The parent passed all 69 existing tests but failed two of the three new regression groups. The new tests check 54 episode/role/frame-step travel fixtures, manual fictional dialogue eligibility, settling without jitter, retained collision/recovery behavior, and 4 real CPU rig/camera projection fixtures including gait and correct Don/partner assignment. The complete Python browser harness directory compiled. The pinned npm Three.js 0.170.0 package was available offline; only the isolated THE DON source/test files were reconstructed from the pinned GitHub commit. CPU projections are not rendered screenshots or GPU/browser tests.

**Browser attempt and outstanding gate:** the existing Playwright smoke test was attempted, but Chromium launch exited with status 127 because the installed launcher refers to a missing /usr/lib/chromium/chromium binary. The Playwright-managed browser binary is also absent. Desktop/mobile WebGL/input sessions, physical phone/controller checks, full browser campaign playthrough, GPU performance and actual recorded sound/lip alignment remain unverified. Reproduce the native tests with `node --test the-don-tests/*.test.mjs`; once the browser is restored, run `CHROMIUM_EXECUTABLE=/path/to/chromium python the-don-tests/browser_smoke.py` against the isolated static build. The narration manifest still contains zero installed recordings for 230 script cues. Next priority: approved original recording installation/verification and physical-device browser gates, followed by recording-driven facial timing. Do not merge main or deploy until the established release gate and explicit authorization.


## Ground-contact gait correction — 2026-12-24

At parent cc7da6ef, both original character models and rescue participants lifted **both** visible boots during the ordinary walking animation, creating an unsupported stride in the procedural geometry despite the established standing proportions. This is independent of the previous companion-follow distance fix. The current isolated rig already had an analytical boot-ellipsoid support calculation for the recovery pose; normal locomotion did not use it.

The isolated rig now applies that existing analytical calculation to ordinary gait, lowering only the animated body hierarchy until the lowest boot is close to the flat arena support plane. The correction blends out as pace settles so the established idle/breathing pose, scale, face, arm gestures, and recovery support remain intact. No model asset or real-person movement reference was imported. Simulation coordinates, mission mechanics, dialogue, chase behavior, camera settings and player input are untouched. This is an original procedural presentation correction, not a full inverse-kinematics/foot-lock system: horizontal sliding, terrain slopes, actual contact dynamics and real-person mannerisms are not solved.

Measured in nine actual Three.js r170 CPU geometry fixtures (Don, coalition partner and civilian; 60 Hz, 25 Hz and 12.5 Hz; five seconds per fixture, first 0.5 seconds excluded). The lower boot's world-space Y is measured from transformed mesh vertices, relative to arena Y=0:

| Observation | Parent | Revised |
|---|---:|---:|
| Maximum lower-boot elevation | 0.125352 arena units | 0.008824 arena units |
| Sampled frames with both boots above 0.025 arena units | 1,071 / 1,314 | 0 / 1,314 |
| Frames with a boot below arena Y=0 | 0 | 0 |
| Maximum boot-to-boot elevation difference | 0.013735 | 0.013735 |

**Actual verification:** native Node v24.24.0: 74/74 regression tests passed (72 prior, two new). The first new group reproduced the unsupported-stride defect on the parent; the second passed before and after, confirming bounded starts/turns/stops, existing grounded recovery and unchanged root transforms. The full native suite also reran the existing both-role desktop 1366×768 and portrait 390×844 CPU camera/recovery projection checks. JavaScript syntax check and all Python browser harness compilation passed. Only isolated THE DON source and tests were reconstructed at the branch's pinned commit, with the repository's pinned Three.js 0.170.0 package from the local npm cache.

**Outstanding release gate:** attempted the existing Playwright browser smoke test, but the Chromium launcher again exited 127 because /usr/lib/chromium/chromium is absent. No rendered screenshots, browser input sessions, physical phone/controller tests or GPU performance results were obtained on this pass, and the four role/viewport CPU projections do not substitute for them. The manifest still lists zero installed recordings for the 230 prepared cues; actual voice playback and lip synchronization remain unverified. Reproduce with `node --test the-don-tests/*.test.mjs`; then run `CHROMIUM_EXECUTABLE=/path/to/chromium python the-don-tests/browser_smoke.py` on an isolated static build when Chromium is restored. Next priority: actual browser review of grounded locomotion and approved original narration recordings, then recording-driven facial timing. Development branch only; no deployment or main merge.

## Automatic companion conversational facing — 2026-12-24

At parent 3953364c the companion could deliver a current fictional dialogue line with its face and torso pointed away from the nearby player. Only the explicit manual check-in enabled the established anticipatory gaze and heading blend. In a quiet, stationary arena fixture the speaker remained 2.820796 radians (161.62 degrees) away from the listener throughout the line, with zero iris movement.

The isolated renderer now passes the direction of a nearby listener for a current fictional caption. The companion rig reuses the existing shortest-path body turn, head anticipation and bounded iris movement only while the companion is stationary, has settled its gait, and is healthy enough to converse. It also requires a living listener, an active playable scene and a non-overlapping listener within five arena units. The explicit manual check-in has priority and retains its own nod and hand acknowledgement; automatic dialogue does not fabricate an interaction or change trust. When the line ends or the gate ceases to hold, the existing movement heading regains control. These are authored, fictional presentation poses, not actual perception, consciousness or real-person behavior. There are no new models, narration files, identity claims, or changes to the campaign, movement, recovery, persistence, camera, objectives or controls.

Measured using actual Three.js r170 CPU geometry and renderer update methods, with a deterministic chapter-one conversational fixture for both playable roles and both 1366×768 and 390×844 simulated viewport projections. At 50 Hz over 1.50 seconds, all four revised fixtures produced the same metrics:

| Measurement | Parent fixture | Revised fixtures |
|---|---:|---:|
| Speaker heading error relative to the listener | 2.820796 rad | 0.00001733 rad |
| Peak bounded iris X offset | 0 | 0.0204 head-local units |
| Largest single-frame body turn | 0 | 0.417073 rad |
| Manual check-in triggered by automatic line | No | No |
| Simulation companion coordinates/heading changed by presentation | No | No |

**Actual verification:** native Node v24.24.0 executed 76/76 tests (74 previously passing tests plus two new conversation-facing groups). Both new groups fail against the pinned parent; the initial parent reproduction records the heading and gaze values above. Revised checks exercise both roles in both viewport projections with both actors in frame, no listener-side gesture/gaze changes, manual acknowledgement retained, return to ordinary heading on expiry, plus all 18 chapter/role combinations for motion, health, range, overlapping roots, scene outcome and neutral caption gates. JavaScript syntax checks and all Python harness compilation passed. This is a CPU-side scene fixture with a no-WebGL renderer and canvas double, not a rendered visual assessment.

**Outstanding release gate:** Playwright browser smoke was attempted; Chromium exited 127 because the launcher could not find /usr/lib/chromium/chromium. Desktop and touch/mobile browser sessions, actual GPU rendering and visual pose review, physical devices/controllers and full campaign playthrough remain unexecuted. The focused expression harness now also checks natural opening-caption facing, and the general smoke harness retains the initial facing-angle measurement while allowing the newer automatic turn before an explicit manual nod. These updated browser assertions are compiled but not executed. The narration manifest remains at zero installed recordings for 230 prepared cues; no actual audio playback or lip synchronization is claimed. Reproduce with `node --test the-don-tests/*.test.mjs`; then run `CHROMIUM_EXECUTABLE=/path/to/chromium python the-don-tests/browser_smoke.py` and the four role/viewport expression sessions against an isolated static build. Next priorities are browser restoration and approved original narration installation and playback verification, then actual audio-driven facial timing. Development branch only; no merge or deployment.

## Bounded stationary conversational turn — 2026-12-24

At parent 51997813 the new automatic listener-facing pose turned the standing companion toward the player, but the exponential heading blend could rotate the whole body at over 20 radians/second and return at over 32 radians/second. At a 60 Hz update rate this is a visible hard pivot rather than a believable stationary conversation transition. The isolated original hero rig now limits stationary companion/check-in turn steps to 4.2 radians/second (approximately 241 degrees/second), in both the conversational turn and the return to simulation heading. The existing shortest-path angle and exponential easing remain; a moving actor's path-heading response and instant scene placement are unchanged. This is a deliberately authored maximum, not a biomechanical measurement or a foot-pivot/IK implementation. It makes no claims about the real person's movement. No simulation positions, decisions, memory, gameplay, dialogue, facial assets, or narration files change.

Actual native Node and pinned Three.js r170 CPU scene checks:

| Observation | Pinned parent (60 Hz) | Revised (60 Hz) |
|---|---:|---:|
| Peak stationary turn-in yaw rate | 21.1266 rad/s | 4.2000 rad/s |
| Peak return yaw rate | 32.9695 rad/s | 4.2000 rad/s |
| Remaining heading error after 1.5 s | 0.0000173 rad | 0.0002556 rad |
| Remaining heading error 1.2 s after release | 0.00000047 rad | 0.0001231 rad |

Native Node v24.24.0: 78/78 tests passed (76 existing and two new). The parent passed the 76 existing groups and the new moving/placement/seam invariant, but failed the new rate-limit group. Revised regression exercises 12 actual Three.js CPU renderer fixtures: both roles, 1366×768 and 390×844 camera projections, and 60, 25, and 12.5 Hz rig update rates. All stay within the 4.2 rad/s cap, settle within 0.04 rad on engagement and 0.01 rad on release, preserve both actor projections and leave simulation coordinates unchanged. The second new group verifies movement responsiveness, instant placement, manual check-in, and shortest-path turning across the angle seam in both roles. Existing all-chapter facing/movement, gait, recovery, continuity, and narration tests also passed. JavaScript syntax and all Python browser harness compilation passed.

Browser smoke was attempted again with Playwright and /usr/bin/chromium; the launcher exited 127 because /usr/lib/chromium/chromium is missing. No desktop/mobile browser rendering, real input, visual pose review, GPU performance, physical device/controller or full playthrough was executed. CPU camera projections are not a substitute. The manifest still contains zero installed recordings for 230 prepared cues, so actual audible narration, viseme timing and voice-driven facial motion remain unverified. Next: restore isolated browser execution and validate stationary turns and both roles on actual desktop and mobile; install approved original recordings before actual playback and lip-sync verification. Development branch only; no main merge or deployment.

## Tailored chest surfaces and restored desktop/mobile browser gate — 2026-12-24

At pinned development parent `eea24e98e48b795cd4271a97a30bdb186d99e9cd`, actual character-inspection screenshots revealed the original box shirt, protruding slab lapels, diamond-box knot and cylindrical tie reading as disconnected costume pieces. The previous browser blocker was bypassed for this isolated session using the locally cached `@sparticuz/chromium@158.0.1` executable (Chromium 158.0.8127.0), pinned Three.js r170 and the branch's existing shared input module served from a loopback-only static build. No repository dependency, workflow, production service or other game was changed.

The fictional Don's original suit now uses an indexed curved shirt V, two tapered folded lapels, open-throat collar band and two collar points, a shaped knot and pointed tie blade. The front chest uses one consistent jacket material, with separately shaded PBR lapels. Subdivided fabric panels follow the existing chest geometry in both axes, and the collar band clears the tapered neck. The eight named dress components contain 792 vertices in total. The two additional mesh objects are confined to the Don; the partner remains at 42 meshes, while the Don rises from 57 to 59. All four existing weighted limb garments, both hand rigs, movement, expressions, simulation positions, character state, dialogue and narration APIs are unchanged. This is original stylized tailored geometry, not a scan or cloth physics.

Measured against the analytical front surfaces of the actual unchanged chest volumes, using Three.js mesh vertices transformed to chest-local space (arena units before body scale):

| Geometric evidence | Parent | Revised |
|---|---:|---:|
| Maximum shirt/lapel/tie front standoff | 0.190656 | 0.035000 |
| Minimum shirt/lapel/tie front standoff | -0.017111 | 0.007000 |
| Minimum sampled revised triangle clearance | not measured | 0.004283 |
| Minimum revised collar-band radial clearance over skin neck | not measured | 0.007000 |

The maximum sampled vertex standoff fell approximately 81.6%; negative parent values denote embedded vertices. The new regression samples triangle interiors at fifth-step barycentric coordinates, not merely vertices, and checks collar opening, taper, material, finite normals and attachment through moving/injured chest poses in both roles. Both new tests fail on the pinned parent and pass on the candidate. Native Node v24.24.0: **80/80** test groups passed (78 existing plus 2 new, with the explicit Don-only mesh-count expectation updated); all JavaScript syntax checks and Python browser harness compilation passed.

Actual Chromium/Playwright software-WebGL smoke and visual inspection of the final candidate passed **all four** viewport/role combinations, using desktop keyboard input and emulated mobile touch input, with zero page errors. The same parent smoke passed before the artwork change; this is a preserved behavior baseline, not an assertion that the parent was unplayable.

| Viewport | Role | Manual check-in heading error (rad) | Close/wide actor heights (px, player; companion) | Page errors |
|---|---|---:|---|---:|
| 1366×768 | alongside | 0.01754 | 190;215 / 42;44 | 0 |
| 1366×768 | Don | 0.01881 | 190;214 / 42;43 | 0 |
| 390×844 touch | alongside | 0.00204 | 159;177 / 43;46 | 0 |
| 390×844 touch | Don | 0.00188 | 159;177 / 43;46 | 0 |

All four actual sessions loaded the campaign, exercised manual dialogue/nod, movement, pause/resume, wide and character inspection cameras, fictional humor/reflection, and chapter-two memory restored from seeded local storage. Both actors remained in frame in both gameplay camera views. Before/after character-inspection captures on desktop and mobile were visually reviewed: the oversized block shirt and slab tie were replaced by a close-fitting V opening and shaped tie. The underlying face, hair, collar detailing and shoulder silhouette remain stylized; this is not an AAA likeness or a measured FPS improvement.

Reproduction: `node --test the-don-tests/*.test.mjs`; serve the isolated built public folder over loopback with the existing Three.js r170 and shared game-input resources; run `CHROMIUM_EXECUTABLE=/path/to/working/chromium THE_DON_BASE_URL=http://127.0.0.1:8784/the-don/index.html THE_DON_SCREENSHOT_DIR=/tmp/don-smoke python the-don-tests/browser_smoke.py`. This run used a temporary offline browser package outside the checkout rather than the broken system launcher. Physical iPhone/Android and controller testing, hardware GPU performance, focused expression-only browser matrix and complete nine-episode playthrough remain unexecuted. The narration manifest still has **0 installed recordings for 230 prepared cues**; real playback, voice-timed expression and lip synchronization remain blocked pending approved original recordings. Next priority: close-up face and shoulder continuity, and approved narration installation followed by playback and actual lip-sync verification. Development branch only; no merge or deployment.

## Connected tailored shoulder silhouette — 2026-12-24

At pinned development parent `6d5f503c72eda49854ad1dd3b1bde2aec88d32d0`, fresh desktop and touch-viewport character-inspection renders showed two exposed, raised sleeve crowns with a pronounced notch at each jacket shoulder. The top two rings of the original two-bone sleeves were entirely outside the main chest ellipsoid throughout the measured motion fixtures. This is a verified visual geometry defect, not merely a style proposal.

The Don's two original PBR sleeves now taper inward through the proximal three rings, burying each cap within the existing jacket volume and rolling the partially exposed next ring into the original upper arm. This produces a continuous overlapping shoulder silhouette in character inspection without adding meshes, vertices, transforms, weights, materials or independent shoulder pads. All four weighted garments, 768 garment vertices per hero, elbow and cuff geometry, hand rigs, body scaling, simulation transforms, input, companion behavior, dialogue and save data remain unchanged. The coalition partner and civilians retain their original geometry. The sleeve and torso are still overlapping closed surfaces, not a sewn watertight cloth mesh, scan, collision simulation or a biomechanically validated likeness.

Measured with the actual Three.js r170 CPU-skinned mesh and the unchanged convex jacket ellipsoid, across both roles at 60, 25 and 12.5 Hz. Each role uses its real idle, gait, settling, check-in/injury and recovery transitions (full supported recovery only for the companion). The normalized ellipsoid surface value is 1; values below 1 are inside the jacket. The cap's indexed triangles lie inside the convex analytical surface when all its vertices do.

| Objective seam evidence | Pinned parent | Revised |
|---|---:|---:|
| Sampled frames across six fixtures | 1,566 | 1,566 |
| Exposed proximal cap vertices | 50,112 / 50,112 | 0 / 50,112 |
| Maximum normalized jacket ellipsoid value at caps | 2.016842 | 0.903462 |
| Next-ring vertices inside jacket (of 16 per sleeve, per sampled frame) | 0 | 5–7 |
| Added meshes or garment vertices | 0 | 0 |

Native Node v24.24.0: **82/82** regression tests passed (80 parent groups plus 2 new shoulder groups). The new seam group failed on the pinned parent exactly as measured above; the topology/transform preservation group passed on both. All THE DON JavaScript syntax checks and Python browser harness compilation passed. The isolated checkout's 46 existing THE DON files/tests were blob-SHA verified against the pinned parent before editing. The shared game-input build source was likewise SHA-verified, and the local Three.js bundle matched the pinned r170 package.

Actual Chromium 158.0.8127.0 / Playwright software-WebGL sessions ran the full existing browser smoke harness on both the parent and the candidate, using desktop keyboard and emulated mobile touch input. All four candidate sessions passed with zero page errors, including opening/briefing, character inspection, check-in dialogue/nod, movement, pause/resume, wide view, humor/reflection, and chapter-two memory recovery from seeded local storage. The existing all-chapter CPU tests passed; this is not a complete human playthrough of all nine chapters.

| Viewport | Role | Manual check-in heading error (rad) | Close/wide actor heights (px, player; companion) | Page errors |
|---|---|---:|---|---:|
| 1366×768 | alongside | 0.01419 | 190;214 / 42;44 | 0 |
| 1366×768 | Don | 0.01957 | 190;216 / 42;44 | 0 |
| 390×844 touch | alongside | 0.00191 | 159;176 / 43;46 | 0 |
| 390×844 touch | Don | 0.00438 | 159;177 / 43;46 | 0 |

Fresh before/after character-inspection screenshots were visually reviewed at desktop and touch sizes: the detached-looking high shoulder crowns now read as a joined jacket shoulder with a lower, sloping silhouette. Angular cloth joins remain and the face is still stylized. Reproduce with `node --test the-don-tests/*.test.mjs` and the documented loopback-only `browser_smoke.py` gate. Physical iPhone/Android, controller, GPU performance and full campaign playthrough are unexecuted. The narration manifest still contains zero installed recordings for 230 authored cues; audible narration and recording-driven lip-sync remain unverified. Next priority: facial surface/eyelid and brow continuity in close-up, plus approved original narration installation and playback testing. The arsenal worker's separate branch and all production systems are untouched; no merge or deployment.

## Anatomically attached expressive eyelids — 2026-12-24

At pinned development parent `a63021a4e7258fb3de70d25168c21c7aa1be60f3`, a fresh character-inspection render showed the eyes as separate protruding capsules. The original blink compressed the white/iris aperture but left the tinted ellipsoidal backing socket exposed at full closure. This was objectively reproduced with actual Three.js r170 mesh ray intersections, not inferred from the screenshot alone.

The fictional Don now has two original indexed PBR skin ribbons per eye, each with 17 cross-section samples and three rows. The previously floating lid and exposed socket disc are replaced rather than layered over; each outer rim is buried into the existing head surface, and the upper/lower inner rims follow the existing expressive aperture through blinks and mood changes. The eyes are subtly oriented outward and seated deeper while retaining the existing iris/pupil carrier, bounded gaze, independent blink timing, face morphs and material palette. The Don closes to a 0.006 aperture at peak blink instead of 0.045. Equal-aperture frames avoid rebuilding geometry. The partner and civilian eye presentation is unchanged. The full Don rig remains at 59 meshes and now has 11,681 base mesh vertices (previously 12,361) and 19,364 indexed triangles (previously 20,516); this replaces 680 vertices and 1,152 triangles, not a measured FPS gain. No scan, texture, voice, historical quotation, simulation state, mission, narrative, camera or input change was introduced. The face remains a stylized original likeness.

Objective native Three.js evidence from the committed test's frontal 0.005-head-local-unit sampling grid (640 samples per eye/pose; eye group and head surface included; not screen pixels):

| Measurement across both eyes | Parent | Revised |
|---|---:|---:|
| Exposed tinted socket hits, neutral | 111 / 1,280 | 0 / 1,280 |
| Exposed tinted socket hits, peak blink | 303 / 1,280 | 0 / 1,280 |
| Visible sclera + iris + pupil hits, neutral | 279 / 1,280 | 284 / 1,280 |
| Holes in sampled facial profile | 0 | 0 |
| Attached outer-rim vertices tested, both Don roles and five poses | Not applicable | 680 / 680 |
| Revised rim depth below the actual morphed skin | Not applicable | 0.008120–0.026205 head-local units |

Native Node v24.24.0: **84/84** test groups passed (82 existing and two new; both added groups fail against the pinned parent). Tests measure actual ray hits, visible eye components when open, nearly closed eye surface, finite normals, stable mesh budget, and the outer rim's intersection with the real morphed head, through neutral, warm, concern, resolve and attention poses in both playable roles. Existing nine-episode continuity, recovery, character movement, dialogue, companion gaze and camera regression groups passed. All THE DON JavaScript syntax checks and Python harness compilation passed. All 47 existing isolated source/test files were blob-SHA verified against the pinned development parent before editing, along with the shared input source. Three.js came from the repository-pinned 0.170.0 package.

Actual Chromium 158.0.8127.0 / Playwright software-WebGL browser smoke: **4/4** viewport/role sessions passed with zero page errors at desktop 1366×768 and emulated touch-mobile 390×844. Both roles exercised opening/briefing, keyboard or touch movement, manual dialogue/nod, pause/resume, wide view, character inspection, fictional humor/reflection, and chapter-two memory restored from seeded local storage. Character inspection screenshots were visually reviewed on desktop and mobile; the rim surfaces are more continuous, while the face as a whole is still stylized. The parent focused desktop inspection also passed before the change. Pose-specific peak blink evidence above is CPU geometry, not a captured recording or a hardware render benchmark.

| Viewport | Role | Manual check-in heading error (rad) | Close/wide actor heights (px, player; companion) | Page errors |
|---|---|---:|---|---:|
| 1366×768 | alongside | 0.01605 | 190;214 / 42;43 | 0 |
| 1366×768 | Don | 0.01605 | 190;215 / 42;44 | 0 |
| 390×844 touch | alongside | 0.00304 | 159;176 / 43;46 | 0 |
| 390×844 touch | Don | 0.00491 | 159;177 / 43;46 | 0 |

Reproduce: `node --test the-don-tests/*.test.mjs`, then the loopback-only static-build `browser_smoke.py` gate detailed above. The browser-used shared resources were reconstructed in the local test fixture only.

Main was inspected separately at `e5a13c023fbf4f873c850ac4c8468e40545ba8cf`; it contains older character assets and distinct arsenal/vehicle/garden systems. The development patch changes only the rig, its regression and this evidence. The existing audio draft PR #105 is a separate candidate, not integrated or independently playback-verified here. The isolated narration manifest still has zero installed recordings for 230 authored cues; no audible narration, generated voice or recording-driven lip-sync is claimed. Physical phones/controllers, hardware GPU performance, full nine-episode human playthrough and the production-level release gate remain unexecuted. Next priority: approved recording reconciliation with the audio candidate, real playback and audio-driven facial timing; then the remaining stylized brow/nose/cheek continuity. No merge or deployment.

## Continuous sculpted nasal relief — 2026-12-24

Pinned isolated parent `4fd034f1a40a0a7082fe3a73f899219c0deeacd4`; main was separately inspected at `2fbae9bff6cc94ccb3ff21ec2281ae364ac20415` (the older segmented nose remains there). Fresh character-inspection renders of the pinned development parent showed a separate capsule-like bridge above an obvious detached-looking oval tip. The parent also had two individual shaded nostril ellipsoids. These overlapping objects were not part of the existing deformable facial skin, producing abrupt depth changes where their visible outlines met the head.

This milestone removes those four Don-only primitives and sculpts a tapered bridge, continuous tip, two nasal wings and small lower recesses into the existing indexed PBR head itself. Nonuniform spherical sampling concentrates Don-only topology around the central face, retaining support around the temples, rear and neck. The same four absolute position/normal morphs now include this surface. The coalition partner and civilians keep their existing geometry and all other character/control, campaign, regional scenery, dialogue, memory, save and narration code remains unchanged. This is original stylized geometry; it is not a scan, measured likeness, texture or biometric reconstruction.

Actual native Three.js r170 ray measurements at a 0.005-head-local-unit grid spacing across a fixed nasal region, including the actual geometry of the parent head and four nasal components:

| Measurement | Pinned parent | Revised |
|---|---:|---:|
| First ray hits on nasal primitives separate from deformable skin | 721 / 1,189 | 0 / 1,189 |
| Holes in sampled anterior profile | 0 | 0 |
| Largest adjacent ray depth step (head-local units) | 0.053134 | 0.011485 |
| Maximum nasal relief over analytical baseline face | 0.078705 | 0.077150 |
| Separate nose meshes | 4 | 0 |
| Total Don mesh objects | 59 | 55 |
| Don base mesh vertices | 11,681 | 12,105 |
| Don indexed triangles | 19,364 | 20,484 |

The sampled largest depth step fell approximately 78.4%, while maximum protrusion is comparable. The new profile is integrated, not just masked by more meshes. The authored topology choice adds 424 net vertices and 1,120 triangles; no FPS gain is claimed. Across two role fixtures and five expression targets, actual skin ray protrusion remained 0.076987–0.077351 at the tip and 0.042413–0.045833 at the wings. The partner's original head remains 1,617 vertices and the civilian head 825. Both new groups fail on the pinned parent and pass against the candidate; existing garment and morph budget assertions were explicitly adjusted for the Don-only geometry. Native Node v24.24.0: **86/86** test groups passed, including eyelid attachment/closure, bounded facial morphs, role movement, recovery, campaign continuity, dialogue and narration regressions. All JavaScript syntax checks and Python browser harness parsing passed. The isolated source/test fixture was fetched at the pinned commit; 48 original files were checked against their recorded blob SHAs before edits, with the shared input source independently SHA-verified and Three.js supplied from the package-pinned 0.170.0 build.

Actual Chromium 158.0.8127.0 / Playwright software-WebGL smoke passed all four independent candidate sessions with zero page errors; desktop used keyboard movement and touch-mobile used emulated touch. Opening/briefing, character inspection, check-in dialogue/nod, movement, pause/resume, wide view, fictional humor/reflection and chapter-two memory restoration were exercised in both roles.

| Viewport | Role | Manual check-in heading error (rad) | Close/wide actor heights (px, player; companion) | Page errors |
|---|---|---:|---|---:|
| 1366×768 | alongside | 0.02127 | 190;213 / 42;43 | 0 |
| 1366×768 | Don | 0.02005 | 190;215 / 42;44 | 0 |
| 390×844 touch | alongside | 0.00116 | 159;175 / 43;46 | 0 |
| 390×844 touch | Don | 0.00528 | 159;177 / 43;46 | 0 |

Parent desktop inspection and all four candidate character-inspection screenshots were visually reviewed. The bridge now flows into the face and nose tip rather than appearing as two stacked pieces. The brows, mouth, skin detail and hair remain visibly stylized. Reproduce with `node --test the-don-tests/*.test.mjs` and the documented loopback-only `browser_smoke.py` gate. This run does not establish real phone/controller operation, hardware GPU frame time, a full nine-episode playthrough or production release readiness.

The isolated narration manifest continues to list **0 installed recordings for 230 authored cues**. Separate audio PR #105 (head `b29972b48883e69d31aa88e2a543b91ae6cc2338`) reports 30 audio assets but targets main and uses a text-keyed `cues`/music manifest instead of this branch's `clips` catalog; importing the manifest alone would not install or verify all recordings. It was inspected only at the metadata/manifest level, not merged, fetched for playback, or independently audio-verified. Next priority: reconcile approved original voice recordings against the exact development catalog and validate audible playback and measured speech-to-face timing; improve remaining floating-looking brow/lip silhouettes. No simulated state is actual consciousness, and no new real-person quotations or biography were added. Development branch only; no merge or deployment.

## Surface-conforming expressive brows — 2026-12-24

Pinned isolated parent `622cbdb5bbda69a8c11a1d4f2bd3c26bbace163e`; main separately inspected at `298db0b170c10078df566642233df9eb30d59317` (it retains the earlier solid capsule brows). The parent desktop character-inspection render shows two visibly raised, oval brows; their front profile has excessive separation from the forehead, particularly at the outer ends. This is measured against the actual morphed head surface, not a subjective likeness score.

Replace only the Don's two brow capsules with original tapered, gently arched, five-row indexed PBR relief surfaces. Each uses the very same silent-expression height and tilt controls, including the injury blend. A cached triangle lookup interpolates the real deformed head triangles under the brow; the perimeter is tucked into the skin and its center remains visible. It blends only an anterior mesh patch, reuses the previous containing triangle and skips equal-pose updates. The partner and civilian rigs are unchanged. This is not a scan, strand-by-strand hair simulation or biometric likeness. No new third-party assets, changes to dialogue, geography, audio, simulation, input, camera, gameplay or saves.

Native Three.js r170 measurements: 429 frontal ray positions per eyebrow on a fixed brow-local X/Y grid (0.004 head-local-unit spacing with animated translation/rotation; no parent ellipsoid scale applied). Visible means the brow ray depth exceeds skin by 0.0005; elevated samples exceed skin by 0.015.

| Objective brow evidence | Pinned parent | Revised |
|---|---:|---:|
| Elevated samples | 340 / 858 | 0 / 858 |
| Visible brow samples | 408 / 858 | 301 / 858 |
| Maximum front-profile lift | 0.067998 | 0.006046 |
| Skin-profile holes | 0 | 0 |
| Total Don mesh objects | 55 | 55 |
| Don base vertices | 12,105 | 11,833 |
| Don indexed triangles | 20,484 | 20,036 |

The largest measured brow protrusion fell about 91.1%; the thinner visible coverage is intentional. Across both roles, 52 sampled neutral/warm/concern/resolve/attention and blended-injury/recovery poses yielded 1,560 actual skin-depth vertex checks. Sampled edge relief ranged from -0.001800003 to -0.001799997 and center relief from 0.003822220 to 0.006700000 head-local units. Both new test groups fail on the parent and pass on the revised rig; no hardware FPS improvement is inferred from reduced geometry.

Native Node v24.24.0: **88/88** test groups passed (86 parent plus two new); all THE DON JavaScript syntax checks and Python harness parses passed. All 49 existing isolated source/test files were verified by Git blob SHA against the pinned parent before editing, as were the package manifest and shared input source; Three.js was reconstructed from the package-pinned 0.170.0 offline tarball. Parent desktop/alongside browser smoke passed before refactoring; after its screenshot was obtained, further redundant parent sessions were stopped to prioritize full candidate testing.

Actual Chromium 158.0.8127.0 / Playwright software-WebGL browser smoke: **4/4** candidate sessions passed with zero page errors. Desktop used a keyboard and mobile used emulated touch, testing both playable roles. Each exercised opening/briefing, movement, check-in dialogue/nod, pause/resume, wide and character-inspection cameras, humor/reflection and chapter-two memory restored from seeded local storage. All four character inspection screenshots and the parent desktop capture were visually reviewed: the thinner brow relief sits along the forehead rather than reading as a separate oval above the face. The rest of the character remains visibly stylized.

| Viewport | Role | Manual facing error (rad) | Close/wide player; companion height (px) | Page errors |
|---|---|---:|---:|---:|
| 1366×768 desktop | alongside | 0.01545 | 190;214 / 42;44 | 0 |
| 1366×768 desktop | Don | 0.01888 | 190;215 / 42;44 | 0 |
| 390×844 touch | alongside | 0.00144 | 159;176 / 43;46 | 0 |
| 390×844 touch | Don | 0.00063 | 160;176 / 43;46 | 0 |

Reproduce with `node --test the-don-tests/*.test.mjs` and the documented loopback-only `browser_smoke.py` gate. Remaining checks: native phone/controller hardware, GPU performance, human playthrough of all nine episodes, and the production release gate. The complete character is still stylized: mouth, cheek folds, hair, skin detail and clothing need additional passes.

The development narration manifest contains **0 installed recordings for 230 prepared cues**, and the UI reports narration unavailable. Audio PR #105 is open (head `b29972b48883e69d31aa88e2a543b91ae6cc2338`, base main; 30 recorded audio files listed in its diff), not merged or compatible-verified against this branch's clip catalog. Await safe reconciliation and actual playback; no lip synchronization, imitated real voice or actual consciousness is claimed. This isolated brow change neither imports the audio candidate nor touches other games or concurrent workers. Next priorities: reconcile original voice recordings into the isolated catalog, test audible narration and real timing on device; then integrate mouth contours into the face surface. No merge or deployment.

## Surface-conforming expressive mouth — 2026-12-24

Pinned isolated parent `97a3d39b6ea58a6f494e438cef9d4b316567e2d4`; main was separately inspected at `bd9b1d3256770dc0d58e050265d4e688223707ab`, where the earlier lip ellipsoids remain. The parent desktop inspection capture showed two distinct protruding lip capsules. Actual frontal ray sampling reproduced the separation: 366 sampled locations rose more than .015 head-local units above the deformable skin.

Replace only the Don's five raised lip/corner primitives with three original indexed PBR ribbons, a tapered upper and fuller lower lip plus a muted seam. Their depth is interpolated from the actual blended skin triangles with the previously validated cached front-surface sampler, generalized to a second bounded patch. Outer edges are tucked into the skin and inner edges overlap the seam. Existing smile/concern width, corner height, and injury aperture controls remain; the visual seam is a silent expression accent, not an open oral cavity, jaw simulation or timing-driven viseme. Other rigs retain all five original primitives. No external likeness assets, audio, dialogue, gameplay, geography, save, controller or other-game changes.

Native Three.js r170 frontal ray measurements at 0.004 head-local-unit spacing, fixed neutral mouth region (41 columns × 21 rows):

| Objective mouth evidence | Parent | Candidate |
|---|---:|---:|
| Samples with relief above .015 | 366 / 861 | 0 / 861 |
| Visible samples above skin by .0005 | 411 / 861 | 255 / 861 |
| Visible dark seam samples | 33 | 41 |
| Maximum relief | .034745229 | .007218015 |
| Skin ray misses | 0 | 0 |
| Don mouth mesh objects | 5 | 3 |
| Total Don mesh objects | 55 | 53 |
| Don base vertices | 11,833 | 11,053 |
| Don indexed triangles | 20,036 | 18,756 |

Peak measured mouth relief fell approximately 79.2%; less visible lip coverage is intentional. Across both role fixtures and 52 neutral/warm/concern/resolve/attention and blended-injury/recovery poses, 1,560 actual skin ray/vertex checks measured lip edge relief from -.001800010 to .001400009 and center relief from .004916976 to .007400008. Both new regression groups failed against the pinned parent and passed on the candidate. The garment mesh budget assertion was adjusted only for the two removed corner meshes. The reduced geometry is not a measured frame-rate gain.

Native Node v24.24.0: **90/90** test groups passed (88 baseline plus two new), including brow and nose continuity, gait, garment/hand, recovery, character state, dialogue, narration and campaign regressions. All THE DON JavaScript source syntax checks and Python harness parses passed. 50 original scoped files (including the README, source, regional map, narration data and tests), the package manifest and shared Blueback input source were independently Git blob-SHA checked against the pinned parent; the fixture uses package-pinned Three.js 0.170.0.

Actual Chromium 158.0.8127.0 / Playwright software-WebGL browser smoke: **4/4** candidate sessions passed with zero page errors. Each session exercised Episode 1 opening/briefing, check-in and nod, keyboard or emulated-touch movement, wide and close camera, pause and inspection, resume, fictional humor/reflection and restoration of chapter-two simulated memory from seeded local storage.

| Viewport | Role | Manual check-in heading error (rad) | Close/wide player; companion height (px) | Page errors |
|---|---|---:|---:|---:|
| 1366×768 desktop | alongside | 0.01818 | 190;211 / 42;43 | 0 |
| 1366×768 desktop | Don | 0.01849 | 190;216 / 42;44 | 0 |
| 390×844 touch | alongside | 0.00010 | 159;175 / 43;46 | 0 |
| 390×844 touch | Don | 0.00486 | 159;177 / 43;46 | 0 |

The actual parent desktop character capture and all four candidate inspection captures were visually reviewed: pronounced lip capsules have been replaced by a shallower continuous contour. The result is not photorealistic. Reproduce with `node --test the-don-tests/*.test.mjs` and the documented loopback-only `browser_smoke.py` gate. Physical phone/controller hardware, hardware GPU frame time, complete human playthrough of all nine episodes, and the production release gate remain unexecuted.

The isolated narration manifest still has **0 installed recordings for 230 prepared cues**. Audio PR #105 remains open at `b29972b48883e69d31aa88e2a543b91ae6cc2338` targeting main, and reports 30 recorded audio assets. It was inspected at the metadata level, not merged or playback-tested. The priority remains reconciliation of approved original recordings with this branch's catalog and audible playback/actual speech-to-face timing verification. The face is still stylized, with visible cheek-fold and hair geometry that need subsequent passes; none of these expression states represents consciousness or a verified real-person likeness. No merge, deployment, or other-game changes.

## Continuous expression-aware cheek relief — 2026-12-25

Pinned isolated parent `3a8fdefde7bd9308e387db68d5dbbcfeb8ffcf86`; main separately inspected at `dab425b578b705f498b7ca9258644a03fe6e27ce` (its direct raised cheek primitives remain). The parent inspection capture showed two thin scar-like marks on either cheek, caused by separate tinted ellipsoid meshes. Frontal ray measurements established that these meshes were raised above the actual deformable head rather than part of the skin.

Replace the two Don-only cheek capsules with continuous original nasolabial relief on the existing indexed PBR skin: a smoothly tapered shallow depression and small adjacent cheek volume. The warm and concern position/normal morphs carry additional bounded crease depth; no extra runtime mesh or animation path is introduced. The partner/civilian rigs, all gameplay, nine-episode continuity, cameras, input, geography, fictional dialogue and save behavior are unchanged. This is authored stylization, not a measured likeness, scan, texture or simulation of consciousness.

| Neutral frontal ray evidence (0.005 head-local unit grid, 775 samples per side) | Parent | Candidate |
|---|---:|---:|
| First hits on separate cheek capsules | 46 / 1,550 | 0 / 1,550 |
| Maximum capsule lift above skin | .028769351 | 0 |
| Largest adjacent visible depth step | .031397366 | .006331367 |
| Skin/profile misses | 0 | 0 |
| Lowest local depth relative to smooth analytical envelope | -.000626657 | -.006917660 |
| Highest outer-cheek depth relative to smooth envelope | -.000027569 | .004197085 |
| Don total mesh objects | 53 | 51 |
| Don base vertices | 11,053 | 10,611 |
| Don indexed triangles | 18,756 | 18,052 |

Largest adjacent depth step reduced about 79.8%. Across both roles, 52 sampled neutral/warm/concern/resolve/attention and blended injury/recovery states yielded 7,800 ray checks without holes and a maximum adjacent cheek depth step of .004388942. Ten selected skin vertices show additional actual warm and concerned morph relief of up to -.003938987 and -.001969491 respectively beyond the original broad expression, instead of effectively zero. All three new tests fail on the pinned parent and pass on the revised rig. Native Node v24.24.0: **93/93** test groups passed, including existing nine-episode, both-mode, companion, recovery, expression, gait, garment, narration and dialogue regressions. All scoped JavaScript syntax checks and Python harness compilation passed. All 53 scoped source/test/shared/manifest files were verified against the pinned commit's Git blob SHAs before edits; local Three.js came from the pinned 0.170.0 package. Reduced mesh count is not evidence of hardware frame-rate improvement.

Actual Chromium 158.0.8127.0 / Playwright software-WebGL isolated browser smoke: **4/4** candidate sessions passed, with zero page errors. Desktop keyboard and emulated mobile touch exercised both playable roles, Episode 1 opening/briefing, manual dialogue and nod, movement, wide/close camera, pause/inspection/resume, fictional humor/reflection and chapter-two simulated memory restored from seeded local storage.

| Viewport | Role | Manual check-in heading error (rad) | Close/wide player; companion height (px) | Page errors |
|---|---|---:|---|---:|
| 1366×768 desktop | alongside | .01915 | 190;212 / 42;43 | 0 |
| 1366×768 desktop | Don | .01115 | 190;214 / 42;43 | 0 |
| 390×844 touch | alongside | .00095 | 159;176 / 43;46 | 0 |
| 390×844 touch | Don | .00195 | 159;176 / 43;46 | 0 |

The parent desktop alongside capture and all four candidate inspection captures were reviewed: the scar-like separate marks are replaced by subtle lighting across the cheek surface. The character still looks stylized, especially hair, eyes, neck and clothing. Reproduce with `node --test the-don-tests/*.test.mjs` and the documented loopback-only `browser_smoke.py` gate. Actual phone/controller hardware, GPU frame time, full human nine-episode playthrough and production release remain unexecuted.

The isolated narration manifest still has **0 installed recordings for 230 prepared cues**, directly verified. Audio PR #105 remains open at `b29972b48883e69d31aa88e2a543b91ae6cc2338` on a separate branch targeting main, not imported or playback-verified; reconcile approved, original recordings with this branch's different clip catalog before actual speech-to-face timing. No new quotation, biography, external reference asset, other-game change, merge or deployment. Next priority is audible narration reconciliation and measured speech timing, followed by character hair/neck/eye detail.


## Recorded narration reconciliation and media-clock facial articulation — 2026-12-25

Pinned isolated parent `7fa9f2823b4060781bcf83b61462aefda91db517` had 0 installed recordings/230 prepared cues. The prior original audio candidate PR #105, commit `b29972b48883e69d31aa88e2a543b91ae6cc2338`, was inspected directly. Its campaign.js blob (`b1d38e5d38679508a349b490212c0e98b0d7f39b`) exactly matches the isolated branch, including the opening and nine briefing scripts; 19 additional assets map by exact authored caption/debrief text. The new manifest references the isolated catalog's own filenames and exact keys. All 29 source audio blobs were fetched, SHA/size verified and copied unchanged (nine briefings, nine endings, opening, failure, seven mission cue recordings, two fictional Don check-ins). The source score was deliberately excluded, and no other source/music/quotes, gameplay or account changes were imported. **Source-script agreement and actual decode/playback were checked; the recordings' word-by-word transcript and acoustic quality still need human listening review.** Audio provenance and waveform evidence are in narration/reconciliation.json.

| Objective evidence | Pinned parent | Candidate |
|---|---:|---:|
| Installed catalog recordings | 0 / 230 | 29 / 230 (12.6%) |
| Campaign opening/briefing/debrief/failure audio entries | 0 / 20 | 20 / 20 |
| Fictional check-ins with measured mouth articulation | 0 | 2 |
| Total unchanged original voice bytes | 0 | 2,932,060 |
| Total decoded voice seconds | 0 | 485.88 |
| Don lip seam scale, silence to peak | .004 fixed (healthy) | .004–.014 |

All 29 MP3s were independently decoded as 16kHz mono float PCM using FFmpeg; all contain measurable nonzero signal. RMS range -20.63 to -16.64 dBFS, maximum float-decoded peak +1.44 dBFS (MP3 overshoot is possible); the game applies HTMLMediaElement volume .75 where supported (not a hardware limiter or guarantee for iOS). Two fictional check-ins are 6.68s and 6.66s, with first/last active energy windows .36–6.04s and .32–6.08s respectively. A small 40ms RMS-envelope module uses actual media currentTime, not a wall-clock oscillator; normalized energy only opens the existing surface-conforming lip seam for the healthy, fictional Don companion when the exact current caption matches the active audio source. No phoneme/viseme alignment, real-person voice imitation, or conscious behavior is claimed. Media pause/stop/mute, buffering checks, wrong role, narrator, stale caption and injury keep the articulation inactive. Existing caption duration for those two clips is extended to at least measured duration plus .15s; important mission/recovery events can still preempt. Partner/civilian geometry, mission state, local saves, input, controls, camera, simulated continuity and external games are unchanged. The 180 face-surface ray/vertex checks with measured amplitude yielded attached lip relief from -.001800009 to .007400007 head-local units.

Actual regression: 93/93 prior isolated Native Node v24.24.0 groups passed on the parent; candidate **96/96** passed (including exact recording hash/key and speech/role/geometry tests). JavaScript syntax checked. FFmpeg waveform checks with independently recomputed envelope levels: **29/29**. All 53 isolated pre-edit files checked against pinned Git blob SHAs, shared game-input independently matched, Three.js pinned 0.170.0. No full Blueback build/CI executed.

Actual Chromium 158.0.8127.0 / Playwright software WebGL local browser (no autoplay-policy override): parent desktop and emulated touch-mobile booted but showed narration unavailable; explicit opening request displayed the missing-recording dialog and created zero media elements. Candidate each profile used the real buttons to play the opening, first briefing and first recorded manual check-in, with actual media currentTime progression and measured Web Audio analyzer signal; pause froze media time, resume continued, mute stopped it. Media analysis was diagnostic-only, no microphone or speaker-loopback monitoring.

| Actual playable check-in sample | Desktop 1366×768 | Touch-mobile 390×844 |
|---|---:|---:|
| Speech samples with matching caption | 39 | 39 |
| Peak sampled analyzer RMS | .27413 | .22049 |
| Lip seam scale | .004–.014 | .004–.014 |
| Paused audio time | 3.701s | 3.375s |
| Resumed audio time | 3.760s | 3.397s |
| Uncaught page errors | 0 | 0 |

Existing isolated browser smoke also passed **4/4** independent desktop/mobile × both roles (Episode 1 start, actual keyboard/emulated touch movement, manual dialogue/nod, close/wide camera, pause/inspection/resume, humor/reflection, chapter-two seeded memory). All four sessions had zero uncaught page errors; desktop inspection captured original stylized rig, still far from photorealistic, particularly hair and collar detail. This is not actual speaker listening, hardware validation, phoneme lip sync, FPS evidence, all-nine full playthrough, or a production release. The second voiced check-in was verified at decode/clock/rig-test level, not via the actual UI. 201/230 prepared cues remain missing; no coalition-partner voice, humor/side-operation speech, or score was installed in this milestone. User-selected voice/rights and real listening/word-level/physical devices remain release gates. Reproduce with `node --test the-don-tests/*.test.mjs`, `python the-don-tests/verify_reconciled_audio.py`, and loopback-only `reconciled_audio_browser.py` plus existing `browser_smoke.py`; see docs/realism-evidence/2026-12-25-don-narration/browser-results.json. Rotation ledger: docs/realism-coverage.md. Next candidate GENINE on its own isolated branch; retain THE DON dedicated work thereafter. No merge or deployment.

## Credits and boundaries
Original Howard Rice Media / Blueback Gaming story and implementation. See campaign.js for factual biographical source links and separately labeled fictional dialogue. The titular public figure is not represented as actually having served in this fictional conflict. Enemies are machines in imaginary arenas. Existing games, backend and payment systems remain untouched.

## Latest-visible gameplay narration — 2026-12-27
A new important or unrecorded gameplay caption now preempts obsolete recorded audio; repeating a visible caption does not restart or queue duplicates. All nine recorded gameplay cue durations are budgeted from the verified original decoded recordings. Pause/restore, exact media-clock facial articulation, briefings, ending and explicit replay remain distinct. Same 29/230 original installed recordings, 201 outstanding. Detailed original and paired actual desktop/touch regression evidence, current portfolio ledger and limitations: [caption-sync milestone](../../docs/realism-evidence/2026-12-27-don-caption-sync/README.md). Reserve only; no release.
