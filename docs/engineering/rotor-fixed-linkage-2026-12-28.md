# Rotor workshop — fixed-length pitch linkage, 2026-12-28 CST

**Reserve only.** Owner: Blueback Simulation Standards & Graphics / helicopter specialist. Exact parent draft #359 `040e4aabf91dbf4429254e4c8b727bd7840c7896`, one commit ahead and zero behind current school `194eb8022aa24a0db9316f13481be3345e9e14d1`. Main inspected `26e9d8355c2e000f3901b760a326d3f97c985150`. Existing #288 fictional flight mechanics remain separate. Independent specialist source review confirmed variable link length. No menu/build wiring change, no host-game or production configuration edits. Original Blueback bench meshes retained; no assets downloaded, purchased, or copied. Existing local Three.js renderer only. No external feeds, student data, gameplay, auth, wallet, payments, RNG or backend changes.

## Requirements, assumptions and solution

- **R1 Fixed-length rigid link:** in the existing schematic bench, a constant length must connect each tilted plate joint to its rotating pitch horn. Previous implementation derived pitch independently from swashplate positions, then stretched each cylinder to fit. New model calculates horn angle from geometric closure, uses a pre-sized cylinder, and only updates its translation/orientation. Horn geometry now shares the solver's arm constant. This is a substantive mechanism correction, not a force or flight simulation.
- **R2 Calibration / control feel:** retain neutral 6° and collective-only 0–12° response in the toy model. Cyclic side and fore/aft tilt remain bounded to the unit disk. Opposite blade trends remain but nonlinear coupling can slightly change mean pitch. Preserve current camera views, reachable manual stepping, user-started motion, blur/hidden and reduced-motion controls, reset, optional local speech and no-WebGL numerical fallback. Invalid pose clears numerical readouts and pauses; adjusting/resetting restores status. No UI Q&A.
- **R3 Traceable invented dimensions:** local +Y up. Hub=2.4, ring radius=.65, horn arm=.30, nominal neutral gap=1.2, fixed link length=sqrt(1.2²+.30²)=1.236931687685298; all abstract model units. Reduced toy plate tilt slope .05×normalized cyclic, not calibrated aircraft dimensions. Collective translation derives from the target collective-only angle: rise=a sin(βc), center Y=hub+rise−hypot(gap,rise). The model's cyclic/collective interaction is deliberate geometry; no real control rig, operational limits, flight procedures, aerodynamic forces, bending, flapping, lead/lag, fatigue, collisions or real airworthiness.
- **R4 Constraint derivation:** express plate in tangential/radial axes p_t,p_r and height; d_y=hub−plateY, d_r=ring−p_r. Closed link requires (a cosβ−p_t)²+(d_y+a sinβ)²+d_r²=L². Rearrange to d_y sinβ−p_t cosβ=(L²−a²−p_t²−d_y²−d_r²)/(2a). Use the continuous near-neutral principal branch of asin after normalization by hypot(d_y,p_t), with roundoff-only clamping and explicit rejection of unreachable/nonfinite state. Independent Cartesian bisection on a bounded branch is the numerical oracle; no external solver/library or mechanical certification.
- **R5 Logical clock:** keep existing 120 Hz step, maximum 12 catch-up ticks, wrap and rebase; IEEE-754 tolerance 1e−10 model units/radians. These are logical rates, not measured frame rate.
- **R6 Regression and isolation:** only workshop core, renderer, HTML explanation, numerical/browser tests and dated evidence matrix changed. No deploy trigger change, no new dependency, no parent menu change. Full build, actual device and release gates remain open.

## Evidence — exact source tests, not a native build

Native executor handshake failed; no Node/npm/Chromium/GPU, screenshots or physical devices available. Executed exact parent and candidate pure test function bodies in available V8, with ESM wrappers removed. Parent 12/12, candidate **16/16**. Repeated the same 5×5×5 normalized control grid ×180 azimuth steps ×4 blades on both versions (22,500 assemblies, 90,000 blade cases each). Independent separate agent sampled parent and candidate and confirmed the defect and solution. No hardware timing or resolution data available.

| Metric (invented model units unless stated) | Parent | Candidate |
|---|---:|---:|
| Link length extrema | 0.9811898315–1.3068548245 | 1.2369316876852976–1.2369316876852985 |
| Span (max–min) | 0.3256649930 (~33.19% of min) | 8.88e−16 |
| Max candidate abs closure residual | not checked by old tests; old rods stretched | 4.44e−16 |
| Independent 3,888-blade Cartesian root comparison | no closure solver | 2.08e−15 rad max difference |
| Max plane residual | prior 972 assemblies 1.25e−16 | 1.18e−16 |
| Max ring radius residual | prior 972 assemblies 2.22e−16 | 2.22e−16 |
| Max mean departure from collective-only target | prescribed zero by independent harmonic | 0.11283° |
| Max opposing pair sum departure | prescribed zero | 0.41485° |
| Observed pitch range in sampled toy envelope | previous prescribed model −6° to 18° | −6.14794° to 18.91302° |

