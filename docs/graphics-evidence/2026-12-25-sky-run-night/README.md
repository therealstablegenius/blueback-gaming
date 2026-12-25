# Sky Run / Paramotor — night launch visibility, 2026-12-25 CST

## Evidence and release decision

**Hold; no merge or Cloudflare deployment.** Live public [Sky Run](https://bluebackgaming.com/paramotor) redirects to `/casino-floor/paramotor.html`. At approximately 03:51 CST, cloud Chrome 1363×936 screenshot (hardware/GPU, DPR and compositor timing unknown), chose Free Flight from public menu without account, purchase or wagers. Menu/launch worked. Stationary night chase scene with tiny blue/gold/white canopy strip, almost-black pilot and field; house silhouette/white patches and distant sky remain visible. HUD: wing 0%, 0 mph indicated, 796 ft MSL / 0 AGL, fuel 14 L; simulated-world coordinates shown, not physical user location. This is a qualitative observation, not measured brightness or input latency. Screenshot observed and live tab retained in audit conversation; no separately exported screenshot file or candidate screenshot. Camera key V was attempted but resulting view not confirmed; no actual flight, no actual listening. Ground speed shown ~11 mph while stationary warrants stability/flight owner review (not changed here).

Repository [main at inspection](https://github.com/therealstablegenius/blueback-gaming/commit/bbaa64259879e97f4161a703fd92c403aa9968e1). Exact source blob checks for both patched files: paramotor.js `6bb689e018e1f1c54049c0a4afb5bc041f47ca50`, paraglider-asset.js `603e704237019531720e3e00a6cb41081992edc6`. Local checkout `8d00b930d96e8d864369d3aefcc1af2a287704c8`; selected direct scene files matched main, whole checkout not exact main. Unrelated local tracked drafts temporarily excluded from build/test and restored; no changes to shared sky, route topology, physics, checkpoints, fuel, records, audio/voice, input, payments, RNG algorithms or backend.

## Candidate

Original procedural portable lamp: 1 fixed local 190 cd soft warm point source, inverse-square decay 2 and 22m cutoff, no shadow map, three small standard-material housing/base meshes. Offset 4.8m right / 3m behind original starting heading; fixed world XZ, follows terrain height loads only, no collision. Night-only light dimming with smooth daylight factor .08–.40; hidden in menu/end, daytime and beyond 40m horizontal distance. Light does not chase camera or pilot, applies on high and low settings, pause preserved, no new movement/flashing and no changes to shared day/weather. May not light a subsequent launch away from original field; intentionally limited. No new downloads or external assets; procedural original geometry authored for this patch using existing three.js r170. No true GI, light transport, HDRI, self-shadowing or guaranteed perceived brightness implied.

Objective result (CPU-only): original had 0 dedicated launch lamps; candidate has 1. Analytic reference at initial pilot height 1.4m, 4.8m lateral, 3m rear, fixture emitter height 2.65m: 5.600 lux equivalent at normal incidence without occlusion, using engine inverse-square/distance cutoff. This is **not** pixel brightness, scene illumination measured on hardware, or an FPS win. Light may spill through nearby geometry without shadows, camera may obscure the fixture and additional point-light shading could cost performance.

## Qualitative rubric / scorecard

0 broken; 1 primitive/major player-facing concern; 2 coherent functional stylized/preproduction; 3 convincing production presentation; 4 demonstrated comparable or better industry-leading evidence (requires actual comparable measurements); U insufficient evidence. Scores are dimension-by-dimension, not averaged. Baseline observed/source: M/G/L/A/C/I/UI/P/R = **1/2/1/U/1/U/2/U/1**. Candidate runtime scores U pending paired render; only CPU light behavior verified. Historical Dec22 daylight baseline not equivalent to today's real night observation.

| Dimension | Sky Run today | Industry comparison status |
|---|---|---|
| Material fidelity | 1; near-black launch, source PBR wing but appearance obscured | Below visual target qualitatively; cross-title comparison U |
| Geometry, scale, environmental detail | 2 source rig/line/wing detail, live silhouette | U; cannot compare night framing to daytime references |
| Lighting/reflections/shadows/atmosphere | 1; launch unreadable, real local time | Below target; reference feature benchmark below, no equal exposure A/B |
| Anatomy, rigging, motion | U; live pilot not visible; procedural source | U |
| Camera / staging | 1; verified initial chase framing but no clearly readable pilot | U |
| Input, response, gameplay depth | U; Free Flight start only; source flight/tricks/fuel test is synthetic, no physical latency | U |
| HUD/onboarding/desktop/mobile/accessibility | 2 desktop menu and HUD visible; touch, reduced-motion, focus and contrasts not reverified | U |
| Frame time/load/memory/device scaling | U; additional 1 light/3 meshes, no timing capture | U |
| Polish/reliability/saves/recovery/network | 1 observed onboarding visibility; multiplayer and real save recovery U | U |
| Audio | U, radio/narrator toggles visibly off; no actual listening | U |
| Real-world map fidelity | U, virtual coordinates and imagery credits visible; no landmark/geometry ground truth comparison | U |

Released genre reference links (different platform/settings; not equivalent measurements):
* [Glider Sim Deluxe — 5D Realities](https://www.5drealities.com/Games/GliderSim.aspx): released PC/VR paramotor/paraglider experience, documented terrain, wind, controller input and multiplayer. Compare task-specific preflight legibility, flight handling and onboarding, not its proprietary art or interface.
* [Microsoft Flight Simulator 2024 — official](https://www.flightsimulator.com/microsoft-flight-simulator-2024/): released PC/Xbox flight reference, terrain/photogrammetry, lighting, atmosphere/weather and physics. Feature reference only; not same class of hardware or resolution.
* Outperforming: **none verified**. Comparable: **none verified**. Below: night launch legibility is below our stated production target; direct commercial comparisons remain unverified. No purchases, real wagers, commercial title execution, physical location collection or intrusive tests.

Reproduce: visit public route, choose Free Flight, check stationary chase, toggle V and return, verify pilot/wing and surroundings at forced `?sky=night&wx=clear`, twilight and `?sky=day&wx=clear` (existing source debug flags; use isolated built candidate). At 1920×1080 physical desktop and 390×844 mobile emulation then physical phone, repeat same launch/map/quality and fixed weather, compare matched screenshots, input-to-visible wing movement, time to first usable input, 60-second frame p50/p95/p99 with renderer/GPU & DPR and draw count/memory, reduced motion, pause/resume, all three cameras, keyboard/touch, takeoff/landing, role transitions, other scene weather and map streaming. Compare geometry at named virtual coordinates against authoritative public map data without physical location collection. Test narrator/vario/radio audio on actual speakers using permitted content, record GPX in-game only, local save/reload and multiplayer/network only if supported. If not confirmed, keep U. No deployment without verified benefit, exact-head CI, regression and before/after actual scenes.

## Executed test results

Local Linux x86_64 container reports AMD EPYC 9V74, Node 24.24.0, 9.7 GiB visible memory; not a physical game device. Source syntax check (ESM stdin) passed. `npm run build:casino` passed; `node --test deploy/test-sky-run-launch-light.mjs` 4/4 (built modules); `npm run test:engine` 2/2; `npm run test:release` 172/172 including flight launch/glide/fuel/GPX and wing behavior; `npm run test:saas` 5/5; total 183 passes. These are local checkout results, not an exact-main integration result. The existing visual runner failed before render (`ERR_MODULE_NOT_FOUND: pixelmatch`); local Chromium wrapper also reports missing `/usr/lib/chromium/chromium`. No screenshots after, pixel tests, physical timing, memory or device scalability verified. Exact-head CI and standalone test on latest branch remain gates. 

## Priorities

P0 actual night/day/twilight A/B, lamp physical placement readability + GPU/device cost, day unchanged, input and reduced motion. P1 original high fidelity rig/skin/materials, terrain tile/vegetation, scene-correct direct+indirect lighting, map fidelity, controls/shadow tuning, genuine audio listening. P1 verify HUD ground speed state with flight/stability owner (do not alter flight core this pass). Rotate next to under-tested Underground/cave and other distinct components; keep Long Swim, 777, Oracle, hallway, Truth Ave, arena, highway and all discovered routes in [portfolio](portfolio.md). No costs incurred.
