# Killa City Arena — cancelled touch movement and portfolio audit
2026-12-24, 06:47 CST. Source parent: `45db6298a879903dc7b7eef63b8cb949f57d9d51`. **HOLD**: source-tested candidate, no deployment or integration certification.

## Live and repository status
Current main was fetched via the GitHub connector. The separate stability worker's [monitor log](https://github.com/therealstablegenius/blueback-gaming/blob/45db6298a879903dc7b7eef63b8cb949f57d9d51/monitor-report.md) records 06:24 CST health 200 in DEMO_ONLY, home and Truth Ave 200, world non-upgrade hub GET 426. Its 06:12 CST report records Killa City HTML 200 and arena hub GET 426. These are historical observer results, not independent observations by graphics this pass; 426 is an expected non-upgrade response, not multiplayer gameplay. This pass attempted public read-only /health, /build.json, /killa-city and /casino-floor; all were inaccessible through the available web retrieval method. The execution workspace failed to connect. Current live build SHA, visual state, live gameplay, audio, receipt flows, traffic capacity and frame timing are unverified. No outage inferred from tool failure.

Compared main with the preceding audit parent f01517394ca872eb39c1e579da3fc86d08e76419: six additional commits include engine, monitoring, reserve Werewolf and Show Me the Dark content; no changed Killa City files in the comparison. Reserve content is not automatically a new verified public route. No edits to the other workers' areas.

