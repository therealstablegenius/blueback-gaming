# Chroma Toxic Causeway — December 23, 2026 (CST)

## Baseline and scope

Audited the live [Causeway](https://bluebackgaming.com/casino-floor/causeway.html) and exact main commit `5f64812af7ec90c207fcdd411ea834b7692bfdc7`. The live build stamp and cache-busted module matched the checked-in parent bytes. The visually inspected first-person scene had a thin, untextured purple strip, floating rectangular door frames, brightly coloured ribbons, a surreal sky and rudimentary NPCs. The list contained 46 destinations. `live-before-routes.txt` covers 70 known public platform URLs (HTTP 200 following redirects is reachability, **not** gameplay certification).

## Authored assets and rendering

- Original repeated slate-tile albedo, normal and roughness channels, deterministic pixel generation, mipmaps; compact 128² diffuse tile, explicitly requested non-coarse high 256² PBR maps. No external model, texture, paid license or asset service.
- A flush structural deck, inset trim, interrupted rail sections, 46 door landings and shared chamfered bronze portal geometry with plaque supports. The pick plane, door transforms, labels, list and route target are the parent's exact values. Model tests raycast across the deck/landings and doorway openings.
- Architectural mesh spans and the existing ribbons are independently frustum-cullable. Ribbon positions, normals, UVs and triangles are copied exactly from the original Three.js tube.
- Compact sky is a deterministic equirectangular bake of the original nebula at time zero, with slower angular drift instead of the original evolving warps. It is **not** an HDR image-lighting probe. The high tier retains the original procedural sky. Camera far plane 190m rather than 420m (opaque fog reaches its full colour at 170m); tiny distant silhouettes can disappear, but routes remain present and reachable. The sky radius is 184m. All 44 default/18 coarse decorative people's seeds, continuous path and gait state remain simulated; only camera-visible spheres are submitted to the original crowd mesh.
- Benchmarks: [Epic physically based materials documentation](https://dev.epicgames.com/documentation/en-us/unreal-engine/physically-based-materials-in-unreal-engine), [Khronos glTF 2.0 specification](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html), [Three.js renderer information](https://threejs.org/docs/pages/WebGLRenderer). These are technique references, not a claim that this browser implementation is equivalent to contemporary AAA rendering. Real indirect light, scene-calibrated reflections, shadow/contact detail, physically realistic cloth and hair, higher detail rigged character anatomy, and actual measured hardware budgets remain absent.

## Performance gate

Headless Chromium using ANGLE/SwiftShader (software, AMD EPYC 9V74 host CPU), CSS viewport/drawing buffer as specified, device scale 1, local static full build. No physical mobile or discrete GPU was accessible. Sixteen alternating paired synchronous draws after four warm-ups, using render + one-pixel readback + gl.finish, with same fixture camera near the bridge entrance. This is a renderer-cost proxy including submission, readback and scheduling, **not** FPS or input-to-photon latency. Browser frame timestamps and cold local load times are noisy; raw samples are retained. Parent and candidate screenshots are actual renderer captures, not concept art. The sky differs intentionally at matched time in compact; crowd moves naturally in the actual interaction screenshots. No live play, wagering or payments were performed during local tests.

| Iteration | 1363 × 936 median, ms | p95, ms | Gate |
|---|---:|---:|---|
| 1: single architectural batches | 300.45 → 416.45 | 540.40 → 868.00 | rejected |
| 2: independently culled exact spans | 263.85 → 355.65 | 543.20 → 634.30 | rejected |
| 3: compact nebula bake | 247.20 → 368.40 | 400.10 → 478.90 | rejected |
| 4: bounded camera, UV sky | 308.45 → 331.35 | 416.60 → 707.60 | rejected |

The initially attractive visual result does not justify a performance regression. The rejected figures must not be represented as production improvements.


Iteration 5 added conservative camera-frustum culling of the existing instanced decorative crowd. One desktop repeat was 108,108 → 77,848 triangles, 198 → 180 draw calls, 256.15 → 231.10ms median / 313.10 → 312.50ms p95. A full six-profile run at equal buffers recovered desktop/high medians and mobile portrait reduced-motion, but the compact/mobile-motion p95 and landscape median were adverse. See `equal-buffer-v5.json` (raw samples, renderer counters, interaction and boot probes). This version was **not** a release candidate. Iteration 6 additionally reduces the coarse/explicit-low 3D buffer to 80% of CSS pixels at DPR 1, capped at DPR 1 on higher-DPR coarse devices; the native CSS interface and hit geometry remain unchanged. This is an intentional resolution/compute tradeoff, not a same-resolution speed claim. The final gate uses 32 matched warm samples rather than 16 to reduce sensitivity to one maximum outlier.

| Final gate profile (32 paired draws) | Drawing buffer parent → candidate | Median ms parent → candidate | p95 ms parent → candidate |
|---|---|---:|---:|
| Desktop default | 1363×936 → 1363×936 | 159.85 → 166.45 | 433.90 → 471.70 |
| Portrait reduced motion | 390×844 → 312×675 | 36.60 → 32.10 | 71.60 → 79.20 |
| Portrait normal motion | 390×844 → 312×675 | 28.10 → 24.35 | 56.00 → 89.80 |
| Small portrait reduced motion | 320×568 → 256×454 | 36.45 → 37.30 | 61.20 → 76.00 |
| Landscape reduced motion | 844×390 → 675×312 | 31.60 → 34.65 | 129.90 → 92.00 |
| Explicit high desktop | 1280×720 → 1280×720 | 174.65 → 169.80 | 433.40 → 351.50 |

At matched entrance camera, default desktop triangles fell 108,108 → 77,848 (−28.0%) and draw calls 198 → 180. Portrait 53,826 → 47,304 (−12.1%) and 157 → 136 draw calls. These counters are submissions, not measured GPU time or VRAM bytes. The desktop proxy is noisy across repetitions and normal-motion portrait p95 is repeatedly adverse, despite a better median and lower default buffer. Small portrait p95 was also adverse. **Do not merge or deploy on this evidence alone.** Further profiling on actual mobile and desktop hardware and tighter upper-tail render budgets are needed; a future matched repeat can inform the next review, but cannot establish physical-device frame pacing.

### Browser and image evidence

- [Before desktop entry](before-desktop-walk.jpg) · [Candidate desktop entry](after-desktop-walk.jpg)
- [Before actual door approach](before-desktop-door-use.jpg) · [Candidate actual door approach](after-desktop-door-use.jpg) — clear support under the door rather than a floating frame.
- [Before mobile entry](before-portrait-walk.jpg) · [Candidate mobile entry](after-portrait-walk.jpg)
- [Before high tier](before-high-walk.jpg) · [Candidate high tier](after-high-walk.jpg)
- [Final raw measurements and browser assertions](gate-v6-results.json); [exact 46-door inventory](door-inventory.json); [asset hashes](candidate-assets.sha256). Repeated door/link/pick arrays in each profile are compacted to counts and SHA-256 digests; the test checked full deep equality.
- Six matched desktop/mobile emulated profiles: real W keyboard or touch-forward hold moved the avatar, list opening/closing and all 46 identical destinations passed, exact transforms/pick dimensions retained, hint showed Truth Ave, keyboard E or touch USE navigated to the correct intercepted local fixture. Canvas accessibility label, CSS width/44px minimum existing controls, reduced-motion shader time zero and no shader/page errors checked. Mobile hardware and screen reader not verified.
- No-WebGL2 fallback retained 46 plain navigation links; its original intentional no-WebGL exception is reported in `fallback.json`. WebGL context loss/restore succeeded in the local software run, actual direct touch on the restored portal navigated to the expected local fixture (`context-restore.json`). No live game or financial actions taken.

### Longer independent mobile repeat

64 paired samples, same candidate bytes and displayed buffer settings, `repeat-v6-results.json`:

| Profile | Median ms | p95 ms |
|---|---:|---:|
| Portrait normal motion | 22.70 → 20.10 | 40.50 → 52.80 |
| 320px compact | 23.50 → 22.25 | 50.70 → 59.20 |
| Landscape | 25.90 → 21.25 | 77.10 → 59.30 |

The repeated adverse normal portrait and small portrait p95s (30.4% and 16.8% higher) confirm the release hold. They do not prove a physical GPU regression, but cannot establish regression safety. 24 further camera-direction/frustum probes (desktop and portrait, start/middle/end, four yaw directions) retained the seeded simulated population and reported zero visible persons missing; `crowd-sweep.json`. Untested: physical graphics devices, physical phone battery/thermal and VRAM, screen readers, real multiplayer/audio playback, and true HDR/reflections/GI. No purchases.

### Concurrent main and release status

During this audit, a separate I-70 lighting/skylines change (#73) advanced main and the live site to `3d3f7b9e7babad048775d63624ec928464fcffbc`. The live Causeway script still exactly matched the audit parent. The isolated branch was synchronized to this newer main by applying only the tested Causeway modules, its build allowlist entry, test gate and audit notes, retaining all I-70 main changes. No main ref was modified by this worker, and no Cloudflare release was triggered by it. The candidate remains held.

The synchronized full build passed and all six SHA-256 checks for actual browser-tested Causeway assets passed. `npm run verify:saas`: 215 root + 51 nested casino + 149 release (including 5 Causeway model tests and the newly merged I-70 tests) + 5 SaaS = **420 Node tests, zero failures**, plus 22 mock Peer Pay adapter checks and the deterministic demo. The preceding exact-parent candidate also passed 215 + 51 + 146 + 5, plus the same mock checks/demo. Browser and crowd probes are additional. The unresolved rendering-tail gate is a separate block, not a functional test failure. Do not use this candidate as a production quality claim.

Qualitative 0–4/U scores (existing rubric M/G/L/A/C/I/UI/P/R): live 1/1/1/1/1/2/2/U/U; isolated candidate **2/2/1/1/2/2/2/U/1**. Level 2 is coherent stylization, level 3 convincing production quality, level 4 demonstrably photoreal under comparable evidence. P is unmeasured on physical hardware. R is held by the tail-cost risk. Prioritize physical-device profiling, original high-resolution weathered stone/brass material maps, realistic local illumination and contact/shadows, authentic skinned character anatomy and planted movement, and coherent booth/signage composition. Rotate to the next under-audited 3D experience while this release remains held.
