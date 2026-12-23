# Solitaire race — startup corrective pass, 2026-12-23 14:47 CST

## Release disposition: HOLD
Live and clean source parent `f0ce4149cc286401e0d8c20e7676d705defced74` (Truth Ave Ep 4). Live public Solitaire stage was observed at 1348×926 cloud desktop: same giant four-card preview, explicit practice-only disclosure, Solo AI and invite entry. No production play. The accessibility tree also exposed a JSON parse error. Repeated read-only `GET /casino/me`, `/casino/rooms`, and `/health` returned HTTP 500 with code 1101, while the public room and build manifest returned 200. [Issue #84](https://github.com/therealstablegenius/blueback-gaming/issues/84) records the escalation for the stability worker. Cloudflare documents [1101 as a Worker JavaScript exception](https://developers.cloudflare.com/workers/observability/errors/); specific root cause not established. [Current targeted route evidence](live-readonly.txt). No backend, auth, wager, wallet, financial receipt, RNG, rule, or audio edits. Do not release from this branch while guest room startup and the release health check cannot be verified.

Prior candidate from the 13:47 run at [commit 25c39b1](https://github.com/therealstablegenius/blueback-gaming/tree/25c39b1a18397895cb0f338aafbcd39065446c07) was not merged due repeated high-mode startup slowdown. This corrective branch begins from current main rather than the prior branch. It retains the fully original projected Solitaire table, DOM controls, and scoped mobile/focus fixes. It removes a costly extra shader-program variant and selects atlas resolution using actual drawing-buffer dimensions, not unconditional manual high mode. Existing high-tier metallic/roughness environment and static compact art remain; no proprietary game art or imported model. High-quality felt reduces environment reflection contribution for a more matte surface; labels still small in the secondary miniature, and no new GI.
- Reserve a solid opaque paper-edge tile in otherwise-unused atlas cell 15; sides sample that cell, allowing card stock and felt to share same shader variant (no vertex color attribute).
- 416×640 atlas (1.016 MiB theoretical RGBA8 raw nonmip texels) for small screen projections, including a 960×540 window in explicit high mode; 832×1280 (4.06 MiB raw) only when projected card detail exceeds the smaller map. Not measured GPU memory, no claim of compression or actual hardware FPS.
- If the drawing buffer changes tier, replace and dispose the prior texture on the next board render; no resizing existing immutable GL storage. Actual high-DPR resize and return verified. Reference: [Three.js Texture](https://threejs.org/docs/pages/Texture.html) and [MeshStandardMaterial](https://threejs.org/docs/pages/MeshStandardMaterial.html).
- Original art: conventional rank/suit pips, geometric crest rather than bespoke illustrated court portraits, card-back motif, rounded card solids and modest stylized fabric guide. Top cards only, no hidden state leakage. No asset cost; authored code and material work entirely project original.

## Evidence and methods
Exact parent live [bundle](https://bluebackgaming.com/blueback3d.js) SHA-256 `6c2941ce7902eeba56be029ca519b10b85a28e60c8b2a5b35944e456017e5edf`; local clean parent built identical. Test host AMD EPYC 9V74 x86-64, Chromium 158.0.8127.0, ANGLE Vulkan SwiftShader software renderer, Node 24.24.0; local in-memory practice server, no internet dependencies inside test. Mobile viewport/touch emulation not physical. Six matched final actual browser profiles, 1× DPR except retina 2×. Same fixed projected board, identical drawing buffers, seven readPixels/finish draw samples after three warm-ups; readiness wall-clock from navigation to rendered stage; action time to updated Stock label; not continuous FPS or pure input latency. Results vary, do not extrapolate.

| Profile / viewport / actual buffer | Ready ms before→after | Sync median ms before→after | Stock action ms before→after | Controls overlap px² before→after |
|---|---:|---:|---:|---:|
| High 960×540 / 960×151 | 2919→577 | 30.7→84.2 | 144→107 | 6261→0 |
| Desktop 1363×936 / 980×262 | 955→777 | 92.2→54.9 | 189→184 | 6244→0 |
| Mobile 390×844 / 390×144 | 570→835 | 29.6→17.8 | 205→200 | 5570→0 |
| Landscape 568×320 / 568×90 | 534→674 | 23→8.4 | 217→156 | 5790→0 |
| Compact 320×568 / 320×130 | 496→478 | 41.6→10.0 | 228→128 | 0→0 |
| Retina high 1363×936 / 1960×524 | 627→460 | 213.7→218.6 | 54→142 | 6244→0 |

Every fixture: actual draw calls 12→3, triangles 3540→1022 (75% and 71.1% reductions). Every final candidate profile: seven tableau columns, stock 24→23, waste displayed, pause/resume, keyboard/touch selection and clear, visible accessible targets of ≥24×24 CSS pixels, stage aria-hidden, no horizontal overflow, no console shader/page/missing asset errors, no occluded playable cards; reduced motion/no steady animation. Narrow compact baseline already had zero obstruction at sampled scroll offset. Retina high: actual atlas uploads 832×1280→416×640→832×1280 on narrow/restore viewport and next state render, WebGL getError=0 in both directions. Actual hardware/frame pacing unverified and high synthetic draw timings inconclusive.

[Final paired results](final-paired.json), [early optimization paired data](v1-paired.json) and [early cold diagnostics](v1-cold.json).
- [Desktop before](before-desktop-fixture.jpg) / [after](after-desktop-fixture.jpg), [actual board before](before-desktop-board.jpg) / [after](after-desktop-board.jpg).
- [Mobile stage before](before-mobile-fixture.jpg) / [after](after-mobile-fixture.jpg), [actual board before](before-mobile-board.jpg) / [after](after-mobile-board.jpg).
- [High entry before](before-high-menu.jpg) / [after](after-high-menu.jpg), [retina fixture before](before-retina-fixture.jpg) / [after](after-retina-fixture.jpg).

Three-way diagnostic: clean current parent, exact held prior bundle from 25c39b1 (local SHA-256 `52428f5338a2e7dff7d9aa46d3cb4c16fbfca6d983a3148cf58a5c8e532dcc0a`), final candidate. Each browser context is new; versions rotated across 3 repetitions per profile. Browser process reused, driver/browser caches and CPU contention possible. Measures actual linkProgram count, canvas uploads and first synchronized render via readPixels/finish from navigation clock. Early prototype v1 (without safe reallocation/felt tweak) recorded high 7→8→7 linked programs and reduced atlas size. Final results below.

## Industry benchmark: a second browser peer
Live public [247 Solitaire](https://www.247solitaire.com/) in the same 1348×926 cloud desktop. Play → 1 Card mode → click center mode card → full fanned board (seven columns, stock/waste/four foundations), timer, New Game, Settings and Undo. Click stock once: visible 3♠ in waste, timer 00:01 and Undo enabled. No account or money. Its actual board is flat graphic, with visible large rank/suit, stock/back layering and two separate onboarding selections. It offers multiple released variants and documented settings. Blueback is a two-deal AI race, so compare common Klondike interaction only, not race behavior; same resolution, no comparable peer FPS/latency/loads or GPU details. Previous 13:47 actual Solitaired comparison still available at [prior scorecard](https://github.com/therealstablegenius/blueback-gaming/blob/25c39b1a18397895cb0f338aafbcd39065446c07/docs/graphics-evidence/2026-12-23-solitaire-overview/README.md).

| Dimension | Current Blueback evidence | 247 browser evidence / comparative status |
|---|---|---|
| Scene clarity, geometry, materials, lighting | Live 4 giant cards; candidate correct slots and solid card profiles, not a complete fanned stack or photoreal room | Visible complete seven-column board, large print; **BELOW** for clarity of live overview/stack presentation; 3D PBR comparison U |
| Character, rig, motion, cinematic staging | Dealer portrait and existing audio; static read-only overview | Different 2D presentation; U |
| Gameplay depth, controls | Local actual keyboard/touch stock and selection; race vs AI/invite distinguished | Actual peer stock flip/Undo enabled; documented mode breadth; **COMPARABLE** common stock feedback only, **BELOW** established tool breadth, no race ranking |
| Latency, stability, frame time, load, memory | Actual software-only tests; recurring cold-time variation, physical devices U | No instrumented equivalent; U |
| Onboarding and navigation | Explicit solo/invite menu; production startup has JSON/1101 anomaly; no account needed stated | Play then mode tile; board functional; **BELOW** verified live readiness, Blueback gameplay not tested live |
| Desktop/mobile and accessibility | Actual local DOM keyboard/touch and no obstruction; full assistive audit U | Peer clicked via 2D screen coordinate; game controls not individually visible in AX snapshot, mobile U; U comparative accessibility |
| Audio | Muted local; existing controls preserved | Sound setting documented; actual listening U |
| Save/recovery, network, multiplayer | Actual network/invite/recovery U; production API failure | Peer settings/records visible, no persistence test; U |
| Demo and receipts | Explicit live practice-only disclosure; no receipt for Solitaire | Free demo and fake-money disclaimer; **COMPARABLE** disclosure, financial receipt N/A |
| Map fidelity | N/A | N/A |
| Reliability | 500 live read-only API checks, local success | Actual free stock interaction worked; **BELOW** observed readiness, sustained availability U |
| Outperforming | None established under comparable methods | None |

Qualitative score rubric M material, G geometry, L light, A character/animation, C camera, I input, UI legibility, P performance, R regression safety. 0 unavailable/broken, 1 primitive, 2 coherent stylized, 3 convincing production, 4 documented comparable photoreal/industry-leading, U unverified. Current live 1/1/1/U/1/U/1/U/U; local candidate 2/2/1/U/2/2/2/U/2. Only this observed scene and controls, no portfolio average, no actual photoreal or 60 FPS claim.

## Reproduction and backlog
At clean parent `npm run build:casino`; preserve dist-casino/blueback3d.js and room.css. Obtain held build at the exact prior SHA; build this branch. Run `node --test deploy/test-solitaire-overview.mjs`, then `BASELINE_ASSET_DIR=/path/to/base CHROMIUM_EXECUTABLE_PATH=/path/to/chromium PROFILES=high,desktop,mobile,landscape,compact,retina node deploy/test-solitaire-overview-visual.mjs`. Use `HELD_ASSET_DIR=/path/to/held` and `EVIDENCE_DIR=/path/to/cold` with `deploy/test-solitaire-startup.mjs` for rotated cold test.
P0 no release until API worker stabilizes and actual guest flow verified; high- and retina-mode software timing inconsistent; measure real GPU/device, startup and recovery. P1 improve court illustrations, fanned overview and physically credible lighting with original art; do not replace semantic board. Next portfolio rotation [matrix](../../industry-benchmark-coverage.md) toward new Show Me the Dark chapters, unmeasured games and geographically accurate worlds.

## Final rotated cold-start diagnostic results
Three samples per version/profile; medians in milliseconds, baseline → held → optimized candidate. [Raw 27 final cold-context samples](final-cold.json).
| Profile | Wall ready ms | First synchronized ms | Actual linkProgram count in all trials |
|---|---:|---:|---:|
| High 960×540 | 570→827→586 | 2078→2889→2502 | 7→8→7 |
| Desktop 1363×936 | 770→704→525 | 2513→2306→2169 | 7→8→7 |
| Mobile 390×844 | 604→598→549 | 1988→1978→1833 | 7→8→7 |

At high, median ready wall time declined 29% relative to held candidate; first synchronized time declined 13%, but still took 20% longer than the original baseline. Final high trials all uploaded the 416×640 atlas instead of held 832×1280 at the same buffer, reducing the card atlas raw texel budget 75%. All 27 contexts loaded without errors. Shader link count returned to the baseline in every profile/trial. These are real local software measurements, limited sample size, not continuous FPS or a peer performance claim. Do not clear physical performance or high-tier load gate from this result.

At 14:56 CST main and live manifest advanced to `0f26d2b6161e` (STL Night 3 and Truth Ave Episode 3). Repeat read-only GETs to `/casino/me`, `/casino/rooms`, `/health` still all returned 500/1101; issue #84 updated. No production release.

## Regression checks
Current controlled-parent candidate: build succeeded, `npm run verify:saas` 240+51+150+5=446 pass, 0 fail and 4 new projection/geometry/texture size tests pass. Actual browser regression scripts for Blackjack, Dominoes, Roulette and Classic cabinet desktop/mobile completed successfully on the local practice server (no production stakes). Cabinet exercised practice only. [Regression summary and asset hashes](regression-summary.txt).

## Synchronization before publication
Rebased without file conflicts onto verified main/live manifest `0f26d2b6161edd138790be7e900cc458fb5e3d52`. Incoming differences concern STL/Truth Ave episodes, not the casino rendering files. Clean rebuilt candidate is byte-identical to tested JS and CSS: bundle `4e606ca7531abace69f376de83d90c5ba065ae50ed44c539136a1ded247e5d60`, room CSS `88c8bad796ac9853c8a7c7ebef195f20790bcd9c756efd0724a144d76b94a017`. The live baseline bundle was byte-identical after the new deployment. Repeated reversed-order actual local browser profiles: high ready 440→853 ms, synchronized median 20.8→31.4 ms; desktop 549→449, 80.1→31.1; mobile 445→440, 26→16. All three retain 12→3 submissions, actual stock, selection, no obstruction, no errors. [Raw resynced browser samples](resynced-paired.json). This confirms that high-mode performance is still variable/slower in some tests; hold even if API returns to health. Candidate is for review, not a production merge.

Resynced full verifier: 241+51+150+5=447 passed, zero failed; 4 new unit tests and earlier same-byte adjacent browser tests passed. No release due confirmed live/API blocker and high synthetic timing downside.
