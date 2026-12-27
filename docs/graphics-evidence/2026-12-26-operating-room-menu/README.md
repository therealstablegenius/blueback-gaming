# Operating Room — visual quality, UI and interaction scorecard
December 26, 2026, 02:50–02:58 CST. Original Blueback University fictional training game; no clinical or medical-device validation. This is a presentation-only draft, not a release.

## Source and live verification
- Audited source and initial live build `8de2c0765051af70ac489d39475e3ecdd1dc42a7`. Latest main/live recheck `baa2ad196314f2998574ccf41a4c48af670fd045`. Public /operating-room (redirect to /casino-floor/operating-room.html), /ekg and /anatomy return HTTP 200. OR built HTML, JS, CSS unchanged across deployments; live JS blob dbb294eb52aa24ee3716bd74730569c25a224584 and CSS 170692b3e51afeaf3fd5c6aea042aa5d9852b545 exactly match both source commits. Built HTML has normal shared narrator/radio injection. Exact main target paths and current main synced before branch creation.
- No new assets or third-party content; original scene mesh/materials, existing physics and instrument definitions remain unchanged. Three source files only: HTML/CSS/JS menu presentation. One vertically scrolling drawer on compact displays, responsive header/menu expanded state, Escape/focus restore, 44 CSS px mobile instrument/procedure/menu buttons, wider toolbar, static toast with reduced-motion. Radio floating box temporarily hidden while the drawer is open; existing placement priority integration, no station/media/power/volume/audio code changed. Desktop fixed panels remain at identical tested coordinates. No changes to learning rules, physiological model, haptic bridge, recording, grading, data, accounts, financial systems, gameplay or other worlds.
- Initial screenshot pairs show overlap and tool/radio obstruction at mobile sizes. Candidate drawer restores readable flow and all procedure/monitor controls, hides floating tool/radio UI only while drawer is open, restores on close. Camera/tissue still too large at portrait/compact widths; not photoreal, not addressed in this pass.

## Controlled local evidence
Host AMD EPYC 9V74, ~9.7 GiB visible RAM, Linux, Chromium 158.0.8127.0 headless with ANGLE Google Vulkan SwiftShader software rasterizer; CSS resolution = canvas resolution (DPR1). Same public built assets copied locally, candidate HTML reproduced the identical build injection of shared modules. Local loopback server only, external/media/API/WebSocket denied or unavailable; radio/narrator off in isolated test contexts; no public gameplay, no real people, no real wagering or network, no clinical assessment, no actual listening. Synthetic mouse/CDP touch interactions on a training model, not a physical touch device. No purchases/assets added.

| Profile (CSS px) | Before passed | After passed | Before / after overlapping panel CSS px² | Toolbar height before / after CSS px |
|---|---:|---:|---:|---:|
| Desktop 1280×720 (mouse, normal) | 14/15 | 15/15 | 0 / 0 | 56.3 / 56.3 |
| Portrait 390×844 (touch, reduced) | 12/20 | 20/20 | 14,562.6 / 0 | 237.5 / 113 |
| Compact 320×568 (touch, reduced) | 11/20 | 20/20 | 25,260.5 / 0 | 282.8 / 164 |
| Landscape 568×320 (touch, reduced) | 10/20 | 20/20 | 67,775.3 / 0 | 146.9 / 113 |
| Total | **47/75** | **75/75** | — | — |

Raw [before](before-results.json), [after](after-results.json), [existing OR CPU tests](or-unit.tap). All three existing OR source CPU tests passed with unchanged core/MPM source. Earlier shorter probe (42/63 → 63/63) retained separately; compact procedure center hit varied with radio placement, so individual baseline status can vary between runs. Expanded run checks all seven procedures' reachability, monitor controls, menu state/focus, synthetic motion contact and release, debrief, Reset, radio control restored (off), local JSON export schema/count, desktop/compact resize, zero runtime page errors, target dimensions and reduced-motion toast. Local export was synthetic, downloaded file deleted. No actual haptic connection attempted.

Idle 12-rAF-window medians around 16.7 ms on all four before/after; largest observed baseline stalls 2,249.8 ms desktop, 1,033.3 ms compact, 1,000 ms landscape; candidate desktop 4,183.2 ms. Shared virtual software browser scheduling and overlapping test execution make this **not** reliable GPU FPS, latency, 1% low or performance improvement evidence. Local boot wall samples (ms) 868→758, 392→532, 844→711, 785→525, one per profile; mixed and not production network load. Hardware memory/VRAM and actual input-to-photon remain U.

Screenshots: [before landscape](before-landscape-menu.jpg) / [after landscape](after-landscape-menu.jpg); [before portrait](before-portrait-menu.jpg) / [after portrait](after-portrait-menu.jpg); [before compact field](before-compact-initial.jpg) / [after compact field](after-compact-initial.jpg); [candidate monitor](after-portrait-monitor.jpg). Time-varying procedural scene, not pixel-identical claim.

