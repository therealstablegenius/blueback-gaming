# Blueback world quality • 25 December 2026, Kansas City

## Anchorage • shared Truth Ave runtime

The player can pause, request separate observations, and resume even when the network fails. In the unmodified eight-second version, all three real SWPC attempts through the test proxy timed out. Resume worked three times. An isolated sixteen-second allowance returned a real 0.00 reading in 9.5 seconds. The follow-up changes one runtime timeout only. [Regional evidence](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51897462012/artifacts/17891619864) and [shared visual tests](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51897461881) both passed on 6efd705. There is no visual or speed gain claimed for the world itself. See [the initial release with checks](https://github.com/therealstablegenius/blueback-gaming/pull/208#issuecomment-8084458478) and [the slow-response regression](https://github.com/therealstablegenius/blueback-gaming/pull/212).

**Priorities**

1. Reproduce the radio panel covering the lower-right corner of the upper task panel on the 1280×720 night spawn. In the capture the hash-fragment progress region competes with the radio panel. Reserve non-overlapping space, preserve captions, Move, audio and all tasks. Test at 200% text size, both mobile orientations, remapped keys and with reduced motion.
2. Profile the first street on physical integrated and discrete GPUs and a midrange phone. Separate the CPU simulation, renderer, GPU and first shader costs. Check detail tiers, shadow coverage, resolution changes and long frames before adding effects. Instrument the difference between simulation Hz and presented frames.
3. The safe-house facade has repeated flat window rectangles and a uniform bright door against very dark pavement. Test recessed frames, material roughness variation, edge bevels and grounded contact lighting within a measured draw budget. Calibrate sRGB albedo, linear data maps, metallic/roughness and image-based lighting against [Three.js material guidance](https://threejs.org/docs/pages/MeshStandardMaterial.html). Check normal and low tiers side by side. No new art, audio, maps or third-party game assets used.
4. Validate street shapes and elevations at the safe house, Ship Creek and depot with an independent open map before publishing accuracy. [Tour config](../../axiom0-casino/floor/werewolf-tour.js) places the safe house at 61.2196, −149.8940. HUD spawn read 61.219555, −149.894000, roughly 5 m from the configured target, consistent with the in-game 5 m marker. This measures internal consistency only. The [rail operator](https://alaskarailroad.com/ride-a-train/depot-locations) lists the depot at 411 West 1st Avenue. Building footprint and route error remain unmeasured.

## Reproduce the baseline

Use fresh Chromium 158.0.8127.0, 1280×720 CSS pixels, DPR 1, low, reduced motion, empty session, [Anchorage](https://bluebackgaming.com/casino-floor/truth-ave.html?city=anc&quality=low). AMD EPYC 9V74 host, Linux, ANGLE Vulkan SwiftShader software renderer, no exposed hardware GPU. Managed test proxy with browser certificate exception. Only first-party scene GETs allowed during timing, excluding media, API writes, sockets and unrelated third parties. Thus times are diagnostic and cannot establish ordinary player experience.

Start once enabled and wait for running. Idle 3 s, clear a requestAnimationFrame timestamp buffer, wait 14.5 s wall time and difference successive callback timestamps. Inspect drawing buffer, JS heap, HUD, pause with P. Separate pause checks use 390×844 and 844×390 touch emulation and 1280×720 keyboard. Expand Global space weather below Resume, check once, observe delayed/offline status, resume. [Automation](../../deploy/check-anchorage-gauge.mjs) uses synthetic readings for deterministic layout and privacy checks.

| Measurement | Single observation |
|---|---|
| Ready at first detected enabled start | 24.898 s from navigation, includes proxy delays |
| Largest WebGL buffer at sample end | 1152×648 vs 1280×720 viewport |
| Callback sample | 18 gaps spanning 11.6661 s, 1.54 callbacks/s over span |
| Median / nearest-rank p95 | 566.7 / 1266.6 ms. With n=18 p95 equals the maximum |
| Gaps above 16.67 ms | 18/18. No 60 FPS hardware conclusion |
| Approximate JS heap | 53.5 MB, excludes GPU and total process memory |

The measured intervals in ms were `1266.6,599.9,583.4,466.6,1066.7,533.3,1066.5,550,1250,433.3,800,50,50,616.6,1216.6,466.7,516.6,133.3`. No input-to-photon measurement. Repeat at least three warmed 60 s traces per matched device before ranking performance.

## Dated genre scorecard

[Krunker](https://store.steampowered.com/app/1408720/Krunker/) is a released PC first-person action reference with documented movement, map creation and multiplayer discovery. Its published low 720p target is a reference only. The game was not run. Art styles and modes differ. No comparative frame, latency, accessibility or quality rankings can be justified from the product page.

| Dimension | Blueback observation | Comparison |
|---|---|---|
| Material, geometry, lighting | Repeated facade, low separation at street level. Source uses ACES filmic and adaptive resolution. No verified GI, physically accurate reflections or HDR output | Unverified |
| Characters, rig, camera, effects | Playable first-person spawn, no suitable full gait or close-up sample | Unverified |
| Depth and feel | Nine objectives shown, loadout hints and a 5 m marker. No full mission played | Unverified |
| User-authored map discovery | No editor or custom-map browser found in the sampled onboarding or pause flow. Krunker documents custom maps and server discovery | Below benchmark in that specific discovery flow only |
| Keyboard and touch | Pause and resume tested. Emulated tap plus keyboard pause is not proof of a full touch-only route | Unverified |
| Onboarding, navigation and accessibility | Caption box, visible Resume and labeled status. Mission panel partly covered. Screen reader, magnification and end-to-end remapping pending | Unverified |
| Latency, frame stability, load, memory | Software sample above, no matched device test | Unverified |
| Sound, save, recovery | No audio listening or save persistence check. Missing provider data did not prevent resuming | Unverified |
| Multiplayer, network and reliability | Offline solo, sockets blocked. No peer, recovery or long soak evidence | Unverified |
| Map fidelity | Internal spawn distance agrees. External street alignment pending | Unverified |
| Casino demo and receipts | Outside this scene. Separate no-wager review pending | Unverified |

**Outperforming** — none established. **Comparable** — none established by matched trials. **Below benchmark** — discoverability above only. **Unverified** — remaining comparative dimensions.

## Portfolio coverage and rotation

Index from [redirects](../../src/site-assets.ts), live lobby and casino-floor navigation. One short route per shared destination where possible. Includes modes and candidate scenes, not a count of distinct released games. External services, administrative pages and utilities excluded. Source snapshot 2107d95, runtime checks across the period of #208 and #212. Reconcile new aliases, unlinked builds and in-development games at each pass. HTTP success means reachability only. An inventory entry has no measured score. Do not borrow scores between cities.

Order of nine ratings is materials, geometry, lighting, character motion, camera, input, UI, pacing/scalability, regression safety. **U** unverified, **0** blocked, **1** visible major gap, **2** functional with incomplete evidence, **3** polished under repeated representative checks, **4** measured and benchmarked on matched devices. The Anchorage performance score applies only to this software profile. No composite. Next rotate through classic 777 and receipts, dominoes and solitaire, Oracle and hallway, Killa City, highway and diesel, then oldest untested routes in order. A confirmed blocker moves ahead of the queue. Keep one untested game in each rotation.

| Route or mode | Coverage | Ratings | Next test |
|---|---|---|---|
| [/genine](https://bluebackgaming.com/genine) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/the-don](https://bluebackgaming.com/the-don) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/slaughterhouse9](https://bluebackgaming.com/slaughterhouse9) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/truth-ave](https://bluebackgaming.com/truth-ave) | HTTP 200 | U × 9 | P1 · Static anchors, traversal, LOD and motion comfort |
| [/npc-reactions](https://bluebackgaming.com/npc-reactions) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/kc-3d](https://bluebackgaming.com/kc-3d) | HTTP 200 | U × 9 | P1 · Static anchors, traversal, LOD and motion comfort |
| [/tour](https://bluebackgaming.com/tour) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/3rd-district](https://bluebackgaming.com/3rd-district) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/truthave](https://bluebackgaming.com/truthave) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/killa-city](https://bluebackgaming.com/killa-city) | Mobile document | U × 9 | P1 · Arena controls and latency, reconnect and spawn safety |
| [/crossroads](https://bluebackgaming.com/crossroads) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/slaughterhaus-8](https://bluebackgaming.com/slaughterhaus-8) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/alone](https://bluebackgaming.com/alone) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/magic-girl-black](https://bluebackgaming.com/magic-girl-black) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/doobeflunkin](https://bluebackgaming.com/doobeflunkin) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/institute](https://bluebackgaming.com/institute) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/practice](https://bluebackgaming.com/practice) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/osats](https://bluebackgaming.com/osats) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/ales-circle](https://bluebackgaming.com/ales-circle) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/badly-broken](https://bluebackgaming.com/badly-broken) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/heavell](https://bluebackgaming.com/heavell) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/stl-nights](https://bluebackgaming.com/stl-nights) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/wicked-cricket](https://bluebackgaming.com/wicked-cricket) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/infinite-queen](https://bluebackgaming.com/infinite-queen) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/the-things-we-keep](https://bluebackgaming.com/the-things-we-keep) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/black-salt](https://bluebackgaming.com/black-salt) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/black-salt-2](https://bluebackgaming.com/black-salt-2) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/black-salt-3](https://bluebackgaming.com/black-salt-3) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/causeway](https://bluebackgaming.com/causeway) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/mall](https://bluebackgaming.com/mall) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/drag](https://bluebackgaming.com/drag) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/fleet](https://bluebackgaming.com/fleet) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/last-exit](https://bluebackgaming.com/last-exit) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/cave-kit](https://bluebackgaming.com/cave-kit) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/cave-world](https://bluebackgaming.com/cave-world) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/prison-sim](https://bluebackgaming.com/prison-sim) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/underground](https://bluebackgaming.com/underground) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/courtroom](https://bluebackgaming.com/courtroom) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/dungeon](https://bluebackgaming.com/dungeon) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/crossing](https://bluebackgaming.com/crossing) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/prison-werewolf](https://bluebackgaming.com/prison-werewolf) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/london](https://bluebackgaming.com/london) | HTTP 200 | U × 9 | P1 · Static anchors, traversal, LOD and motion comfort |
| [/dubai](https://bluebackgaming.com/dubai) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/cape-town](https://bluebackgaming.com/cape-town) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/tokyo](https://bluebackgaming.com/tokyo) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/anchorage](https://bluebackgaming.com/anchorage) | Sampled | 1/1/1/U/2/2/1/1/2 | P0 · HUD overlap, proxy timeout, frame pacing |
| [/world-tour](https://bluebackgaming.com/world-tour) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/st-louis](https://bluebackgaming.com/st-louis) | HTTP 200 | U × 9 | P1 · Static anchors, traversal, LOD and motion comfort |
| [/columbia](https://bluebackgaming.com/columbia) | inventory | U × 9 | P1 · Static anchors, traversal, LOD and motion comfort |
| [/keeper-of-the-rage](https://bluebackgaming.com/keeper-of-the-rage) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/estates](https://bluebackgaming.com/estates) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/dive](https://bluebackgaming.com/dive) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/she-devil](https://bluebackgaming.com/she-devil) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/paseo](https://bluebackgaming.com/paseo) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/prospect](https://bluebackgaming.com/prospect) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/heist](https://bluebackgaming.com/heist) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/train](https://bluebackgaming.com/train) | HTTP 200 | U × 9 | P1 · Static anchors, traversal, LOD and motion comfort |
| [/river-run](https://bluebackgaming.com/river-run) | HTTP 200 | U × 9 | P1 · Static anchors, traversal, LOD and motion comfort |
| [/i70](https://bluebackgaming.com/i70) | HTTP 200 | U × 9 | P1 · Static anchors, traversal, LOD and motion comfort |
| [/jefferson-city](https://bluebackgaming.com/jefferson-city) | inventory | U × 9 | P1 · Static anchors, traversal, LOD and motion comfort |
| [/cabinet](https://bluebackgaming.com/cabinet) | inventory | U × 9 | P2 · Demo label, control state and receipt clarity without wagers |
| [/cabinet?mode=classic](https://bluebackgaming.com/cabinet?mode=classic) | inventory | U × 9 | P1 · Demo label, control state and receipt clarity without wagers |
| [/cabinet?mode=royale](https://bluebackgaming.com/cabinet?mode=royale) | inventory | U × 9 | P2 · Demo label, control state and receipt clarity without wagers |
| [/casino-floor/#/chess](https://bluebackgaming.com/casino-floor/#/chess) | inventory | U × 9 | P2 · Tile/card readability, legal selection and reconnect |
| [/casino-floor/#/dominoes](https://bluebackgaming.com/casino-floor/#/dominoes) | inventory | U × 9 | P1 · Tile/card readability, legal selection and reconnect |
| [/casino-floor/#/floor](https://bluebackgaming.com/casino-floor/#/floor) | inventory | U × 9 | P2 · Demo label, control state and receipt clarity without wagers |
| [/casino-floor/#/hallway](https://bluebackgaming.com/casino-floor/#/hallway) | inventory | U × 9 | P1 · Doors, decor, keyboard focus, Ezmerelda |
| [/casino-floor/#/walk](https://bluebackgaming.com/casino-floor/#/walk) | inventory | U × 9 | P1 · Oracle, avatar movement, captions and transitions |
| [/casino-floor/sunken-town.html](https://bluebackgaming.com/casino-floor/sunken-town.html) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/nasa-maps/index.html](https://bluebackgaming.com/nasa-maps/index.html) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/orbital.html](https://bluebackgaming.com/orbital.html) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/room?game=baccarat](https://bluebackgaming.com/room?game=baccarat) | inventory | U × 9 | P2 · Demo label, control state and receipt clarity without wagers |
| [/room?game=bid-whist](https://bluebackgaming.com/room?game=bid-whist) | inventory | U × 9 | P2 · Demo label, control state and receipt clarity without wagers |
| [/room?game=bingo](https://bluebackgaming.com/room?game=bingo) | inventory | U × 9 | P2 · Demo label, control state and receipt clarity without wagers |
| [/room?game=blackjack](https://bluebackgaming.com/room?game=blackjack) | inventory | U × 9 | P1 · Tile/card readability, legal selection and reconnect |
| [/room?game=craps](https://bluebackgaming.com/room?game=craps) | inventory | U × 9 | P2 · Demo label, control state and receipt clarity without wagers |
| [/room?game=dominoes](https://bluebackgaming.com/room?game=dominoes) | inventory | U × 9 | P1 · Tile/card readability, legal selection and reconnect |
| [/room?game=holdem](https://bluebackgaming.com/room?game=holdem) | inventory | U × 9 | P2 · Demo label, control state and receipt clarity without wagers |
| [/room?game=pai-gow](https://bluebackgaming.com/room?game=pai-gow) | inventory | U × 9 | P2 · Demo label, control state and receipt clarity without wagers |
| [/room?game=pitty-pat](https://bluebackgaming.com/room?game=pitty-pat) | inventory | U × 9 | P2 · Demo label, control state and receipt clarity without wagers |
| [/room?game=poker](https://bluebackgaming.com/room?game=poker) | inventory | U × 9 | P2 · Tile/card readability, legal selection and reconnect |
| [/room?game=roulette](https://bluebackgaming.com/room?game=roulette) | inventory | U × 9 | P2 · Demo label, control state and receipt clarity without wagers |
| [/room?game=slots](https://bluebackgaming.com/room?game=slots) | inventory | U × 9 | P2 · Demo label, control state and receipt clarity without wagers |
| [/room?game=solitaire](https://bluebackgaming.com/room?game=solitaire) | inventory | U × 9 | P1 · Tile/card readability, legal selection and reconnect |
| [/room?game=spades](https://bluebackgaming.com/room?game=spades) | inventory | U × 9 | P2 · Demo label, control state and receipt clarity without wagers |
| [/room?game=three-card](https://bluebackgaming.com/room?game=three-card) | inventory | U × 9 | P2 · Demo label, control state and receipt clarity without wagers |
| [/room?game=trucker-bingo](https://bluebackgaming.com/room?game=trucker-bingo) | inventory | U × 9 | P2 · Demo label, control state and receipt clarity without wagers |
| [/room?game=tunk](https://bluebackgaming.com/room?game=tunk) | inventory | U × 9 | P2 · Demo label, control state and receipt clarity without wagers |
| [/room?game=video-poker](https://bluebackgaming.com/room?game=video-poker) | inventory | U × 9 | P2 · Tile/card readability, legal selection and reconnect |
| [/the-don/director-cam.html](https://bluebackgaming.com/the-don/director-cam.html) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/the-don/garden.html](https://bluebackgaming.com/the-don/garden.html) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/the-don/mobility.html](https://bluebackgaming.com/the-don/mobility.html) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/the-don/skyshield.html](https://bluebackgaming.com/the-don/skyshield.html) | inventory | U × 9 | P2 · Entry, first action, exit, recovery |
| [/start-yo-diesel](https://bluebackgaming.com/start-yo-diesel) | inventory | U × 9 | P1 · Static anchors, traversal, LOD and motion comfort |
| [/sky-run](https://bluebackgaming.com/sky-run) | HTTP 200 | U × 9 | P1 · Static anchors, traversal, LOD and motion comfort |
| [/casino-floor/#/tv](https://bluebackgaming.com/casino-floor/#/tv) | inventory | U × 9 | P2 · Demo label, control state and receipt clarity without wagers |
| [/casino-floor/#/studio](https://bluebackgaming.com/casino-floor/#/studio) | inventory | U × 9 | P2 · Demo label, control state and receipt clarity without wagers |
| [/slots.html](https://bluebackgaming.com/slots.html) | inventory | U × 9 | P2 · Demo label, control state and receipt clarity without wagers |
