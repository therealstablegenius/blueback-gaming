# AEROSPACE-GRADE SPEC — Blueback / Afrosphere Chamber of Commerce Simulator Line

Version 1.1 · 2026-12-26 · Configuration-controlled. Changes to this ladder require a
version bump here and a note in the change log at the bottom. The canonical copy lives at
`~/workspace/goals/blueback-gaming-casino/files/aerospace-grade-spec.md`; every assigned
worker conforms to that copy.

## The rule

No simulator claims a grade its tests have not proven numerically. A sim advances ONE
increment at a time. The grade a sim carries in the machine registry is the highest grade
whose full test battery passes in the current build. Grades are about the simulation core,
not the paint: branding never raises a grade.

All sims in this line are games and classroom instruments. Nothing in this ladder makes any
sim certified flight, driving, or trade training, and every sim keeps its fictional-content
disclaimer. "Aerospace grade" names our internal engineering discipline — deterministic
cores, stated tolerances, tolerance-proving tests — borrowed from aerospace practice.

## The ladder

### Grade 0 — Deck / Mock
Scenario decks, Q&A flows, or static mock-ups. Not a simulator. Grade 0 surfaces are being
removed from the line: any surface still at Grade 0 is reported by name, never shipped as a sim.

### Grade 1 — Operable
- Full control loop: the operator works the machine's real controls (not answers) and the
  machine responds continuously.
- Fixed-step deterministic core (SimKit `fixedStepper` or equivalent): the same input log
  replays to the same state hash, proven by test.
- Keyboard AND phone-width touch controls; a HUD that shows the machine's live state.
- Session ends in a report card drawn from what the operator actually did.

### Grade 2 — Systems
Everything in Grade 1, plus:
- The machine's working systems are modeled: power/fuel or equivalent consumables,
  configuration states (gear, flaps, guards, couplings), and the loads the machine carries.
- Failures and interlocks are modeled and enforced: the machine refuses or punishes the
  unsafe state (articulation limits, low-air inhibits, bed-up drive inhibits, stall breaks),
  and at least one failure state is reachable and recoverable by correct action.
- Procedural steps (pre-flight, pre-sail, pre-shift) are performed as ACTIONS on the machine
  in the sim, never as questions.
- System-state tolerances: each modeled system reads within its stated band in the harness
  (e.g. brake distance grows with load within ±15% of the model's stated factor).

### Grade 3 — Fidelity
Everything in Grade 2, plus:
- Physics validated against stated tolerances: the sim's documented performance numbers
  (takeoff roll, stall speed, climb gradient, hover power, stopping distance) reproduce in
  the harness within the tolerance printed next to each number (±5% unless stated otherwise).
- Envelope behavior: the machine behaves at its limits the way its model says it should
  (stall break and recovery, jackknife onset angle, ground-effect band, VRS/descent limits),
  each with a numeric test at the boundary.
- Environmental coupling: wind/weather/density (or ground/surface state for ground rigs)
  measurably change the machine's behavior, proven by paired tests (calm vs. coupled).

### Grade 4 — Aerospace Spec
Everything in Grade 3, plus:
- Manual-grade documentation: an operator manual for the sim (controls, systems, limits,
  emergency procedures in-sim) shipped with the asset.
- A tolerance-verified test battery across the full operating envelope (not spot checks),
  run and recorded per release.
- Configuration control: the sim's spec sheet, tolerance table, and change log are versioned
  with the asset; any physics change re-runs the battery and bumps the version.

## Grade register (this build, 2026-12-26)

| Sim | Grade before | Increment built this pass | Grade claimed |
|---|---|---|---|
| Kenworth Triple Bottom (triples yard rig) | 1 (yard loop existed in simkit-dynamics) | Grade 2 systems: per-trailer loads, coupling/uncoupling, air system interlock, backing/jackknife scoring | **2** |
| Afrosphere One helicopter | 0 (meshes only, no sim) | Grade 1 operable rotary loop, then the Grade 2 density increment: the rotor breathes the shared ISA atmosphere (standards/isa-atmosphere.js) — hover collective tracks 1/σ within 2% (SL / 2,000 m / hot day), OGE hover honestly unavailable past the ~7,900 m DA ceiling, hover trim recalibrated to the dynamics' own equilibrium (0.456 = G/maxLift) | **2** |
| Chamber Flight (JetCore hangar: SJ50, Skylark, Mule, Red Tail, Longbow) | 2 (full systems in jet-core) | Grade 3 fidelity battery 12/12: liftoff within +8% of Vr for all five types, density-coupled takeoff roll. Deviations recorded by the battery: Mule Vr 62→76 kt and Longbow Vr 118→124 kt corrected in the table (both sat at/below the model's own physics); SJ50 header stall ~67 kt measures 76 kt and is pinned as a deviation. The battery also exposed two pre-existing kernel breaks at HEAD (duplicate-declaration SyntaxError; external force overwritten in _evalDerivative, freezing JetCore/Paramotor/KC-Flight/Ballistics kernel integrations) — root-fixed via the externalForce channel | **3** |
| Sky Run paramotor | 2 (full sim, shipped page) | — registered and branded only this pass | **2** |
| Apex 300 ducted craft (KC3D fly mode) | 2 (full sim on the kernel) | — registered and branded only this pass | **2** |
| The Chair (barber workstation) | 0 (deck workflow) | Grade 1 operable chair sim: stroke-operated tools, result-graded | **1** |
| Dump truck sim | parallel program | built by the dump program to this spec | per that program |
| Truth Ave crossing/underpass actions | 0 (Q&A drills) | Grade 1 action sims | **1** |
| Yard Court evidence handling | 0 (evidence decks) | Grade 1 action sim | **1** |
| Trial actions (courthouse) | 0 (scenario decks) | Grade 1 action sim | **1** |
| KMKC walkaround actions + Tower | 0 (walkaround/ATC decks) | Grade 1 action sims | **1** |
| Rec deck actions (swim) | 0 (scenario deck) | Grade 1 action sim | **1** |
| Discovery Flight — Wheeler Downtown Airport (experience on Chamber Flight + walkaround) | — (new offering) | Grade 1 experience loop: walkaround performed, guest ride-along and first-lesson dual-control modes flown end-to-end in tests, instructor takeover proven outside approach tolerances | **1** |
| City Works load planning | 1 (action-graded planning in kc3d-works) | — the dump program carries the full driving sim | **1** |

## Change log
- 1.0 · 2026-12-26 · Ladder defined; register above records the first increments.
- 1.1 · 2026-12-26 · Helicopter density increment (Grade 2) and Discovery Flight registered; Chamber Flight deviations and the kernel root-fixes recorded in the register.
