# Blueback Estates — mansion interior, architecture, local light and touch repair

## Live/source baseline

December 23, 2026 CST. Live build and main `4ce1eca06e720dbdba4691f4ee3b641b4ee247f7`. Existing production assets matched the local parent's SHA-256 exactly:
- estate-house.js: `598e8f2551d660c1fd94787e741b15798181f14bcdca2e987d951221857aa085`
- estates.js: `815a23b2b5579a15b9f19105d0246cdae124295aced90234571a4ca80fb5ba8d`

73 known public door/alias/table URLs returned HTTP 200 after redirects (see routes-before.txt); this is reachability, not 73 gameplay tests. A live browser guest launched the free local play-credit Missouri estate and viewed the actual grounds. Exterior foliage, stripe-painted lawn, box hedges, window lighting and fountain still read as primitive and do not match the cinematic opening art. The full four-floor interior was studied in a paired local copy with the exact production asset bytes. No concept-art still is counted as gameplay rendering. No real transactions or assets purchased.

## Scope and technique

- Separate desktop-only indoor render scene: exclude sky, massive terrain, sunlight, snow and exterior shadow map from opaque below-grade interiors. House-only warm ambient/hemisphere light and physically attenuated point lights; no true ray-tracing, HDR environment, dynamic indoor shadow maps or global illumination. The floor contact texture approximates static indirect occlusion rather than pretending to simulate GI.
- Original deterministic 512x512 stone/oak base-color and normal maps, aligned world-scale UVs on the slabs, static 512x256 floor contact occlusion from walls and representative furniture locations. Cached maps shared among houses, generated on first entry, not a new network dependency. Correct plaster slab undersides, doorway/window casings, wainscoting, rail posts and structural stair undersides.
- Original bevelled upholstery, woven rug texture, stone table/counter, ceramic vase, individual book spines and actual five shelf carcasses of wine bottles (360 bodies and foil caps). Desktop wine racks moved to the same room's north wall rather than overlapping one another; counts and room bounds unchanged. Wine bottles are opaque colored dielectric/metal approximations, not physically transmitted glass.
- Existing room layout, houseStep collision, staircase route, eight TV coordinates/content and estate progression retained. Visible touch prompt now dispatches to houseUse instead of the stale outdoor use handler when inside. The compact/coarse and explicit-low visuals retain the legacy materials/meshes and render path; they gain only the touch interaction repair. Outdoor graphics, horse/rider models, map/GPS, economics, betting, RNG, authentication, wallet, audio, Ezmerelda and backend untouched.
- Original procedural art authored in estate-house.js; no copied proprietary model, textures or environment, no third-party assets, paid service or new dependency. Public technical references: [Three.js MeshStandardMaterial](https://threejs.org/docs/#api/en/materials/MeshStandardMaterial), [Three.js InstancedMesh](https://threejs.org/docs/#api/en/objects/InstancedMesh), [MDN WebGL best practices](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices). Production targets: a coherent photometric lighting pipeline, realistic roughness/specular response and same-hardware comparable render quality; these original low-poly props do not reach the target yet.

## Method

Actual full application in local Playwright Chromium; exact parent JS served as control, candidate built JS as treatment. External calls, websocket connections and API requests blocked; local guest only. Same virtual camera in matched room poses across four floors. Camera position set via test-only instrumentation; actual app's house frame and render path used. Two warmups then five alternating-order blocking render + gl.finish + single-pixel readbacks per pose. Software ANGLE SwiftShader on AMD EPYC 9V74 80-Core host, buffer 960x540 DPR1 for desktop. These are noisy render/readback latency proxies, NOT rAF frame pacing or physical-device GPU/VRAM benchmarks. No stable 60 FPS, cold-start or memory improvement claim. The compact parity and input checks use actual DOM prompts, touch cancellation and keyboard movement. Actual streaming, listening, physical mobile GPU, screen-reader and multiplayer are not established by the fixtures.

## Desktop results — final candidate

Seven matched rooms, actual gameplay renderer, 35 blocking samples per version. The initial more complex desktop variant was rejected for substantial foyer slowdown (v4 median 936.8 → 1584.6 ms). The final iteration only omits cellar rack batches when their conservatively projected bounds cannot intersect the sole opening in the opaque ground floor. Three pure geometry tests (including many ray witnesses) and exact raw RGBA forced-visible vs culled checks in foyer, kitchen and library passed. For the foyer this reduces candidate draws 203 → 188 without changing a pixel; lower cabinet/bottle geometry resolution also reduces triangles.

| Scene | Draw calls before → candidate | Rendered triangles before → candidate | Median blocking render/readback (ms) |
|---|---:|---:|---:|
| Foyer | 495 → 188 | 20,906 → 11,804 | 1,412.2 → 1,262.4 |
| Great room | 92 → 62 | 11,499 → 6,890 | 959.9 → 938.4 |
| Kitchen | 144 → 45 | 8,282 → 6,046 | 979.7 → 465.3 |
| Theater | 86 → 45 | 11,431 → 4,944 | 404.9 → 308.4 |
| Wine cellar | 280 → 35 | 9,912 → 40,288 | 499.5 → 507.3 |
| Master | 57 → 49 | 3,266 → 8,474 | 522.0 → 316.4 |
| Library | 233 → 64 | 10,060 → 7,262 | 839.6 → 571.0 |

Pooled median 673.5 → 508.6 ms (-24.5%), nearest-rank p90 1822.0 → 1315.2 ms. Wine cellar has a small adverse proxy (1.6%) and more submitted triangles because the actual racks are now exposed and shaped; master also submits more triangles. The renderer's tree contains 890 → 505 mesh objects, 890 → 497 distinct geometries, 630 → 69 distinct materials, and total model triangles 20,740 → 60,986. These are structure counts, not memory measurements. All seven views reduce draw submissions. These data are short, noisy software samples; no general GPU improvement or 60 FPS claim.

Desktop actual W input moved 1.2 m over the same scripted half-second, houseStep climbed from ground to second, the E prompt turned TV on/off and produced identical iframe transform and URL (network blocked), exit selected exterior scene with player visible and interior hidden, reentry reused the existing house root, and eight TV placements matched exactly. No page or shader errors; no missing local JS/CSS/model/image routes. Original low-tier and emulated mobile checks are recorded separately below.

[Before foyer](before-desktop-foyer.jpg) · [After foyer](after-desktop-foyer.jpg) · [Before cellar](before-desktop-cellar.jpg) · [After cellar](after-desktop-cellar.jpg) · [Before great room](before-desktop-great-room.jpg) · [After great room](after-desktop-great-room.jpg) · [Before library](before-desktop-library.jpg) · [After library](after-desktop-library.jpg). All seven room screenshot pairs are in this folder; no photo plates composited.

## Rubric and next gaps

0 broken, 1 primitive, 2 coherent stylized/preproduction, 3 convincing production-quality, 4 demonstrably photoreal/industry-leading under like-for-like evidence, U unmeasured. M/G/L/A/C/I/UI/P/R: materials, geometry, lighting, anatomy/animation, camera/staging, input, UI, performance, polish/regression. Four-floor indoor scope parent 1/1/1/U/1/1/2/U/1 → desktop candidate **2/2/2/U/2/2/2/U/2** (qualitative, not an independent industry rating). Exterior grounds 1/1/1/U/1/U/2/U/U, separate earlier rider/player scores not replaced. Compact remains original visual quality; tap prompt repair is cross-tier.

Remaining P1: convincing authored interior architecture, furniture and decor, high-quality UV/PBR textures and believable glass/reflection, exterior-view glazing instead of opaque windows, directional/day/night room illumination plus real baked indirect/shadows, environmental audio/physical listening, detailed landscape and credible weather/terrain. Avoid merely increasing exposure. Physical GPU frame time, load/VRAM and touch device validation still needed; no certified 60fps or AAA target. Rotate fairly across remaining 3D/card/arena worlds rather than repeat a single house indefinitely.

### Industry reference (not a direct benchmark)

Epic's public [Lumen technical details](https://dev.epicgames.com/documentation/en-us/unreal-engine/lumen-technical-details-in-unreal-engine) distinguish a target of 60 FPS for large worlds on current-generation consoles from high-quality indoor lighting at 30 FPS, with resolution/upscaling and hardware constraints. Its [performance guidance](https://dev.epicgames.com/documentation/en-us/unreal-engine/lumen-performance-guide-for-unreal-engine) describes explicit reflection/indirect-light scalability. Blueback's WebGL pipeline is not Lumen: use the techniques as quality/cost reference points, not a claim of parity; actual physical-device 16.67 ms frame budget requires measured GPU/CPU slices and percentile pacing. A realistic future room-specific baked light/irradiance plus reflection probe workflow should be tested against its original baseline, rather than simulating bounce with higher ambient brightness.

### Compact/equivalent state regression

Portrait 390x844 at DPR1, landscape 568x320 at DPR1, low desktop 960x540. Reduced-motion media preference requested in these profiles; new interior details are static and disabled in these profiles. Portrait three matched framebuffer poses (foyer, cellar, library) have zero different RGBA channels and identical geometry/draw counts. In landscape the cellar matches exactly across contexts; foyer/library independent context captures differ (32,517 channels max 8, and 30,537 channels max 172), so they are not claimed pixel-identical independently. Holding one actual outdoor scene, camera, seeded random generation and renderer fixed, swapping only the baseline/candidate legacy house model yields zero differing RGBA channels in each of those two poses, and identical draw counts. This separates the tested house path from uncontrolled asynchronous exterior state. The low-desktop raw comparison and corresponding controlled model swap are recorded in results-low.json.

Both mobile layouts: Playwright's visible prompt taps entered the house; parent tap on TV did not activate it, and parent tap to leave remained inside. Candidate turns TV on (valid same original embed and projection), off, exits to the outdoor renderer with player visible, and reenters using the same root. Landscape actual emulated CDP drag and touch cancel worked in both variants, moving 1.2 m over the scripted half-second; portrait CDP drag emitted no canvas touch event in either variant, so the **actual DOM handler** was exercised using explicit TouchEvents and identical movement/reset passed. Native portrait drag on a physical device remains unverified; no false claim that the synthetic fallback is physical input. Real audio/video playback was intentionally blocked. Compact one-shot screenshot time readings are not comparative performance measures.

Low desktop: independent cellar exact; foyer differs 117,005 channels max 17, library 90,575 max 171. Both fixed-scene swaps are exactly pixel-identical with matching draw counts. Keyboard, TV mapping, exit and root reuse passed in low. No page/shader errors or missing local assets in the four completed profiles.

### Parent synchronization

Resynchronized to `2b532ffc00c71c86c283415993815086f0daec04`, River Run round 2. Live build stamp matched that parent and both original Estates files still matched the initial SHA-256. None of the 54 recursively traversed local Estates JS import paths intersects the concurrent change. Rebuilt bundle's tested candidate hashes: estate-house.js `9e30dcd30c5f8ca37d94223cddba687ba0b1bcccf1a41a44a11eda7043c04e78`, estates.js `501f014d716b6c37fe7059e844c707fe1db225f7a364a6deae064d09ef305079`; the post-rebase low/landscape tests used these exact bytes.

### Integrated release gates (exact synchronized parent)

Casino build passed. `npm run verify:saas`: 226 root tests, 51 casino-core, 149 release/scene, 5 SaaS = **431 Node tests**, all passed; 22 mock-only Peer Pay adapter checks and casino demo also passed, no actual transfers. `node --test deploy/test-estates-house-culling.mjs`: 3/3 passed. Browser desktop 7 matched scenes and 3 culling pixel witnesses, compact portrait/landscape/low 9 poses, keyboard and visible prompt taps, known native portrait drag limitation as above. Do not publish as a 60 FPS or AAA certification. Live post-release build/asset and reachability checks required.
