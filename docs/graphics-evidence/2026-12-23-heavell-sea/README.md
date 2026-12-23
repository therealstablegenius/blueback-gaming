# HEAVELL: Sea of Glass — December 23, 2026 CST

## Exact baseline and live inventory

Live build and main were both `b1aa5b2e3ca726d5a6a9003579f65a5fba2f14fd`. The live and exact-parent built `/casino-floor/heavell-kit.js` SHA-256 both equal `58b31708be44d7e9c7dd14e7ac7d7126479ec15ba666c37d71c6843d02c4b2d1`. The candidate asset SHA-256 is `9ebceee5b669f50a423690cd536c890e72e9e69146c7dc42aa0cdef7c193d1a3`. The live public menu and Sea of Glass trial launched and rendered; 47 door entries yielded 46 unique paths, all HTTP 200 after redirects (route reachability, not gameplay certification). See `live-route-status.txt`. Another 27 distinct known aliases/table-room URLs from the previous source-backed inventory also returned 200, totaling 73 checks (see `additional-live-route-status.txt`). No wagers, payments or real accounts were used.

New series discovered: Game One: The Veil (three playable chapters, chapters 4–9 marked not made); Obsidian Nave trial, Sea of Glass first-look trial for Game Three, Weigh-In preview for chapter 36. No representation that all 36 chapters or four full games ship.

## Critique and change

The directional screenshot of the parent has flat stone slabs, simple triangular supports, a bright orange cloud plane and isolated geometric cones beneath a conspicuous gold grid. The downward screenshot lacks convincing depth. Hands and sword remain low-detail procedural primitives; the architecture, creature anatomy, shadow/contact and lighting are far from contemporary production assets.

The original candidate builds a separate low/high-density terrain mesh beneath the existing walkable floor. The mathematically warped terrain heights, rough strata and emissive fracture colors provide real foreground/background parallax and visually legible molten paths. The far terrain smoothly fades toward the existing sky. The thin surface approximates dielectric Fresnel reflectance at different angles (normal-incidence reflectance about 4% prior to artistic scaling), with restrained, derivative-antialiased joints for optic flow. The stone material uses the existing checked-in `kc3d/limestone_{basecolor,normal,orm}.webp` texture workflow via `worldPBR` and nonmetallic roughness; gold rims retain metallic response. New tapered supports fit the existing five collision ledges. Geometry and shader logic are original procedural Blueback assets; no new licensed assets, remote downloads or purchases. The existing limestone assets are reused from source, not represented as newly scanned.

