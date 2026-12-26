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

## 11:53 CST follow-up — reviewed exact-head artifact; next isolated refinement

Production and current main matched `a30fa5267caecee8950829036d487845002dac8d`, build 17:39:21 UTC, existing Cloudflare deployment [run 51983735880](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51983735880). Live classroom HTML returned 200, story-engine.js and misfits.css returned 200 and exact Git blob matches (5ac8658239e235697448cd1bd76e20e1dadfcc89 and 6b5c6bdef436cd9c1621cd330ae2e70b2a084c02). Canonical Truth Ave, KC 3D, I-70, floor and Classic cabinet shells also returned 200; this is availability only. No new route in inspected changes identified, but not a fresh full crawl. The guessed /oracle path is not canonical; Oracle is inside floor/walk scene. No gameplay claim from HTTP.

### Measured first candidate f0cd74bc58c571097f7e6aca587168d648402154 (historical exact build, not new head)
- [Paired run](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51977970468): verified completion, focused 5/5, main 470 pass/3 skipped, casino 51/51, release 215/215, SaaS 5/5, build and demo completed. [Shared Graphics](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51977970322) passed two engine tests and ten scene/profile image checks (I-70, Killa, Ozark, She Devil, engine smoke; desktop and portrait).
- [Original screenshot and JSON artifact](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51977970468/artifacts/17923652395) downloaded, 18 screenshots and six paired records. Linux 7.0.0-1018-aws, Intel Xeon 6975P-C, Chromium 159.0.8154.6, ANGLE Vulkan SwiftShader software rendering. DPR1, viewport = drawing resolution: 960×640 desktop (normal), 390×844 portrait and 844×390 landscape (touch, reduced motion, low quality). Synthetic clock frozen at first act heading and accelerated for dialogue; external network/audio blocked.
- At matched first act: opaque veil on 3/3→0/3; six existing classroom groups present 0/3→3/3. Later room has 12 desk tops and a board; actual story assets, no new assets. All 18/18 authored dialogue button hit tests in both versions; same six lines per profile, first task exact, forward input >0.05 virtual meters and release in 3/3 per version, radio reference and volume/on state restored, sound state unchanged; no recorded page/frame fault. Storage key null in both versions; not recovery validation.
- Fixed room draw calls 56→56 each profile, triangles desktop 55,014→55,014; touch 26,214→26,214; geometries 61→61. Texture counts varied 3→3 / 3→1 / 3→2; asynchronous assets not a memory benchmark. Five software render-finish samples each are not sustained frame times, FPS or physical-device latency.
- Reviewed actual act captures: desktop shows the classroom, but reduced-motion title is gone in portrait (CSS .01s animation ends transparent); large movable radio obscures the region where title would be. Landscape dialogue is legible and UI hidden radio restored after later task. The ceiling hotspot and primitive room remain. Historical visual score: camera/staging 1→2 on desktop sample; game-feel 1→2 for synthetic opening; reduced-motion title UI remains 1. No AAA/peer outperformance verified. Actual hardware and actual listening U.

### New scoped candidate on latest main
Keep just the prepared first DooBeFlunkin act card steady and within viewport for its existing authored wait (same 0.5 reduced-motion / 2.2 normal simulation seconds); hide only the radio surface during the card using existing dialogue-priority pattern, restore automatically on cleanup (including rejected wait), leave live audio/play state untouched. Regular slugs and all other games keep original animation. Shared CSS applies only to this new class. No gameplay/script/order/asset/casino/backend changes. CPU extraction fixture baseline 3/6 (three expected failures), candidate 6/6; includes real slug class lifecycle for normal/reduced motion and error path. Node syntax passed. Added paired assertions for title opacity, animation, viewport rect, radio surface priority, identical radio instance/state and cleanup, retaining all earlier tests. Workflow baseline updated to exact latest main whose engine blob matches previous baseline. Fresh head paired/full/Graphics runs pending. Retain draft because physical devices, real timing, assistive tech, actual audio and save/recovery remain untested.

Peer rechecked official [Minecraft Education Accessibility Features](https://edusupport.minecraft.net/hc/en-us/articles/360061503031-Accessibility-Features) and [touch controls](https://edusupport.minecraft.net/hc/en-us/articles/360055370012-Touch-Controls-for-Minecraft-Education): richer reading assistance, accessible menu narration and device-specific hints remain documented gaps, not matched measurements. No peer account/download/cost. Game-feel win is against own pinned baseline only; all peer performance, fidelity, load/memory, gameplay depth, multiplayer/network and audio metrics U. Prioritise actual title/browser recheck before new visuals, then classroom luminaires/contact detail and character fidelity, and rotate to other held scenes. Repro: paired script in new workflow; compare at the opening rather than end-of-scene; actual hardware separately.