## Source defect and bounded candidate
[Killa City input, parent lines 730–746](https://github.com/therealstablegenius/blueback-gaming/blob/45db6298a879903dc7b7eef63b8cb949f57d9d51/axiom0-casino/floor/killa-city.js#L730-L746) stores active stick/look IDs and updates stick displacement and knob transform on touchmove. Original code clears IDs/displacement/knob on touchend only. If a cancellation event occurs without normal touchend, the relevant state remains stale in a synthetic event test. [MDN touchcancel](https://developer.mozilla.org/en-US/docs/Web/API/Element/touchcancel_event) documents interrupted touch points including orientation and app switching; device-specific behavior is not universal. In a real browser this source flaw could leave the motion control displaced or looking ID stale, but an actual phone reproduction was not possible.

Candidate reuses the exact original motion-release callback for touchend **and** touchcancel, preserving per-finger isolation. It does not change sprint toggle, look position, gameplay movement physics, action buttons, keyboard/gamepad, combat, game rules, scoring, wallet, RNG, backend, assets, audio or character/scene appearance. No costs or purchased models. Other cancellation/blur/pause cases (including held action buttons) must receive independent review before modification: this patch does not claim comprehensive input recovery and deliberately does not change action handling.

## Actual verification
The exact old/candidate listener fragments ran in a JavaScript isolate with mocked window.addEventListener, touch object, and knob.style — no browser DOM, no simulation frames. [Raw results](results.json): all 9 synthetic checks passed, including baseline defect observation, two-finger cancel, stick-only and look-only cancel, unrelated finger, ordinary touchend equivalence, duplicate end idempotence, unchanged sprint/look values, and exact source unchanged outside the handler. Before: stickId 11, lookId 22, fx .75, fz -.4, knob translate(20px,10px) after a synthetic cancel. Candidate: null IDs, zero motion, blank transform. This is a function-level logic check, not an input-to-photon or rendered measurement.

Reproduce in a real checkout, with parent commit available:
```sh
node deploy/test-arena-touchcancel.mjs
npm run build:casino
npm run test:release
npm run test:saas
npm run test:engine
```
The Node test file captures the same listener and cases used by the executed isolate; the file itself and build/CI were not executed in this environment. Required follow-up: at 1280×720 desktop keyboard/mouse + controller and 390×844 portrait, 844×390 landscape, 320×568 compact touch, normal/reduced motion, hold and release the movement and look controls with two fingers, trigger cancellation (rotate or switch apps on real mobile, or supported browser synthetic touchCancel), ensure joystick recenters and no movement on resume, confirm still-held unrelated finger works. In controlled local solo mode repeat ordinary touchend and verify no change to deterministic game state, other controls/audio/Ezmerelda, camera, score and wallet. No financial transactions or private accounts. Compare identical settings/screenshots before/after. Ensure co-op behavior in isolated authorized test and no live intrusive test.

**No fresh screenshots, hardware, resolution, GPU frame-time, memory, load or listening data:** execution connection unavailable. Previous Dec 23 report on a machine with no graphics card provided paired stills and mean draw calls/triangles at eight fixed positions: desktop 125→110 calls, 39,874→52,279 triangles; phone emulation 102→94, 17,966→24,284; low 131→131, 29,257→29,257. [Historical report](../../graphics-evidence/2026-12-23-killa-city-light/README.md) — not a hardware FPS benchmark and not this candidate's test. No 60 FPS claim.

## Per-game scorecard and industry benchmark
Scoring 0 unavailable/broken; 1 prototype/deficit; 2 functional, visibly limited; 3 verified convincing production quality; 4 advanced measurable quality; 5 best-in-class only when demonstrated against relevant comparison; U unverified. Dec 23 historical 0–4 values carried as context, not a fresh rating, and no numeric upgrade based on synthetic tests.
| Dimension | Prior → candidate | Deficit / confidence |
|---|---|---|
| Materials | 2→2 historical | Original procedural masonry maps and generated environment probe; calibrated close-up PBR evidence needed |
| Geometry / scale | 2→2 historical | 124×124 game-unit stylized arena block bounds; planar storefront interiors, simple cover; no survey accuracy claim |
| Lighting / reflections / shadows | 2→2 historical | ACES, PMREM and precomputed street illumination; prior report notes insufficient light on people/objects, approximate reflections; no GI claim |
| Character anatomy / animation | U→U | Need physical proportions, foot contact, movement, original rig/skin |
| Camera / staging | 1→1 historical | Explicit first-person camera, dynamic FOV, reduced-motion title orbit; comfort and presentation unverified now |
| Game feel / input | 2→2 historical | One source-level cancellation flaw fixed in mock; actual responsiveness U |
| UI / legibility | 1→1 historical | Existing mobile layout and drawer; no current fit or accessibility verification |
| Frame pacing / load / memory | U→U | Source pixel ratio cap 1 low and 1.75 default; no actual device profiling |
| Polish / regression | U→U | 9/9 synthetic checks only, release gate held |

Industry comparators: [Killing Floor 2 official overview](https://killingfloor2.com/overview/) for released co-op/solo wave survival PC genre; [Krunker official game modes](https://krunker.io/guides/game-modes/) and [mobile UI documentation](https://docs.krunker.io/guides/user-interface) for browser FPS discovery and touch controls. Documented feature scope only; neither title run or purchased, no same-hardware settings/resolution or performance evidence. [Khronos glTF PBR material reference](https://github.khronos.org/glTF-Tutorials/gltfTutorial/gltfTutorial_014_AdvancedMaterial.html) and [Three PMREM documentation](https://archive.threejs.org/docs/api/en/extras/PMREMGenerator.html) provide technical reference; source PMREM is approximation rather than true scene GI.

| Metric | Comparative status |
|---|---|
| Visual fidelity and animation | Below target production fidelity from prior evidence; actual competitor comparison U |
| Gameplay depth and feel | U quantitative; Blueback has solo/co-op and waves with original game rules, documented comparator has broad perk/character modes; not a rank |
| Input latency / frame time / stability | U; mock state only |
| Desktop/mobile controls, onboarding, navigation | U actual; stale touch issue source-confirmed and corrected in mock, not competitor result |
| Accessibility | U; reduced-motion source present; no physical AT check |
| Load and memory | U actual |
| Audio | U actual |
| Save and recovery | U; existing shared save not touched; source motion recovery only |
| Network / multiplayer and reliability | U; monitor historical HTTP statuses, no session |
| Map fidelity | U; stylized corridor evoking KC neighborhoods; not a surveyed georeferenced map |
| Casino demo and receipt clarity | N/A to arena, portfolio remains U this pass |

Outperforming: none measured. Comparable: none measured under comparable methodology. Below: visual deficiencies relative to declared production target, not audited head-to-head. Unverified: all benchmark measurements.

## Release and portfolio
No main modification by this pass. Draft branch only, no merge or Cloudflare deploy. P0 restore a reproducible test environment and verify current main/live; validate touchcancel on real mobile and the new fail-closed build gate (#124); revalidate held hallway and I-70 candidates. P1 original lighting reaching characters/cover, better cover geometry and original animated humans; use calibrated probes, material maps, LOD and hardware metrics before higher cost changes. P1 rotate next untested experience, preserve reserve/civic/THE DON work. No release if tests unavailable. [Portfolio overlay](portfolio.md) carries 88 historical route/experience rows, not 88 distinct verified games.