Benchmarks: [Khronos glTF 2.0 dielectric BRDF](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html), [Khronos PBR transmission](https://www.khronos.org/gltf/pbr/). A credible dielectric responds to view angle and ideally includes transmission/refraction with scene/environment lighting. Our hue/alpha approximation is an affordable artistic model, not physically complete glass; no ray tracing, screen-space scene reflection, refraction, HDR probe, GI or physically simulated lava light is implemented. No claim to surpass AAA.

Desktop paired screenshots (software rasterization, DPR 1, reduced motion 1180×700):
- [Before forward](desktop-parent-forward.jpg) / [after forward](desktop-candidate-forward.jpg).
- [Before downward](desktop-parent-down.jpg) / [after downward](desktop-candidate-down.jpg).
Visual improvements are qualitative, not objective photorealism ratings. Rubric per dimension 0 absent/broken, 1 prototype, 2 coherent stylized, 3 convincing production, 4 demonstrated industry-leading, U unverified. M/G/L/A/C/I/UI/P/R parent 1/1/1/1/2/2/2/U/U; candidate 2/2/2/1/2/2/2/U/2 after control and regression checks. Characters, motion and combat are not changed. Other chapters/experiences unscored on this pass.

## Test evidence

`npm run build:casino`, `npm run verify:saas`: 226 root, 51 nested, 143 release and 5 SaaS tests pass (425 total); 22 mock-only Peer Pay checks and five-settlement/tamper-refusal demo pass. The unchanged HEAVELL mechanics tests include the Burning Wheels phases and climbing ledges. Rules, text, voice, collisions, input bindings, wallet, auth, payouts, RNG and backend untouched. No real transfers or account interactions. Existing exact-parent `test-heavell-visual.mjs` passed three views (sea, sea-down, sea-tell); final paired rendering fixture uses the same scene and hardware, reduced motion, real browser controls. No physical device/GPU, production load/profiling, audio listening or measured 60 FPS in this session.

The initial simultaneous-context comparison produced paired desktop captures but stalled during timing. It was interrupted, with no timing data accepted. Sequential single-context fixture is used for the follow-up.

### Matched renderer probe (single active page per run)

AMD EPYC 9V74 host; Chromium ANGLE Vulkan SwiftShader software GPU, device pixel ratio = 1, reduced motion, fixed downward camera/scene state. Desktop includes the existing bloom path; touch profiles use existing low geometry/no bloom path. 2 warmups + 8 measured full `Heavell.frame(0)` calls with one-pixel GL readback and `finish()` each. Raw scene call/triangle counts obtained separately from direct scene rendering, not bloom pass totals. Sequential order alternated by profile; small samples and host variability limit inference. Last sample of each sorted 8 is nearest-rank p95 (also max).

| Profile (buffer px) | Median ms, parent → candidate | p95 ms | Raw calls | Raw triangles |
|---|---:|---:|---:|---:|
| Desktop 1180×700 | 434.40 → 300.10 | 543.50 → 506.20 | 106 → 90 | 30,968 → 43,606 |
| Portrait 390×844 | 105.65 → 52.05 | 273.10 → 71.30 | 86 → 74 | 28,624 → 33,070 |
| Landscape 844×390 | 83.80 → 53.90 | 144.40 → 98.30 | 106 → 90 | 28,912 → 33,358 |

All six rendered profiles returned no browser/shader/network/GL errors; matched spawn, anchors, collision boxes and draw-buffer sizes. The new terrain deliberately trades triangles for substantially fewer draw calls and a simpler fragment path than the old cloud overlay. These are blocking **software latency probes**, not game FPS, GPU timestamps, physical-mobile performance or input-to-photon latency. Raw samples/metadata: [measurements.json](measurements.json). Touch captures: [portrait before](portrait-parent-forward.jpg), [portrait after](portrait-candidate-forward.jpg), [landscape before](landscape-parent-forward.jpg), [landscape after](landscape-candidate-forward.jpg). The existing title overlays the boss name briefly at 844×390 on both builds; HUD composition needs its own repair. No new overlap introduced in these captures.

An interaction attempt using the desktop pointer to click Pause was rejected by the browser because the game canvas intercepted it in the exact parent, even though W movement advanced the trial by 1.106 units. Use the game's documented Escape/L keyboard controls for desktop pointer-lock mode; touch should be tested separately. Do not treat this failed attempt as a successful gate.

Corrected interaction run (no continuous auto frame loop, controlled six × 0.04 s frames): all six parent/candidate profiles passed real Playwright keyboard W or CDP touchscreen joystick, identical movement distance 1.1055665667 world units; desktop used Escape and L while pointer-locked, touch tapped Pause/Go on and Ledger/Close it. All passed no horizontal document overflow and on-screen pause bounds, all using reduced-motion browser preference. No browser/network/shader errors. See [interactions.json](interactions.json). These are browser mechanics/control checks rather than physical input latency or comprehensive accessibility certification.

Reversed-order repeat (8 samples per variant again) completed without errors. Downward medians/p95 (parent → candidate): desktop 513.45→388.95 / 802.90→518.40 ms; portrait 213.80→84.15 / 456.20→99.30 ms; landscape 117.55→103.15 / 168.30→157.50 ms. Pooled 16-sample medians: desktop 454.50→353.60 ms (22% lower), portrait 180.40→55.15 ms (69% lower), landscape 94.00→65.45 ms (30% lower). Both runs favor the patch, despite large host variation; no FPS inference. [Repeat raw samples](repeat-measurements.json).

Final normal-motion regression: existing `test-heavell-visual.mjs` at 1180×700 passed menu, home, street, Nave, Sea, Sea-down and Sea-tell (six stage assertions plus menu render), no page/network/shader errors. Exact fixture command: `ONLY=menu,home,street,nave,sea,sea-down,sea-tell CHROME_PATH=/tmp/chromium node deploy/test-heavell-visual.mjs <output>`. Candidate passes scoped local gate; main update requires exact expected-parent lease, and deployment is not claimed by this record.
