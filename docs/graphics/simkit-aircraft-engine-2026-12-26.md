# SimKit aircraft-engine specialist — 2026-12-26 19:52 CST
Reserve only. Main base: c54cb4338a5fbcc3d0813129f242d8aa22d1b2a6. Live build manifest: 2b697dfa8c85 (main is 11 commits ahead of live). This pass addresses the standalone classroom aircraft-engine visual, not the airport or flight dynamics. No existing game behavior, menu, curriculum assessment, backend, credentials, audio bus, map, NPC or casino logic modified. No provider data or cost.

## Evidence and baseline
- Read-only live home, I-70, Diesel and KC 3D returned HTTP 200; /health returned HTTP 200, DEMO_ONLY. Sky Run returned HTTP 200 but is a paramotor experience, not a jet. The specialty school route returned HTTP 404. These are availability observations, not gameplay smoke tests.
- Existing school reserve [roster and course branch](https://github.com/therealstablegenius/blueback-gaming/tree/school/cdl-route-hazard-lab-20261226) at supplied roster SHA 5653f869097be2e72c50605dae300e43dc44a756: aircraft-engine is a written decision lab with seven stations. No comparable 3D engine exhibit existed there; no before 3D screenshot available. No alteration to this reserve branch.
- Prior [fixed-wing work #272](https://github.com/therealstablegenius/blueback-gaming/pull/272) remains separate; [MCI #274](https://github.com/therealstablegenius/blueback-gaming/pull/274), Gulf Fleet #273, Diesel #174, I-70 #125 not duplicated.
- Original, generic nonoperating geometry designed in this pass. No OEM dimensions, functional repair, actual engine type, certification or maintenance procedure. Original procedural studio environment map; Three.js MeshStandardMaterial metals/roughness, ACES tone mapping, directional shadow on standard profile. No photographic textures, calibrated lighting measurement, path tracing, ray tracing, dynamic GI or verified physical simulation. No copyrighted asset imported, no external imagery or audio.
- Static 3D view with four selectable regions, three camera positions, text prompts, optional local OS/browser narration (no autoplay), keyboard/touch/reset. No continuous rendering or animation. The separate HTML has a return link to KC 3D; there is intentionally no forward entrance or game host change pending coordination.

## Reproducible tested evidence
Node v24.24.0; Three r170 captured from existing live asset (SHA256 ce1fa418de16a19495a9f72495580e3015d7745c296d3ce0485897f902ddedfb). Production build already copies kc3d/ and three.module.js; actual full build not verified this pass due existing blocker. Local fixture contains four new page/source files and existing Three. Run after npm ci in a complete checkout:
- `node --test deploy/test-simkit-engine-inspection.mjs` (or set SIMKIT_THREE to shipped Three JS). Three tests passed: finite geometry and bounded complexity, selective material highlight and unchanged transforms, owned resource disposal exactly once.
- With Python Playwright and installed Chromium: `SIMKIT_FIXTURE=dist-casino/casino-floor python deploy/test-simkit-engine-study.py` after build, or set SIMKIT_FIXTURE to isolated fixture containing kc3d/ and three.module.js. CHROMIUM_EXECUTABLE optional. Tested fixture on Chromium 158.0.8127.0 headless, ANGLE Vulkan SwiftShader CPU software renderer, device pixel ratio 1. No physical device or GPU data; no frame rate/latency claim.
- Desktop 1280×800, actual canvas 763×530; 42 render calls, 13,910 triangles incl. floor, local navigation-to-ready 804ms once. Mobile emulation 390×844, touch/reduced-motion/low, canvas 356×273; 42 calls, 4,910 triangles, ready 295ms once. 64.7% reduction in rendered triangles, not a measured FPS improvement. Load times include fixture WebGL startup; single runs, not comparable commercial timing.
- Both: no horizontal overflow, keyboard (desktop)/touch (mobile) region selection, camera/reset, forced context loss via WEBGL_lose_context, written fallback, region selection during loss, restored graphics and retained region state, no page errors. Third profile denied WebGL startup entirely; written fallback and region prompt passed. Return href verified, not navigation against full game. Voice listening, screen-reader output, persistent state, gameplay latency, memory, thermal and multiplayer not measured.
- Evidence report and screenshots: [raw report](engine-study-evidence/report.json), [Node test](engine-study-evidence/node-test.txt), [desktop overview](engine-study-evidence/desktop-overview.webp), [mobile overview](engine-study-evidence/mobile-overview.webp), [written fallback](engine-study-evidence/written-fallback.webp). Screenshots re-encoded WebP, no visual edits.

## Dated quality scorecard
0 absent in scoped baseline, 1 early prototype, 2 functional but limited, 3 polished/scalable with representative hardware tests, 4 a specific comparable benchmark proven; U unmeasured; N/A not in scope. Scores are rubric judgments rather than commercial benchmark measurements.
| Criterion | Written baseline | Prototype | Industry status / evidence |
|---|---:|---:|---|
| Geometry, scale, materials and environment | 0 | 2 | Below realistic equipment scope; fictional static exhibit with simplified original components |
| Lighting, reflection, shadow, atmosphere | 0 | 2 | Unverified vs commercial rendering; synthetic environment and raster shadow, no GI |
| Character rig/anatomy, movement/animation, effects | N/A | N/A | Not a character or moving machine |
| Camera and staging | 0 | 2 | Three presets, no cinematic animation; unverified vs benchmark |
| Gameplay depth and feel | 1 | 2 | Below: observe only, no repair or simulated mechanical action |
| Input responsiveness | U | U | Region state and actual interaction tested; latency not measured |
| UI, onboarding/navigation | 1 | 2 | Written intro, four controls, return link; actual entry path pending |
| Accessibility/mobile controls | U | 2 | Touch/keyboard, no compulsory motion, written mode; AT/physical device unverified |
| Frame pacing, load, memory, scalability | U | U | Two LOD budgets and startup samples; no FPS, memory or comparable measurement |
| Audio | U | U | Opt-in local TTS; no actual listening |
| Save, recovery, network/multiplayer, reliability | U | 2 recovery only | No save or network design; context-loss recovery passed; wider regression U |
| Map fidelity / casino demo and receipt clarity | N/A | N/A | None altered; live game fidelity and receipt flow not evaluated |
| Polish/regression safety | U | 2 scoped | Standalone tests pass; full build/regressions and integration unverified |

## Industry benchmarks (public references read 2026-12-26)
- [Plane Mechanic Simulator — released PC title, publisher store description](https://store.steampowered.com/app/803980/Plane_Mechanic_Simulator/) documents broad repair gameplay, 81 missions, 800+ parts. Blueback is below documented scope; no claim of equivalent maintenance depth, authenticity or fidelity. No military equipment or proprietary asset reproduced.
- [Microsoft Flight Simulator 2024 official FAQ](https://www.flightsimulator.com/microsoft-flight-simulator-2024-faq/) gives hardware/platform context; real aircraft depiction and control fidelity are aspirational reference categories, not an equivalent engine-inspection workload.
- [Three.js Standard Material](https://threejs.org/docs/pages/MeshStandardMaterial.html) informs roughness/metalness/environment lighting. Feature use alone does not establish quality.
- No purchase, no benchmark install, no real aircraft data, no external account. Released PC titles and this software-rendered browser fixture have incomparable hardware, resolutions, workload and settings. **Outperforming: none. Comparable: none measured. Below: documented content scope. Unverified: all quantitative cross-title metrics.**

## Portfolio compatibility and next action
| Host / project | Coverage this pass | Next action / constraint |
|---|---|---|
| KC 3D / MCI airports | Standalone candidate in kc3d; HTTP route availability only | Coordinate #274; add optional entry on different reviewed branch, test normal scene |
| Sky Run | HTTP available; paramotor mismatch | Do not attach jet exhibit to paramotor flight; consider distinct classroom entrance only |
| Flight School / Institute | Read written specialist on separate school branch | Instructor review; align region prompts with existing curriculum, no scoring duplication |
| Truth Ave, Oracle, hallway, arena, casino (777/cards/dominoes/doors), multiplayer | Not retested | Normal baseline graphics and interaction remain unverified; keep untouched |
| I-70 / Start Yo Diesel | HTTP available; other weather work in reserve | Yard, CDL, fleet and forklift specialist rotation |
| London, Werewolf/Nine Nightmares, Sunken Town, River Run, Gulf Fleet, remaining worlds | Not retested | Prior Sunken Town reserve #270/#269; maritime and city integrations rotate |
| Courtroom, Prison Sim, Prospect, Howard Mall, The Long Swim, Estates, Universe finance | No code changes | Relevant specialist rows in checkpoint; no general-purpose HUD or logging |

All 27 roster workstreams retained in [checkpoint](simkit-specialist-checkpoint-20261226-1950-engine.json); two have prototype evidence, 25 queued in this worker's rotation, not counted as delivered. Next eligible: airplane-preflight, then ATC; consult newer checkpoints before editing. Independent read-only specialist review covered roster and release baseline.

## Release gate and blockers
Existing source on main has duplicate `wx` in aerospace-core.js around line 571; previous CI failed; baseline artifact-copy dependency checks also require reconciliation (diesel/simkit-rig, KC flight helpers, court modules). Refer to stability work #260; do not repair unrelated files here. Full build, release tests, Graphics suite, normal scene, real audio, actual devices and instructor validation remain outstanding. Reviewed current main workflow triggers: production deploy only main/manual, no workflow modifications here. Reserve-only draft; no merge, main push, direct Worker upload, preview publication or live deployment. No revenue/engagement measurement.
