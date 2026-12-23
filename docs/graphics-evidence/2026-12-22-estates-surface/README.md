# Estates — continuous equine leg skins and anatomical surface response
December 22, 2026 CST. Rendering-only rotation; the existing seated rider overhaul and walking animation work remain intact.

## Baseline and goal
Initial live stamp `a9523cf3420a37bef1195bcd8661150e4f7df130` and built Estates, horse and equine source responses compared byte-identically. Live Estates entry showed four free-first-deed estate choices and the game credit disclaimer. No live deed claimed, purchase, credit movement, camera or backend action. Local fixture isolated from network and APIs exercises the actual rendered game. Before working candidate, current main advanced to `c77bce4b37f14362970a97ffbe200aa51971e1a2` (I-70 motorcycle/traffic); it did not modify any Estates assets. That revision became the exact test parent. The route check includes 48 established public paths plus /tour and /book-tour (50 HTTP 200 responses; not a render test or booking). I-70 and the tour are separate follow-up coverage, not graded by this patch.

Close baseline view: horses had visible overlapping capped segment shoulders/knees/hocks, rigid-looking gaps and dark artifacts when bent; a single .74 material for coat, mane, hoof, muzzle and eye looked uniform. Rider was already seated (not a new fix in this rotation). The original torso also remains noticeably faceted; ranch terrain is stylized, and the low-tier rider remains simple.