## Benchmark and rubric
Scale: 0 broken/unavailable; 1 primitive prototype; 2 coherent stylized/preproduction; 3 convincing production quality; 4 demonstrably industry-leading using comparable evidence; U unverified. No averaging U. Per-dimension provisional source/visual baseline → candidate: M material 1→1, G geometry 1→1, L lighting 1→1, A animation/tissue movement 2→2 (representative, no anatomical validation), C camera 1→1, I input 1→2 compact obstruction removed, UI 1→2, P performance U→U, R regression/polish 1→2 local gates only. No industry-leading result established.

Public first-party peer evidence (documented capabilities, not equivalent devices or measured peer timing):
- [Medtronic Touch Surgery Simulations](https://www.medtronic.com/en-us/healthcare-professionals/specialties/touch-surgery/simulations.html) describes 200+ simulations and 17+ specialties in its mobile app; [procedure library](https://www.touchsurgery.com/simulations). Blueback has 7 original procedures. **Below benchmark on documented content breadth only**; no peer app/account/device test.
- [VirtaMed LaparoS essential skills](https://www.virtamed.com/en/products-and-solutions/simulators/laparos/essential-skills): mixed reality, authentic physical handles and objective feedback. Blueback software-only simulated field, motion and optional localhost haptic interface. **Below benchmark on documented physical-instrument integration**, hardware and validation unverified. No clinical performance comparison.
- [W3C Reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html), [Focus Not Obscured](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html), [Target Size (Enhanced)](https://www.w3.org/WAI/WCAG21/Understanding/target-size): achieved internal layout controls at tested widths (44 CSS px selected buttons, no panel overlap, focus return); **not a full WCAG audit**. [Three.js physical material reference](https://archive.threejs.org/docs/api/en/materials/MeshPhysicalMaterial.html) clarifies that material type by itself does not establish photo-realism. Existing clearcoat/sheens lack measured reference textures and calibrated HDR environment.

| Metric | Blueback status | Peer comparison |
|---|---|---|
| Photoreal materials, geometry, shadows/GI/reflections, camera and animation | Simplified procedural field, direct lighting; no high fidelity source validation | U, no equivalent scenes/settings |
| Gameplay/learning breadth | 7 original simulations vs 200+ documented | Below (catalog feature only) |
| Actual motion/target input | Synthetic pointer/contact counts, path and release verified local | U; no same-device peer latency |
| Desktop/mobile navigation/UI | 15/15 desktop, 60/60 mobile candidate; fixed overlap | U against peer; internal goal met |
| Frame time, stability, load, memory | Raw samples only, one run with outliers; no controlled GPU hardware | U |
| Onboarding and accessibility | Width/focus/reduced motion subset verified, not screenreader/clinical validation | U |
| Audio/narration/haptics | Shared code loaded and box restored off; no audio or physical haptic testing | U; documented instrument integration behind hardware peer |
| Local save/recovery | JSON export schema/count passed, debrief and reset passed; no cross-device restore | U |
| Network/multiplayer | No authenticated or live network interaction; optional local WS untested | U |
| Geographic map fidelity, casino demo/receipts | Not applicable to this selected training scene; carried forward in portfolio | U other scenes |
| Outperforming / comparable | No same-method peer performance tests conducted | None verified |

Reproduce: copy exact built assets from live or pinned full `npm run build:casino` into an isolated directory. Run `MODE=before ASSET_ROOT=<baseline-assets> EVIDENCE=<output> node deploy/check-operating-room-menu.cjs`; then `MODE=after ASSET_ROOT=<baseline-assets> CANDIDATE_ASSET_DIR=<candidate-built-assets> EVIDENCE=<output> node deploy/check-operating-room-menu.cjs` with Playwright (NODE_PATH engine/axiom/node_modules as needed) and optional CHROMIUM executable. CI workflow builds both baseline and head; no deploy. Screenshot controls can scroll independently across captures; DOM rectangle and actual pointer targets are the primary evidence.

## Priorities / gates
P0: full exact-head builds/release/graphics gates and artifacts; actual iOS/Android touch, keyboard and assistive tech; active radio/narrator audibility and drawer transition; current-main sync. P1: fit camera to usable field between toolbar and header, independently verify gesture ownership and canceled contact, original calibrated materials and lighting, optimize worker/geometry resource lifecycle with frame traces on real GPU. P1 educational owner review for anatomy, numerical model, safety and accurate learning claims; do not market clinical competence. P2: local haptic bridge with approved hardware, deeper curriculum and multi-device recovery via assigned University owner. 
Hold draft; no Cloudflare deployment unless exact current-main gate and residual safety are met. No changes to protected financial/backend systems. Full [portfolio coverage](portfolio.md).
