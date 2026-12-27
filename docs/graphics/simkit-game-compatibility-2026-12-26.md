# Graphics / SimKit game-side coverage — 2026-12-26 (reserve)
Main c54cb4338a5fbcc3d0813129f242d8aa22d1b2a6. School roster 5653f869097be2e72c50605dae300e43dc44a756 ([roster](https://github.com/therealstablegenius/blueback-gaming/blob/5653f869097be2e72c50605dae300e43dc44a756/institute/SIMKIT-WORKFORCE.json)). Read-only specialist and graphics audit performed independently. All 27 roster records had lastWorkerPass:null, so aircraft sorts first; checkpoint only in this isolated game branch to avoid writing the school branch.

## Selected visual improvement
Original procedural ground-equipment overlay to accompany the existing original Blueback solo('plane') classroom shape (motor-pool.js plane geometry); no replacement aircraft, no manufacturer scans or textures. Six stationary chocks fit the three fictional wheels, each using a tangent-derived profile and a 2 mm visual gap, with non-emissive rough rubber, colored caps and metal grips. Hidden by default; opt-in lifecycle API; no physics, audio, telemetry, actual clearance procedures or host scene changes. Shared material/geometry ownership and disposal. No image assets purchased. Actual Three 0.170.0 geometry constructed on Node 24.24.0 x86_64: 18 meshes, 216 triangles, 9 geometry allocations, 3 materials; 3/3 targeted tests including 303 visual clearance samples. Not a GPU performance metric. Prototype remains unintegrated; do not claim visual before/after improvement in the deployed world.
Run: `node --test deploy/test-simkit-aircraft-ground-kit.mjs` after standard dependencies installed. Verify opt-in school lab only with same host Three instance, view angles, event cleanup, visibility, normal-mode regression, reduced motion, mobile, WebGL restore, scene floor alignment and instructor review. No real operation.

## Selected live benchmark and scorecard
18:46 CST: KC3D HTTP 200 8,411-byte shell (single 4.88s sample incl redirect); Train shell 200 5,400 bytes (4.90s); API both HTTP200 NOT_CONFIGURED/zero. These are network-observation timings, not page loads/frame times. Actual cloud desktop browser viewport screenshot 1363×936; unknown GPU/device, not a physical phone. /kc-3d > observed aircraft/streetcars toggles > unavailable labels; turn off and Wheeler Field > fictional SIM airport traffic > SIM airport approach. Visible incomplete tile fill at runway edges, flat runway strips, generic buildings and visually truncated status label; accessible tree retains names. No aircraft visible in sampled wide view. No screenshot copy persisted by this audit, no matched comparison, no real playback, mobile, FPS or memory measurement. Train route boot shell only, no actual interaction.
Reference releases: [Microsoft Flight Simulator 2024](https://www.flightsimulator.com/microsoft-flight-simulator-2024/) documents aircraft systems, ground handling and preflight. [X-Plane 12 manual](https://www.x-plane.com/manuals/desktop/12/) documents component-wise aerodynamic modeling, beyond bounded classroom model scope. [Train Sim World timetable](https://support.dovetailgames.com/hc/en-us/articles/29235950071314-How-do-I-play-Timetable-Mode) and [controls](https://support.dovetailgames.com/hc/en-us/articles/36105734473234-Train-Sim-World-Controls-Guide) document operator-specific locomotives, authentic schedules, controls. [Three standard material](https://threejs.org/docs/pages/MeshStandardMaterial.html) is the PBR workflow reference but material type alone does not validate fidelity. Feature-scope comparison only; do not label performance parity.
Rubric: 0 absent/broken; 1 placeholder/major deficits; 2 coherent functional stylized; 3 high-fidelity validated; 4 leading comparable evidence; U unobserved. No aggregate scores across U. Benchmark relation B=below documented feature scope, U=unverified comparative metric, C=comparable matched evidence, O=outperforming matched evidence. No C/O measured.
| Metric | KC airport | KC observed rail | Show-Me Bullet | Comparison |
|---|---:|---:|---:|---|
| Materials and lighting/reflection/shadow | 1 | U | U | B airport feature scope; otherwise U |
| Geometry, scale and real map fidelity | 1 | U | U | B surveyed detail / operational rail; train route fiction explicitly labeled |
| Movement, animation, character/anatomy | U | U | U | U |
| Camera/staging / effects | 2 | U | U | U |
| Controls / feel, onboarding/navigation | 2 | 2 (toggle) | U | B scope, latency U |
| UI/accessibility | 2 | 2 | U | U; clipped status visually |
| Load, frame time, memory, device scaling | U | U | U | U |
| Audio, saves/recovery, multiplayer/network | U | U | U | U |
| Polish/regression | 1 | 1 | U | U |
Actual graphics gap: terrain tile continuity, runway detail, aircraft and streetcar model fidelity, labels; actual feed activation tracked in reserve #271. Main shared parser error #260 at aerospace-core.js:571 was independently reproduced. Full build, graphics gate, mobile, actual WebGL for new module, before/after and physical-device tests not available; no release.

## 27-workstream game compatibility matrix
U=unverified; candidate integration is not an existing implementation. The school-only learning content does not authorize shared game deployment.
| Specialist | Game targets | This pass status | Evidence | Next action |
|---|---|---|---|---|
| cdl | I-70, Kansas City 3D, Start Yo Diesel | Queued, not verified by this pass | U | Original roster next deliverable: Verify source-backed hazard map, route handoff, mobile controls |
| yard | I-70, Start Yo Diesel | Queued, not verified by this pass | U | Original roster next deliverable: Validate reversing, collision, and accessible controls |
| aircraft | Sky Run, airport worlds | Ground equipment prototype, tested offline; host not wired | 3 tests; 303 tire profile samples; desktop live host smoke, no prototype render | Integrate only into opt-in class scene and validate actual WebGL/mobile/disposal |
| atc | Airport worlds, Sky Run | Queued, not verified by this pass | U | Original roster next deliverable: Expand fictional traffic scenarios and replay |
| dump | Start Yo Diesel, Kansas City 3D | Queued, not verified by this pass | U | Original roster next deliverable: Verify virtual interlock and new equipment models |
| law | Courtroom, Kansas City 3D | Queued, not verified by this pass | U | Original roster next deliverable: Expand fictional case record and source-reviewed rubrics |
| swim | The Long Swim | Queued, not verified by this pass | U | Original roster next deliverable: Verify lap counting, visual technique and accessible controls |
| broker | Universe finance rooms | Queued, not verified by this pass | U | Original roster next deliverable: Expand deterministic replay and accounting reconciliation |
| barber | Truth Ave, Howard Mall | Queued, not verified by this pass | U | Original roster next deliverable: Improve mannequin rig and service progression |
| blockchain | Universe finance rooms | Queued, not verified by this pass | U | Original roster next deliverable: Validate toy fork and settlement reconciliation |
| aircraft-engine | Airport worlds, Sky Run | Queued, not verified by this pass | U | Original roster next deliverable: Build original engine inspection visualization |
| helicopter | Airport worlds, Blueback Estates | Queued, not verified by this pass | U | Original roster next deliverable: Build classroom rotorcraft visualization with instructor-reviewed dynamics |
| airplane-preflight | Airport worlds, Sky Run | Queued, not verified by this pass | U | Original roster next deliverable: Connect scenarios to existing classroom aircraft |
| tugboat | Gulf Fleet, River Run | Queued, not verified by this pass | U | Original roster next deliverable: Develop fictional harbor and bridge decision replay |
| maritime-duo | Gulf Fleet, River Run | Queued, not verified by this pass | U | Original roster next deliverable: Develop two-vessel harbor visualization |
| forklift | Start Yo Diesel, Kansas City 3D, Prospect | Queued, not verified by this pass | U | Original roster next deliverable: Develop guarded fictional warehouse model |
| wind-turbine | I-70, Kansas City 3D | Queued, not verified by this pass | U | Original roster next deliverable: Develop virtual turbine component view |
| blacksmith | Kansas City 3D, Howard Mall | Queued, not verified by this pass | U | Original roster next deliverable: Develop nonweapon decorative project visualization |
| construction | Kansas City 3D, Truth Ave | Queued, not verified by this pass | U | Original roster next deliverable: Develop fictional site hazard observation scene |
| bodywork | Adult vocational curriculum only | Queued, not verified by this pass | U | Original roster next deliverable: Expand nonclinical consent and boundary scenarios |
| zoo | Kansas City 3D, Truth Ave | Queued, not verified by this pass | U | Original roster next deliverable: Develop fictional animal-care environment and welfare log |
| consent | Adult curriculum only | Queued, not verified by this pass | U | Original roster next deliverable: Keep nonexplicit adult communication separate from children’s courses |
| corrections | Prison Sim, Courtroom | Queued, not verified by this pass | U | Original roster next deliverable: Develop humane fictional record accountability and de-escalation |
| range | Adult vocational curriculum only | Queued, not verified by this pass | U | Original roster next deliverable: Maintain nonoperational safety and custody exercises |
| vault | Adult vocational curriculum only | Queued, not verified by this pass | U | Original roster next deliverable: Improve fictional reconciliation holds and accountability |
| metacognition | University, suitable games | Queued, not verified by this pass | U | Original roster next deliverable: Add optional evidence and learning reflection |
| metacognition_ops | University, suitable games | Queued, not verified by this pass | U | Original roster next deliverable: Expand uncertainty and evidence calibration |

## Portfolio backlog beyond school
Casino cabinets/tables/dominoes/doors, Truth Ave, Oracle/hallway, Arena, I-70, London, Estates, horror/anthology, civilian vessel/river, Sky Run and other discovered source/live worlds: not benchmarked in this pass; retain existing portfolio scorecards. Next fair rotation aircraft-engine (tie by ID after aircraft), then airplane-preflight, unless other specialist completed. Avoid shared scene files in active #218/#238/#264 and same branch school's simkit-lab. No merging, deploy, new costs, data activation, or real wagering.

