# Mr. DooBeFlunkin — dated graphics and game-feel pass, 2026-12-26 10:48 CST

## Scope and release status
- [Live educational comedy](https://bluebackgaming.com/doobeflunkin), canonical /casino-floor/doobeflunkin.html.
- Source main [240e1fe85d2b20181b508263fecff1d89030bc68](https://github.com/therealstablegenius/blueback-gaming/commit/240e1fe85d2b20181b508263fecff1d89030bc68); live build.json 4d42d3a7e7cb9c0f12da1aca8de8fc4f5c28a98b, 16:34:23 UTC. HTTP 200. Direct live story-engine.js git blob 5ac8658239e235697448cd1bd76e20e1dadfcc89 exactly matches source. HTML is transformed by build and absent in build manifest's selected checksums; no HTML hash-parity claim.
- Prior main aerospace-core truncation is restored to intact 5bcbd72dd70f57e0e20eae6169da8a98519e7a6e; no change to that area. Fresh branch CI needed, no presumed build success.
- Read-only public guest UI, no purchases/account/player location, no other game/business logic changes. Open overlapping PRs #190 and #198 inspected; neither changes story-engine.js. No new assets. Keep draft until full paired, graphics and physical/mobile accessibility gates verified.

## Live baseline
Remote cloud Chromium view at 1363×936 CSS px, DPR 1; WebGL hardware/renderer unknown. Launch page showed the story overview, cast disclosure, desktop/mobile control hints, saved-place message. Clicking Ring the bell activated Level 1: The Last Bus; black veil with HUD and Sound/Leave remained on multiple observations from about 10:45 CST. DOM showed veil class on, opacity 1, ACT I heading opacity 0 and dialogue hidden. Later observation around 10:47 rendered classroom: 12 desk/chair arrays, laminate tops, board, neutral walls, dark ceiling with very bright unattributed hotspot; simplistic box surfaces, no visible character in sampled frame. This is a delayed opening on this remote browser, not a universal hang. No calibrated elapsed-time sample, renderer measurement, actual-device frame time or listening. Live radio widget was visible but radio off. Prior release patches already added furniture; do not attribute to this change.

Root cause supported by source: play() activates veil before the first act heading. Its wait uses simulation time where walk-kit caps each frame at 0.05s. City preview continues streaming/rendering until first indoor place after heading plus fade. Low-frequency renderers can prolong the black opening. Candidate prepares exactly the authored first indoor set for DooBeFlunkin before act heading, restoring movement mode at original place beat. No duplicate scene build if prepared; on preparation failure use existing transition; other games, later levels and non-leading/exterior scenes unchanged. Script, local save, actor definitions, audio, geography, and learning rules unchanged. No new models or third-party assets.

## Explicit scorecard
Rubric M/G/L/A/C/I/UI/P/R: 0 unavailable/broken; 1 primitive; 2 coherent stylized; 3 convincing production quality; 4 industry-leading photoreal with comparable evidence; U unmeasured. No averaging U.

| Dimension | Live sample | Candidate |
|---|---:|---:|
| Material fidelity | 1 | U |
| Geometry/scale/detail | 2 | U |
| Lighting/reflection/shadow/atmosphere | 1 | U |
| Character anatomy/rig/animation | U | U |
| Camera/staging | 1 | U |
| Game-feel/input | 1 (launch delay) | U |
| UI integration/legibility | 2 (desktop intro) | U |
| Frame pacing/load/memory/scalability | U | U |
| Polish/regression safety | U | U |

Peer reference: released Minecraft Education on PC/touch. Its official [touch controls](https://edusupport.minecraft.net/hc/en-us/articles/360055370012-Touch-Controls-for-Minecraft-Education), [keyboard controls](https://edusupport.minecraft.net/hc/en-us/articles/360047116832-Minecraft-keyboard-and-mouse-controls) and [accessibility features](https://edusupport.minecraft.net/hc/en-us/articles/360061503031-Accessibility-Features) document adjustable bindings, device-specific hints, keyboard/touch menu access, narration and reading support. A relevant educational-world UX benchmark, not a photoreal rendering peer. No peer installation, purchase or account access. Use documented feature coverage only; all visual or performance comparisons require matched settings and test hardware.

| Metric group | Peer comparison status | Exact evidence / limitation |
|---|---|---|
| Entry controls | Comparable in documented basic keyboard/touch intent only | Blueback shows WASD/drag/E/pad/use instructions; actual touch validation pending. |
| Remappable controls, device-specific hints, reading assistance | Below documented feature target | Blueback shows fixed hints in intro; no remap or integrated reader exposed there; peer documentation is broader. Full game support U. |
| Visual fidelity and animation | U | Different art goals; baseline simple stylization; no matched captures. |
| Gameplay depth, educational outcomes, onboarding | U | Nine authored lessons in book; first level shown; no full session or learning validation. |
| Input latency, frame time/stability, cold load, memory | U | Remote rendering unknown, no peer matched system. CPU ordering fixture is not latency. |
| Desktop/mobile actual controls, gamepad, AT/reduced motion | U | Desktop launch only; synthetic profiles planned. |
| Audio, local save/recovery, network/multiplayer/reliability | U | No actual listening, save restore or network test; no claim of multiplayer support. |
| Real map fidelity | U | Fictional classroom, georeferenced city intro not validated against authoritative map. |
| Outperforming | None verified | No comparative measurement. |

## Reproduction / tests
1. Open public /doobeflunkin in fresh guest context. Observe 1363×936 launch and click Ring the bell. Record curtain state, first title, time-to-visible-room, first line and input. Repeat on physical mobile and desktop GPU with measured resolution and WebGL renderer. Do not enable external audio services or collect location.
2. Node fixture executes actual extracted chapter function against fake dependencies. `STORY_ENGINE_SOURCE=... node --test deploy/test-doobe-opening.mjs`: baseline 3/5, candidate 5/5. Failure cases are intended regression disclosures (order and fallback). Syntax checks passed for candidate and test harness locally. Node fixture not visual performance.
3. Draft CI `node deploy/check-doobe-opening.mjs` after build: same build, exact baseline engine substitute, blocked external network/audio, Chromium SwiftShader, 960×640 normal desktop, 390×844 reduced-motion touch portrait and 844×390 reduced-motion touch landscape, DPR 1. Capture initial act screenshot at synthetic frozen simulation, then accelerate test clock for actual authored line order, classroom geometry, dialogue hit testing, task progress, movement, radio state, sound state, local chapter key. Diagnostic render-finish times synthetic only. Baseline and candidate share the existing furniture. Candidate CI result pending; no before/after browser win claimed.
4. Full suites plus shared Graphics gate, actual physical GPU, touch and AT, audio and whole story recovery before release. No new spend, private accounts, actual learner data, wagering, production changes.

Next P0 confirm early reveal with real unaccelerated timing and hardware; preserve story/audio and input. P1 design original realistic ceiling luminaires, wall/floor microgeometry, contact shadow/probes; calibrated exposure with 60 FPS (16.67ms) aspirational and device-scaled fallback. P1 child-friendly accessible reading controls, gameplay curriculum checks with educator. P2 local chapter save/resume and weak-network tests. Rotate to held casino/arena/Oracle and longest-unverified title, not solely school.
