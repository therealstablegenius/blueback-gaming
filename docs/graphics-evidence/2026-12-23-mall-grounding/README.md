# Howard Mall — grounded shoppers and display construction

Scope: one original 3D scene (`/mall`), four reused floors, not a whole-platform regrade. December 23, 2026 CST. Exact live and repository parent `4c1ef1d0bd97f264f4b22fb1e8544468e60169ca`. Live Mall JS and the exact built parent both SHA-256 `f0c6c1ac57ba9ab7378dd33d96d93db5dfe0a9901d8a884d5915b530fe4f8e24`. Entered the live scene without accounts, payments or camera access. All 73 known public world/room/alias URLs returned HTTP 200; reachability is not a per-game render or playthrough certification. The prior per-world inventory and baselines remain authoritative outside this pass.

## Critique and implementation
- Live entry: segmented bodies lacked contact shading, most stock shelves appeared to float, and a flat brown/cream concourse with repetitive facades, boxes and uniform light was visibly stylized. Existing horror/unease staging, no jumps or flashes, is deliberate. Character anatomy and motion are still well below production-quality.
- Original shelf backing and base cabinet joinery inside existing wall envelope; keep 3,600 stock transforms and colors per floor, every kind/label, all unit positions, sign swap rules, and shop collision step. Narrow modeled borders and shelf lips are a desktop near tier only: appended to existing batches and distance-compacted, omitted for coarse/explicit low. No altered shop access.
- Cheap baked diffuse cross-section approximation using 16 floor triangles instead of 2; retained prior seeded terrazzo and normal metallic/roughness material. Soft original 64x64 opacity texture (16 KiB RGBA base level, about 21 KiB with a full mip chain, excluding driver overhead), one instanced two-triangle contact footprint per drawn resident; follows the same body position and yaw, fades with original story light. It is not anatomy or heel/toe IK, actual directional cast shadows, AO ray tracing, global illumination, reflections, or captured HDR. It does not add lights, change the time-dependent story, or synthesize a different art/character.
- Retain all shopper simulations and story decisions. Render-only side-plane/vertical-plane culling uses the active viewport FOV, conservative 3m enclosing sphere and existing fog margin. An opt-in distant crowd tessellation tier (22–26 m low, 30–34 m desktop, two-metre hysteresis either side) preserves proportions, palette, pivot layout, gait shader and the exact original near/default geometry. Only Mall opts in; other callers of the shared Crowd class preserve its original default. Existing controls, collision, Howard shift, nine-receipt clues/endings, music, and city/street/game rules unchanged. No network asset/purchase/camera/finance/back-end changes.
- Provenance: all additions are original authored JS geometry and deterministic canvas work created within this pass. Existing terrazzo and character/architecture source are from the parent repository; no new third-party meshes or textures.
- Public technique references: [Three.js metallic-roughness PBR](https://threejs.org/docs/pages/MeshStandardMaterial.html) (environment mapping, real roughness and AO channels are industry tools); [Epic's documented contact shadows](https://dev.epicgames.com/documentation/unreal-engine/contact-shadows-in-unreal-engine) (screen-space depth-ray technique). This pass uses the low-cost contact approximation above rather than claiming either actual ray-marched contact shadows or AAA parity. Next true fidelity step: original continuous rigged bodies and clothes, real planted gait and skin/hair/eye materials, differentiated merchandise/architectural modules, physically calibrated environment lighting/reflectance, actual device benchmarks.

## Quality rubric
Existing 0–4/U: 0 broken, 1 primitive prototype, 2 coherent stylized/preproduction, 3 production-quality, 4 demonstrated industry-leading photoreal quality under comparable tests; U unmeasured. Materials/geometry/lighting/animation/camera/input/UI/performance/regression (M/G/L/A/C/I/UI/P/R). Whole sampled Mall stays **2/2/1/1/2/2/2/U/2**, with local shelf assembly and contact grounding 1→2. This is art/engineering judgment, not an independent comparison. P remains U on actual GPU/mobile hardware; no 60 FPS, whole-device memory, latency, cold-load or complete accessibility certification. The largest gap is not more filters: require high-fidelity original bodies and motion, materials and light transport.

## Test method
Use exact parent build (unchanged other assets) and candidate build, Chromium via Playwright on AMD EPYC 9V74 virtual host, ANGLE/Vulkan SwiftShader software rendering, desktop 960x640 CSS DPR 1 normal motion, portrait 390x844 CSS DPR 2 reduced motion (actual low-tier 487×1055), compact 320x568, landscape 568x320, explicit low desktop. External network blocked in local fixtures. Fixed camera positions, actual keyboard/pad actions, camera and audio state, sampled shader/page/asset errors, 3 warmups and 5 synchronous full draws with `gl.finish()` and 1px readback; short requestAnimationFrame intervals and initialization wall time separately. Readback and software CPU measurements include command submission and forced completion, not perceived display FPS. Compare exact parent and candidate in separate fresh contexts, then an additional local test-only ABBA/BAAB same-document swap restoring old fine-instance list, floor plane, original near geometry for all shoppers, and old crowd cull; instrumented served asset never shipped. Swap overhead excluded from forced readback; actor transforms held within each measurement block. Counts checked against independently loaded parent/candidate (small variation with clerk visibility). Additional host load and scheduling variation is large; physical GPU timing, actual memory and thermals unknown.

Reproduce:
```sh
npm run build:casino
BASELINE_ASSET_DIR=/path/to/exact-parent/dist-casino/casino-floor \
 CONTACT_TEST=1 EXTENDED=1 EXTENDED_PROFILES=desktop,mobile \
 node deploy/test-mall-visual.mjs
node deploy/test-mall-swap.mjs
npm run verify:saas
```
Use `CHROMIUM_EXECUTABLE_PATH` and `PLAYWRIGHT_MODULE` as needed. `EVIDENCE_DIR` for screenshots and raw results.

## Iterations and measured result

The first high-tessellation floor and all-trim version failed the forward-view timing gate. V2 used only 16 floor triangles and culled shoppers outside the view planes. V3 restricted fine geometry to desktop nearby cells, but low/landscape and individual views still showed adverse/noisy timings. Rejected measurements are retained separately. V4 adds the coarser original distant tessellation without changing the close model: 1,898 → 726 triangles per far instance (61.7% fewer); close attribute/index byte fingerprint identical (2090951816). A second crowd batch only when nonempty costs another draw and a small instance buffer. All other Crowd consumers retain the identical default.

| Profile (actual render buffer) | Exact parent → V4 pooled forced-render median (ms) | ABBA same-document parent-proxy → candidate median (ms) |
| --- | ---: | ---: |
| Desktop 960×640 | 265.8 → 217.1 | 305.5 → 197.4 |
| Portrait 487×1055 | 115.1 → 98.8 | 150.5 → 122.2 |
| Compact 320×568 | 70.7 → 44.8 | 56.2 → 54.3 |
| Landscape 568×320 | 76.2 → 67.6 | 70.7 → 71.1 |
| Explicit low 960×640 | 130.1 → 149.8 | 106.5 → 109.2 |

These are pooled medians of four sampled views, not FPS or a guarantee every view is faster. Desktop concourse 108,336 → 78,492 triangles (39 bodies, 28 far), 122 → 124 draw submissions; storefront 130,818 → 10,706 triangles with 65 → 1 shopper draw instances; far end 102,936 → 72,206 triangles. Desktop store is 6,888 → 8,246 triangles; its additional joinery is intentional. Portrait concourse 60,830 → 49,172 triangles, desktop texture handles 51 → 52 and geometry handles 67 → 69 (not bytes). Short rAF pooled medians desktop 208.3 → 233.3 ms, portrait 150.0 → 108.4, compact 25.1 → 16.7, landscape 33.3 → 58.3, low 191.7 → 83.3; short, unsynchronized callback samples, **not display FPS**. Cold-ish initialized wall time 1.5→2.6 s desktop, 2.1→1.8 s portrait; mixed load and callback results. Some individual views (including low/portrait far end and desktop store) were slower in a same-document probe. Shared software host timing was very variable across independent loads; the geometry reductions are the more reproducible objective evidence. Physical hardware performance must still be measured.

Main paired test: 10 fresh desktop/phone/compact/landscape/explicit-low scenarios, with 4 full nine-receipt endings (exact-parent and candidate desktop and portrait); all 4 elevator changes retain count and stock transform+color fingerprints 3718921201, 3034778136, 1393521158, 3031485235. Actual movement and touch cancel, use key/button, interaction, receipts and sound control state. 25 independent camera-frustum witnesses: 237 conservatively visible resident-sphere checks, zero missing. Shadow centers matched compacted bodies within 4e-10 scene units; dark-stage fade checked. Exact original near crowd topology/attribute hash across all profiles, far mesh lower triangles. No uncaught page, shader or missing local asset errors. Browser sound state is not physical audio output.

Shared default smoke: Causeway enters its 47-door list, Drag menu boots and Kansas City 3D boots with the existing offline federal-record/mock surroundings fixture, no actual device geolocation/camera or network. All three default-body fingerprints are unchanged (Drag samples imported default separately); no sampled shader or uncaught page errors. Complete local build, `npm run verify:saas` PASS (226 root + 51 nested + 143 release + 5 SaaS = 425 Node checks; 22 mock-only Peer Pay transport checks; five disposable demo settlements/witness and tamper refusal). No live wagering, wallet, or account changes. See [raw test gate summary](gates.txt), [shared smoke](shared-smoke.jsonl), [matched V4 data](paired-v4.json) and [diagnostic swaps](swap-v4.json).

## Final performance gate — HOLD, not a production release

Reversed fresh-page run (candidate first), and additional alternating same-document run, completed on the same software renderer with the same render buffers. Both include the original low and landscape profiles. The pooled four-view medians, milliseconds:

| Profile | Reversed exact parent → candidate | Repeat ABBA parent-proxy → candidate |
| --- | ---: | ---: |
| Explicit low 960×640 | 131.85 → 134.60 | 110.00 → 132.75 |
| Landscape 568×320 | 50.05 → 73.95 | 62.30 → 67.30 |

Despite lower submitted geometry, low/landscape regression risk has not been ruled out: repeat same-document low is ~21% slower and landscape is ~8% slower; the fresh-page landscape result is ~48% slower. These are software-render test signals, not physical-device FPS. **No merge or deployment**. Keep the candidate isolated with its tests and evidence. Next: preserve the exact parent low/landscape path or further reduce shadow/instance work and shelf overdraw; remeasure pooled and worst-view timings (not just triangles) against the then-current production parent, test on physical GPUs and phones when available. See [reversed independent results](repeat-v4.json) and [repeated controlled swap](repeat-swap-v4.json).

### Synchronized handoff

Rebased onto then-current main `53d03ea0cebc37988c5e3406f182148a0fd92071` (I-70 phone/night/seasons and road/street updates; also includes London street atlas work). Live build JSON confirmed that parent was deployed. Rebuilt on synchronized source: exact candidate JS SHA-256s in candidate.sha256 still match. Eight checked Mall dependencies (HTML/CSS/core, walk-kit, three.module, HowardShift, Truth Ave humans, campaign) byte-identical to the originally tested build. Full synchronized `npm run build:casino` and `npm run verify:saas` exit 0: 226 + 51 + 146 + 5 = 428 Node checks and 22 mock-only adapter checks. The full browser suite above was performed before rebase, not represented as freshly repeated on synchronized source. No main update; no deployment attempted.