## Candidate and provenance
- Replace overlapping independent leg cylinders and joint spheres with a single connected 13-ring skin per leg, using actual existing shoulder/stifle, carpus/hock, cannon and coronet joints. Two normalized bone influences across bend rings; integrate Clydesdale feather silhouette into the same surface. No gait target, animation cadence, foot/knee anchors, speed, collisions, selected breed, missions, economy, tack or rider motion changes.
- Nonmetallic metallic–roughness PBR material remains one draw per body. An authored scalar vertex attribute supplies seven material responses (.67 coat, .83 hair, .48 skin, .43 hoof, .19 eye, .13 pupil, .93 nostril). This is a qualitative approximation, not measured equine BRDF. Softer anatomical muzzle, lower-leg and blaze variation; horizontally elongated pupil and no painted fake white eye highlight.
- Both existing mesh LODs use the same approach. No new texture download, no additional material groups, no external art, no licensed asset or purchase; geometry and surface values are original source-generated. One extra float per vertex, fewer total vertices/triangles, no additional drawables. No hair grooming, scan-grade normal maps, HDRI, new indirect illumination or physically simulated fur claimed. Direct lights and environment stay exactly as before.
- Technique references: [Three.js MeshStandardMaterial](https://threejs.org/docs/pages/MeshStandardMaterial.html), [Epic Physically Based Materials](https://dev.epicgames.com/documentation/en-us/unreal-engine/physically-based-materials-in-unreal-engine). Both document differentiated roughness in metallic–roughness PBR; they are method references, not copied art or a claim of engine/quality equivalence.

## Method
Actual local browser game from `npm run build:casino`; exact baseline built runtime overridden only for the Estates source modules listed in the fixture. Local in-memory game credits, fixed flat/KC/day/clear and no imagery for controlled comparison; real keyboard W, portrait and narrow touch movement/cancel; existing stable menu, mount, dismount, wagon hay mission and pet controls, seated patrol and eight stable horses. Reduced motion true. Freeze only for paired side camera captures and gl.finish plus one center-pixel readback; two warmup renders then seven blocking samples per pose. Final fixed-phase capture aligns the sampled poses between builds. This is synchronous render latency on virtual Chromium with CPU SwiftShader, not FPS or actual-device timing. Desktop actual 960×540; portrait 390×844; compact CSS 320×568 with actual 640×1136. Host reports AMD EPYC 9V74 80-Core Processor; allocations/host load unknown. No actual GPU, display cadence, physical device, VRAM, or real terrain/photometric validation. The test reports route-to-ready wall time only, not user-perceived complete load. No new audio code and no real speaker or live multiplayer checks.

Reproduce:
```sh
npm run build:casino
npm run verify:saas
BASELINE_ASSET_DIR=/path/to/exact/parent-built-floor node deploy/test-estates-equine-surface.mjs
SURFACE_PASS=1 REVERSE=1 BASELINE_ASSET_DIR=/path/to/exact/parent-built-floor \
 EVIDENCE_DIR=/path/to/captures node deploy/test-estates-equine-visual.mjs
```
The geometry check samples all seven breeds and both detail tiers, verifies finite posed vertices, weights, valid bone IDs and material classes, stable LOD, lower triangle count and unchanged baseline joint positions/orientations across idle/graze through gallop with both normal and reduced motion (72 pose steps per breed/tier).

## Priorities and scoring
Overall horse/rider/wagon M/G/L/A/C/I/UI/P/R remains 2/2/1/2/1/2/2/U/2; 0 broken, 1 primitive, 2 coherent stylized/preproduction, 3 convincing production, 4 demonstrated photoreal/leading quality, U unmeasured. The leg surface/joint continuity alone moves 1→2; differentiated material response 1→2. This is not AAA and no overall point is claimed. No new score for other games. P1 next: true high-resolution authored horse skin/strand normal/roughness maps, more realistic head/torso/saddle sculpt and mane/tail, calibrated indirect lighting, uneven-terrain hoof contact and distance-matched stride, rider posture/motion and human low-tier mesh, real physical GPU/mobile measurements. Rotate next to London character/architecture and weakest Oracle/table scene, then other unscored environments and newly discovered tour.

## Geometry results

All 14 breed/tier cases passed; joint position/rotation delta against the frozen parent was at most 5.96e-8 (floating-point quaternion angle noise). Aggregate across seven distinct shared meshes: desktop 55,188→47,628 triangles and 31,746→25,914 vertices; low tier 28,848→25,448 triangles and 17,386→14,194 vertices. A Quarter Horse desktop body uses 7,792→6,760 triangles, low body 4,060→3,604, excluding tack. Clydesdale desktop 8,316→6,948 and low 4,368→3,704. Identical joint counts (20) and LOD count. See geometry.jsonl. Original mesh source delivery grows by 2,435 bytes before compression; no new runtime asset requests.

## Matched visual evidence, browser interaction and performance
All six exact-parent browser runs (three before and three after) passed with no recorded uncaught page, shader/GL or missing local asset errors; actual movement, seated mount/patrol, hoof height at idle, stable eight horses, dismount/reset, wagon and pets confirmed. Exploratory (before-first order) also passed six. Desktop mounts the existing skinned-human asset; low-tier/mobile uses original simplified human, explicitly visible in captures.

- [Desktop close before](before-desktop-close.jpg) · [after](after-desktop-close.jpg)
- [Desktop gallop before](before-desktop-gallop.jpg) · [after](after-desktop-gallop.jpg)
- [Desktop herd before](before-desktop-herd.jpg) · [after](after-desktop-herd.jpg)
- [Portrait close before](before-mobile-close.jpg) · [after](after-mobile-close.jpg)
- [Compact real HUD before](before-compact-hud.jpg) · [after](after-compact-hud.jpg)
- [Compact herd before](before-compact-herd.jpg) · [after](after-compact-herd.jpg)

Blocking render measurements (ms, pooled seven samples per study × three poses × two runs = 42 per cell; approximate empirical 90th percentile; no actual FPS):

| Actual canvas | Exploratory median before→after | Exact reversed median before→after | Pooled median before→after | Pooled p90 before→after | Scene triangles |
|---|---:|---:|---:|---:|---:|
| 960×540 desktop | 445.2→513.1 | 533.9→664.5 | 483.5→552.6 | 776.4→807.5 | 137,225→132,585 |
| 390×844 touch | 240.5→209.5 | 218.7→227.7 | 223.9→211.5 | 313.4→265.2 | 34,538→31,842 |
| 640×1136 compact touch | 434.5→340.5 | 501.6→328.9 | 469.6→334.7 | 642.4→445.9 | 65,492→62,340 |

Desktop isolated page timing regressed in both orderings; this is a real adverse observation, not erased by the favorable mobile numbers. Scene geometry counts improved on all profiles; mounted horse including tack has 16 visible drawables unchanged (desktop 9,168→8,136 triangles; low 5,436→4,980). Route-to-ready (ms) varied: exploratory desktop 7353→5226, portrait 5280→2214, compact 2348→4746; exact desktop 6102→8013, portrait 3632→5019, compact 4797→4668. No load-time improvement claim. All raw samples in exploratory-results.jsonl and final-results.jsonl. Further same-scene swapping is used because separate page setup and shared CPU conditions differ.

**Controlled same-scene probe.** A separate normal-motion desktop context mounted through actual input; then one frozen real-world scene swapped only the equine-body and low-LOD geometry and material references, retaining the candidate's identical tested bone transforms, all lighting, other objects, camera, and framebuffer. Baseline coat overrides on patrol are not replicated by the probe, but all seven base breed geometry classes are. Alternating ABBA/BAAB over 12 samples per version after warming both shader variants; 68 meshes/16 distinct geometry pairs, draw calls equal at 728, triangles 137,225→132,585. Median 776.1→650.4 ms; empirical p90 902.7→1075.6 ms. First and second halves vary substantially. The median contradicts the separate-page adverse desktop result, but tail latency here is adverse. This is a software renderer proxy under noisy host conditions, not actual frame pacing or a claim of device FPS. All recorded page/shader/network checks passed; see swap-normal-motion.jsonl. Repeat on a separate matched reduced-motion context before a release decision.

**Reversed noise check, reduced motion:** same 68 skins/16 pairs, 728 draws, 12 samples per variant. Median 740.4→723.8 ms; p90 1112.4→850.0 ms. Combined across the two same-scene probes (24 per variant), median 750.8→712.8 ms and p90 1185.7→1075.6 ms. The direct substitution mitigates scene/time differences and neither independent same-scene median regressed. Tail remains noisy and individual normal-motion tail regressed. Given visibly improved joint surfaces, fewer geometry submissions, identical gameplay transforms and all interaction gates, the controlled proxy supports the limited rendering release; physical-device FPS and actual frame pacing remain unverified and the separate-page desktop regression is tracked as an explicit follow-up. No claim that this patch improves overall game FPS.

**Regression release gate:** exact-current main parent build and `npm run verify:saas` passed: 205 root + 51 nested + 140 release + 5 SaaS = 401 Node tests, 22 separate mock-only Peer Pay checks, and demo ledger exercise. Fourteen standalone breed/tier checks, six exploratory and six exact reversed browser runs, two same-scene performance probes (normal/reduced motion) passed. No actual credit transaction, real-device audio verification, live multiplayer or physical-device GPU tests. See `routes-before.txt` for 50 reachability responses. No new costs. Production publication requires exact current-main fast-forward, existing Cloudflare pipeline and post-release matching asset evidence. This record documents the tested candidate, not a preemptive assertion of deployed status.
