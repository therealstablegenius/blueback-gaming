# Graphics rotation — December 23, 2026, 19:47–19:53 CST

## Baseline and verified scope
Main and live `/build.json` both identified `8bd755c6e6f0dd1113787a9097a368891b448fc3` at the beginning and end of the focused inspection. Current full portfolio coverage and prior per-game measurements: [graphics-quality-baseline.md](../../graphics-quality-baseline.md). Prior Solitaire evidence: [Solitaire modes](../2026-12-23-solitaire-modes/README.md). This pass rotates to She Devil and the new shared graphics foundation, not a re-audit of every scene. New main changes include Truth Ave episode 9 and Show Me the Dark night 7; these are newly queued for individual visual evaluation. Slaughterhouse 9 hub is reachable; no statement about every episode's playability.

### Live checks
`/health` returned HTTP 200 with `{"ok":true,"mode":"DEMO_ONLY"}`. The casino hallway/Oracle shell (Oracle uses `/casino-floor/#/walk`), Solitaire room, Truth Ave, Killa City, I-70, She Devil, KC in 3D, Slaughterhouse 9, Start Yo Diesel and Show-Me Bullet all returned 200 HTML. These are read-only entrypoint checks, not full gameplay. An unsupported alias `/oracle-world` returned 404; source lists the Oracle walk hash in the hallway instead, not an outage.

The new engine bundles are served at the correct paths with HTTP 200 and JS/WASM MIME; uncompressed transfer-body sizes observed using curl:
| Asset in /casino-floor/ | Bytes |
|---|---:|
| axiom.webgl.js | 148467 |
| axiom.webgpu.js | 148510 |
| axiom-ktx2-worker.js | 68572 |
| basis_transcoder.wasm | 527333 |
| three.webgpu.js | 822115 |

The live `she-devil-men.js` SHA-256 was `5902b30382345ae0d45967688a03de218c023122d070d26f90d5f14390dde2ca`, exactly matching main. This establishes served asset identity, not active rig or shader success for all modes.

## She Devil scorecard
Live remote Chrome, actual CSS viewport and WebGL drawing buffer 1363×936 (DPR 1), standard motion, hardware/GPU unknown, December 23 evening in the game. No real player location requested; game HUD shows the authored Jazz District start. Open /she-devil, switch radio and narrator off, start the night, enter mission one using GO/Enter, observe the street frame, press W for 1.2 seconds, inspect HUD speed and frame. Game entered Mission 1, the scene rendered and speed changed from 0 to 1 MPH in the accessibility tree; a click initially timed out and Enter succeeded. Screenshot frame and accessibility speed updates were not synchronized. No mission completed, no accounts, purchases, wagers, or external listening. Only transient browser-extension errors appeared in the final console sample (not a complete log). Mobile, reduced-motion, and controlled local visual pair unavailable: the local Chromium executable was missing. Screenshot observations were made in the remote browser; no new paired screenshot is claimed. Existing [prior PC/phone captures and rig tests](../2026-12-23-she-devil-men/README.md) remain distinct earlier evidence.

Scoring uses M/G/L/A/C/I/UI/P/R, 0–4/U: 0 broken; 1 primitive; 2 coherent stylized; 3 convincing production quality; 4 demonstrated leading comparable evidence; U unverified. Current desktop on-foot sample, qualitative only: **2/2/1/U/2/2/2/U/U**. Material: brick and window appearance; geometry: repetitive box facades, generic poles, little variety or landmark recognition. Illumination: flat snow/road, hard wide illumination and simplistic lamp globes, dark character trousers, no evidence of bounce illumination. Character: continuous clothed silhouette, but animation not measured. Camera: readable centered third person. Input: movement feedback registered, initial GO click timed out (unknown whether browser or scene load). UI: readable mission text, HUD and GPS; intro extends beyond initial panel viewport, internal scrolling needed. Accessibility beyond keyboard activation, hardware pacing, memory, load time, actual audio, save/recovery, full campaign/vehicle motion, network/multiplayer, and geographic accuracy beyond displayed landmark labels are **U**. Prior source report notes motorcycle seat pose, boxing hand/foot contact, and primitive shadows as open issues.

