# Rotor mechanics workshop — 2026-12-27 CST
Owner: Simulation Standards & Graphics / helicopter specialist. Reserve only. Parent 194eb8022aa24a0db9316f13481be3345e9e14d1; main inspected 0553700a4f2a95da9a64812e621ef9466cf5919f. Independent helicopter specialist source review identified the four-crossed-bar assembly without a swashplate or blade-pitch joints. Prior isolated helicopter flight draft #288 remains separate, including its bounded flight/ground model and earlier software-WebGL evidence. Do not combine its vehicle files or change the normal flight route. Existing school roster/SIMKIT instructions and earlier 27-row matrix from #356 were reviewed.

## Action and provenance
New opt-in school room, no Q&A or student records. Original procedural geometry composed of a bench, mast, hub, four blade feather pivots, two concentric rings and four colored variable-length guide links to their pitch horns. Existing repository's local Three.js is the only renderer dependency; no OEM geometry, new artwork, third-party game assets or purchase. Metallic roughness materials, hemisphere/key/fill lighting, no HDRI, GI, physically solved shadows or validated material measurements. Blade angles and scene dimensions are **invented educational units**, not measured aircraft properties. The current original vehicle silhouette and operation are untouched. Native ranges, focus, labelled controls, numerical fallback, three camera views, user-started slow rotation, reduced motion/manual stepping and optional local-only speech designed into source. No actual audio listening or browser/device test this run.

## Requirement / model / traceability
- R1 collective changes all four pitch angles equally: β0 = 12 degrees × collective. R2 cyclic first harmonic: β(ψ) = β0 + 6 degrees × (x sin ψ + z cos ψ); collective [0,1], unit cyclic disk, four stations separated by π/2. Azimuth wraps; no actual operating limits.
- R3 plane translation and tilt are schematic, local +Y up; center y=1.2+0.25 collective, normal proportional to (-0.16x, 1, -0.16z), orthonormal tangent basis, radius 0.65. Radial horn at 0.65, tangential lever 0.30, hub 2.4. All length values are arbitrary scene units. Plate and horn positions are analytically aligned with the scene transform. Links are telescoping **guides**, not constant length joints or validated linkage forces. No autorotation, flapping, lead/lag, blade-element aerodynamics or physical flight training.
- R4 120 Hz logical rotation only; 0.8 rad/s illustrative angular rate, 12 ticks per update cap, dropped wall time tracked, explicit double arithmetic tolerance 1e-10. Not device refresh or simulation frame-rate achievement. Motion pauses on blur, hidden tab, or loss of context. Manual phase independent of frame pace.
- R5 isolated school path: 23 primary rooms preserved, existing helicopter flight remains primary; new 6th optional configuration. Copy only the four runtime files to isolated school preview. No route or Worker configuration change, no ordinary-mode integration, no feeds, auth, wallet, RNG, multiplayer, betting or audio changes elsewhere.
- R6 browser gate pending: actual geometry transforms, render, touch/keyboard, no-WebGL, reduced motion, context reset/recovery, narration, screenshots, frame p50/p95/p99, actual devices and full regression; instructor review. Browser script added but unexecuted.

## Evidence and reproducibility
The execution environment failed to connect (Noise relay reset); no filesystem, Node/npm, Chromium, GPU, resolution, screenshots or HTML runtime check available. The authored pure model function and identical numerical suite were executed directly in the available V8 tool runtime, then serialized into the committed module and Node test. **12/12 cases passed** in that runtime; not a Node run. 972 assembly conditions, 3888 blade samples; max plane residual 1.249000902703301e-16, ring radius residual 2.220446049250313e-16, pitch-pair mean residual 2.7755575615628914e-17 rad, horn radius residual 1.6653345369377348e-16, all in model units/IEEE-754 arithmetic, not physical error. No benchmark time measured. Direct DOM-ID check and menu source checks passed; not an actual build. Full evidence JSON adjacent.