The previous "worstLink" field measured horn radius only, not link length; the new evidence separates horn radius and true closure. Full-circle continuity, all collective-only angles, corruption rejection, fixed-step partition/rebase and dropped-time cases pass. Reintroducing independent harmonic pitch in the new core triggers closure and oracle test failures. Module-body parsing, HTML ID wiring, fixed cylinder source, horn-arm sharing and fault recovery source checks pass; these are not proof of a WebGL draw or GPU resource release. Updated browser harness expected numbers at a test pose (12.0°,18.9°,12.0°,5.5°). No actual render or listening comparison.

Reproduction (local only, never deploy):
```sh
node --test school-simulators/rotor-mechanics/rotor-mechanics.test.mjs
node school-simulators/build.mjs
node school-simulators/rotor-mechanics/rotor-mechanics-browser.mjs
```
Run the same local browser harness on the parent and candidate with matched viewport, software or actual hardware explicitly recorded; capture oblique/side/top photos at zero, half and full collective and multiple azimuths; check the joints visually never separate, cylinder length uniform, keyboard/touch and WebGL fallback, reduced motion, context loss/restore, narration, memory, load, p50/p95/p99 frame time and input-to-present. Actual hardware must be identified; browser emulation isn't a device. Test any simultaneous school builder entries and ordinary game regression separately. Instructor/external model review outstanding.

## Primary references and industry comparison

FAA Helicopter Flying Handbook FAA-H-8083-21B (2019), official handbook page and indexed Chapter 4 swashplate description: https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/helicopter_flying_handbook ; https://www.faa.gov/sites/faa.gov/files/regulations_policies/handbooks_manuals/aviation/helicopter_flying_handbook/helicopter_flying_handbook.pdf . Rechecked public source for conceptual connection of swashplate and pitch horns and equal collective control, not source dimensions, artwork, procedures, implementation or license adoption. NASA-STD-7009B Change 1 active per official listing (document date 2024-03-05): https://standards.nasa.gov/standard/NASA/NASA-STD-7009 ; public guidance only for traceability, uncertainty and evidence, no claim of NASA or other standards compliance. Existing Three.js r170 MIT reference already reviewed in prior pass; no new dependency or source asset. Independent peer review here is software verification only.

Released comparator: Laminar Research X-Plane 12 (PC), official description https://www.x-plane.com/desktop/how-x-plane-works/ and documented flight-model report https://developer.x-plane.com/article/x-plane-12-flight-model-report/ . X-Plane documents blade-element force calculations, unlike this kinematic bench. **Below documented physical breadth only**, not matched hardware, settings, resolution, gameplay or measured performance. No purchase or installation; no benchmark superiority/comparability claim. No reproduction of proprietary assets or UI. 

Rubric (source-only provisional): 0 absent; 1 simple source prototype; 2 specific interactive source + relevant numeric verification; 3 actual browser/device verified with documented requirements; 4 independently verified comparable measured benchmark; U unverified; N/A not applicable. Not an appearance score.

| Category | Parent → candidate | Cross-title |
|---|---|---|
| Geometry, materials, scale | 2 → 2; constant rod and shared arm source, actual appearance U | U |
| Lighting, GI, shadows, atmosphere | 1 → 1; existing basic PBR-style lighting, no GI/HDRI evidence | U |
| Movement, articulation, animation, character anatomy | 2 → 2 (fixed-link closure now tested, no character in bench) | Below documented physics breadth |
| Camera/staging/VFX | 1 → 1; existing three views | U |
| Gameplay depth, feel, input latency | 2 → 2; testable state controls, latency U | U |
| UI/onboarding/desktop/mobile/accessibility | 1 → 1; updated explanation, authored range controls/reduced-motion, actual use U | U |
| Frame pace/load/memory/scalability | U → U | U |
| Audio | U → U; local narration source, no listening | U |
| Save/context recovery | U → U; transient room, context path untested | U |
| Network/multiplayer | N/A | N/A |
| Polish/reliability/regression | U → U; numeric tests only, full gates blocked | U |
| Map accuracy | N/A fictional bench | N/A |

No verified outperforming/comparable cross-title metrics; no combined photorealism score. 

## Current production checks (read-only)
Main Cloudflare [52424200755](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52424200755) and Azure [52424200824](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52424200824) failed at current main; school QA [52068503543](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52068503543) failed, school deploy [52068503539](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52068503539) historical success. Monitor [52432217274](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52432217274) logs show 22/34 checks passing; 403s include homepage, casino, Truth Ave, Arena and several APIs/hubs; five browser routes timed out (0/5). Successful monitor job signifies reporting, not health. Direct site and school retrieval inaccessible through available web tool; cannot infer universal outage. Main source index blob unchanged, 135 prior source/alias inventory rows and 121 navigation entries; not a verified live game count. Coordinate with stability worker; no production writes.

Checked 24 main /25 school /25 parent workflow definitions (26 distinct bodies). Cloudflare main-only, Azure main/azure-**, school exact release branch, other deployment-related schedules/manual or designated branches; no matching deploy event for reserved head or workshop-only draft PR path. Neither dispatch nor rerun. No release authorization asserted. Next eligible specialist: CDL, 2026-12-27 23:00 CST last worked. Four restricted roster entries remain blocked for age-appropriate isolation/instructor scope; preserve the other 26 rows. 