Industry reference: [2K's released Mafia: Definitive Edition (PC)](https://store.2k.com/en/game/buy-mafia-i-definitive-edition) is a relevant narrative urban action reference, with bespoke period architecture, vehicles, culture and story presentation. Blueback's visible first-street architecture/illumination remains below that *qualitative aspirational* reference, not a like-for-like benchmark (different platform, devices, settings; peer not played). Browser accessibility and authored route modes are useful features but cannot establish outperforming/comparable metrics. All numerical peer performance, gameplay depth, latency, audio, save and accessibility comparisons are unverified. No claim of industry-leading performance.

## Shared pipeline — confirmed defect, isolated candidate
`docs/engine-pipeline.md` states that no game imports the new package yet. The delivered foundation has shared tiered asset loaders, meshopt/KTX2 tooling, adaptive scaling, IK, streaming, and opt-in WebGPU fallback. Compressed production assets and adoption by individual games are not shipped; hardware WebGPU, GPU memory and FPS, GI and SSR are unverified. Compare the approach to [Khronos KTX](https://www.khronos.org/ktx/) and [Epic's World Partition](https://dev.epicgames.com/documentation/en-us/unreal-engine/world-partition-in-unreal-engine): explicit texture compression and distance-based cell lifecycle are industry-standard *techniques*, not a claim of equivalent performance or visual quality.

Listed-cell `WorldStreamer.dispose()` was not terminal: a stale animation frame could revive a disposed world; zero-valued valid handles were never released, including late canceled loads. Fix only the listed-cell streamer: stopped guard; ready-state (not truthiness) cleanup; release successful late handles; stopped instances cannot report settled. Regression tests include repeated teardown, queued updates, late cancellation, and zero handle. Grid streamer, existing gameplay colliders, RNG, wallet, betting, auth, payment, audio and assets are untouched. No purchased assets or API calls added.

Reproduce this paired synthetic test on Node 24 with root dependencies present:
`node --test engine/axiom/test/runtime.test.mjs engine/axiom/test/additions.test.mjs`
- Exact parent plus new tests: 13/16 passed, all three new tests red.
- Candidate: 16/16 passed (including all original runtime/grid/IK/audio-mock tests); a stale frame caused 2 loads before versus 1 after; ready handle 0 released 0 before versus 1 after. These are deterministic state-machine tests, not a GPU memory measurement.
- `deploy/build-engine.mjs` built both bundles using root Three.js and esbuild. Node ESM export/lifecycle smoke passed on WebGL, and on WebGPU bundle with a synthetic `self` browser-global shim. No renderer was opened for those tests.
- Full build, root/release tests, lab asset generation, browser graphics regression and candidate mobile/reduced-motion tests were not run locally; Chromium missing and local disk constrained. Keep PR draft pending fresh full CI and browser comparison, resync exact main before merging, do not deploy based on this narrow proof. No production change made in this pass.

## Next priorities / coverage rotation
1. Shared pipeline: full gates and actual WebGL/KTX2 fixture; review visual baselines without blindly accepting differences. First opt-in on a single small existing prop, with explicit fallback and actual device profiling.
2. She Devil: original Jazz District facades, landmark scale, physically plausible lamp distribution, snow contact, mounted player animation. Coordinate with the existing She Devil character worker to avoid redundant edits.
3. Recheck new Truth Ave ep 9 and Show Me the Dark night 7 in disposable read-only fixtures; Slaughterhouse 9 release owner remains authoritative.
4. Continue unscored table games and demo/receipt accessibility/keyboard coverage, then weakest 3D entries on the full matrix. Hardware-specific profiling remains the 60 FPS gate.

## Branch synchronization
After the focused test baseline, main moved to `7cb9dbb58ff35da5f5b33fddb5c0e51f8153e30c` (#93 radio touch/UI). Compared all 23 paths: no overlap with this candidate, no engine/runtime test changes. Integrated the new main on the draft branch without altering its radio controls; full integrated CI remains required. At this check, live build stamp still pointed to `8bd755c`.


## December 23, 20:47 CST follow-up — verified CI results
The previous synchronized draft head `94dd572b6d8ef8fd0c35234c015e428c42c84cf0`, tested as merge snapshot `4398581` against base `7cb9dbb58ff35da5f5b33fddb5c0e51f8153e30c`, passed both existing CI gates:
- [AXIOM pipeline gate](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51486741548): dependencies, setup, asset generation, build, **19/19** Node tests, actual Chromium visual lab, artifact upload (`visual-output.zip`, artifact 17728032658).
- [Live games graphics gate](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51486741553): **2/2 build/API worker policy tests** and **10/10 browser canvas comparisons**. I-70 0.031% desktop / 0.067% mobile pixel difference (1% acceptance threshold); Arena, Ozark, She Devil and engine smoke 0.000% on desktop and phone. Seeded virtual-time software WebGL, 1280×720 and 390×844 CSS fixtures, reduced-motion; not native hardware FPS or a full gameplay or listening test. CI screenshots exist as artifacts, not independently inspected paired screenshots this pass.

Main and the live build stamp now match `53f4828eccf1edf63d1f764250e732e6449da0a5`. `/health` returns healthy DEMO_ONLY. Since the verified CI base, there were 37 changed paths (including the independent She Devil rider release, Black Salt soft-lock isolation, St Louis street updates and health-route repair); none overlaps the six candidate paths. Sync the draft with this exact main and repeat the integrated CI; prior green result is not evidence of the new merge snapshot. Full root gameplay/build/release gates and current main's visual comparisons remain required before a production release. No release in this pass. New rotation: [Spades and Bid Whist onboarding baseline](../2026-12-23-parlor-rotation/README.md).