Reproduce locally (never deploy): 
```sh
node --test school-simulators/rotor-mechanics/rotor-mechanics.test.mjs
node school-simulators/build.mjs
node school-simulators/rotor-mechanics/rotor-mechanics-browser.mjs
```
Then manually verify WebGL context restoration via WEBGL_lose_context, capture actual desktop/mobile screenshots and GPU/frame timing; measure input-to-present with comparable instrumentation and exact hardware, settings and resolution. Run inherited full school, graphics, integration, and ordinary mode regression gates. No merge or deploy until independently gated and explicitly authorized.

## Standards and benchmark
FAA-H-8083-21B (2019 handbook) Chapters 3–4, especially Chapter 4 swashplate assembly: https://www.faa.gov/sites/faa.gov/files/regulations_policies/handbooks_manuals/aviation/helicopter_flying_handbook/hfh_ch04.pdf and https://www.faa.gov/sites/faa.gov/files/regulations_policies/handbooks_manuals/aviation/helicopter_flying_handbook/helicopter_flying_handbook.pdf. Official indexed primary excerpts reviewed on this date; direct PDF open unavailable. Conceptual source for equal collective and cyclic differential pitch, translating/tilting plate. No FAA dimensions, procedure, photo, code or certification imported. NASA-STD-7009B Change 1, active 2024-03-05, https://standards.nasa.gov/standard/nasa/nasa-std-7009 : credibility guidance only. No redistribution or conformance claim. IEEE-754 tolerance described; no HLA/DIS/OSI/ANARI/MPM/ASAM/other protocol adoption. Their applicability stays per matrix.

Released PC reference: Laminar Research X-Plane 12 flight-model report, developer documentation, helicopter section https://developer.x-plane.com/article/x-plane-12-flight-model-report/. X-Plane documents rotor-disc airflow, governors and blade-related effects. Below documented physical breadth; not installed or played, no matching device/resolution/configuration. No assertion about comparable visual or performance numbers. 
Scores: 0 absent, 1 simple source prototype, 2 explicit interactive source + tested relevant numerical model (visual/runtime still unverified), 3 verified browser/device with documented requirements, 4 independently validated comparable benchmark. U = no adequate evidence. Source-only provisional scores are not appearance scores.

| Metric | Parent / prior source | Candidate source | Cross-title |
|---|---|---|---|
| Material fidelity / geometry | 1 crossed-bar helicopter rotor | 2 articulated blade assemblies, not rendered | U |
| Lighting / reflections / atmosphere | 1 basic renderer | 1 simple lights, no GI | U |
| Rotor animation / mechanics | 1 visual rotor, previous independent draft flight | 2 analytic pitch articulation, no force solver | Below physics breadth |
| Camera / cinematic staging | U | 1 three view presets | U |
| Game-feel / latency | U | 2 tested state logic only | U |
| UI / onboarding / accessibility | U | 1 labelled ranges, manual/reduced path authored | U |
| FPS / p50/p95/p99 / load / memory | U | U | U |
| Audio / narration | U | U (local speech source only) | U |
| Save/recovery | U | U (transient only; authored context event) | U |
| Network/multiplayer | N/A local room | N/A | N/A |
| Polish / regression | U | U (release gates blocked) | U |
| Georeferencing | N/A invented bench | N/A | N/A |

No verified comparable or outperforming metrics. No aggregate visual score because actual rendering evidence is unavailable. Live navigation and build manifest could not be accessed through available live tool; no claim site outage; prior #356 read-only 18 HTTP shell checks are historical only. Main Cloudflare run 52218691497 and Azure 52218691436 failed; school QA 52068503543 failed; prior school deploy 52068503539 not this change. No production requests that change state. Previous #345/#348/#351/#354/#356 and other school drafts may overlap only the menu builder; reconcile entries and counts explicitly before any release. Current reserve branch deliberately does not change deploy triggers. The school deployment workflow is exact-branch guarded; main production workflow audit carried forward with no workflow changes in main comparison.
