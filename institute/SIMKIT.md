# Blueback SimKit — integration contract
Scope: Blueback University training only; no production deployment. Existing games retain their gameplay and release rules. The shared runtime is deliberately opt-in.
- `simkit-core.js`: fixed-step configuration, EventBus, RigRegistry, ScenarioEngine, AudioEngine and local bounded Telemetry; `scenario.focus()` records a view, not a pass. `scenario.submit()` checks answers. No personal data.
- `cdl-rig-view.js`: existing Blueback `i70-fleet.js` tractor and trailer triangles, original inspection and converter dolly overlays. These are not manufacturer scans. Drawbar kinematics and virtual readings are educational.
- `simkit-dynamics.js`: isolated yard and airborne control-axis examples, not certified physics, ATC, navigation or real vehicle parameters.
- `simkit-aviation.js`: generic high-wing classroom walkaround and fictional ATC scenarios. Do not transplant real aircraft procedures or actual operating limits into generic telemetry.
- `flight-school.html?lab=truck|aircraft|atc`: academy entry. `cdl-school.html`: guided pre-trip, visual fault assessment and existing single-trailer I-70 handoff.
- Reuse: import the core from a game module, register a manifest (stable ID, station generator, model factory). Route events to a local Telemetry instance. Inject current game's assets, camera and simulation loop rather than replacing them. Use the game-specific safe modes and release gates. No hidden audio, network analytics or player-identifying fields. 
- Candidate next integrations: Truth Ave and city traffic (pedestrian and low-bridge drills), I-70 (commercial road scenarios), Diesel (yard and freight), airport/flight (preflight and ATC), rail and vessel games (mode-specific checklists). The initial game navigation links do not change normal gameplay. I-70 and KC training-only query modes also instantiate the shared EventBus/Telemetry for local practice-log export; ordinary mode does not create telemetry.
- Validate browser/mobile controls, scene lifecycle, existing game regression tests, no personal data and safe educational disclaimers before merging. All shared game releases require Howard's explicit approval.

## SimKit Professional Learning Labs — reserve release
The university and game-universe menu are the supported entry points. The academy selector routes to the shared professional decision lab and blockchain lab, without changing existing games' normal gameplay.
- Existing interactive labs: CDL, articulated yard, aviation/ATC, dump truck, fictional law/moot court, swimming, broker paper market, and barber services. Several rigs remain stylized demonstrators.
- New specialty lab: 17 tracks, 85 decisions: engine inspection, rotorcraft, airplane preflight, tugboat, cruise/cargo coordination, forklift, wind turbine, decorative nonweapon forge work, construction, bodywork boundaries, zoo, adult consent communications, corrections humane accountability, range safety, vault accountability, and two metacognitive packs. The specialty exercises are not 3D equipment simulators. Confidence and Brier score reflect only fictional answer outcomes; do not interpret them as aptitude, mental health or readiness to work. First attempts cannot be overwritten; evidence probes are recorded once per station. 
- Blockchain: real SHA-256 verification, bounded toy proof of work, pending versus committed paper transactions, fictional fee and slippage accounting, tamper and restore. Scheduled slot and authority examples are demonstrations, not full protocols. No actual crypto, real payment or market.
- Local audio and voice availability depends on the device; offline voice is not guaranteed. Training event exports remain local. No actual occupation-specific clearance, accreditation, clinical diagnosis or release to service.
## Delegated follow-up and acceptance criteria
| Owner | Scope | Acceptance |
| --- | --- | --- |
| University academic/integration engineer | Curriculum alignment, narrated accessible practice, evidence and instructor review, adult-only content separation, metacognitive metrics, assessment rubrics | Reviewed course content and prerequisites; first-attempt/calibration test; no simulated score represented as professional credential |
| Graphics/game integration engineer | Use original Blueback assets and maps; add optional game-specific practice entrances to relevant aviation, fleets, construction, municipal and logistics worlds; prototype qualified-review gates and visible telemetry | Game normal modes unchanged, mobile/browser/WebGL and context-loss checks, realistic but clearly fictional mechanics, no weapons construction, no real-world operational instructions |
| Independent audit/repair engineer | Regression and safety review, shared schema, broken links, offline build asset verification, device/browser checks | Verify reserve branch only; test reproducibility; report demonstrated versus pending features, no automatic publish or merge |
The technical and human-services agents delivered the 17 decision tracks; the blockchain agent delivered the ledger lab. Next work is actual 3D simulation fidelity, validated instructional content, and device QA rather than claiming the input prototypes represent industry-certified physics. The December 26 release freeze remains in effect; no merge, publish or deployment without explicit authorization.

## Expanded workforce and learning depth
- `SIMKIT-WORKFORCE.json` assigns 27 named simulator workstreams to the three continuing coordinators, with a candidate game mapping, next task, and explicit unverified QA status. These are rotating workstreams, not independently scheduled persistent agents.
- Specialty tracks now have 119 decisions (34 advanced additions), with competing evidence, guided practice, challenge mode, stable shuffled choices, first-attempt Brier scoring, separate remediation, and session-local progress across track/mode changes. Challenge mode hides the lesson before answer; learner-requested evidence is recorded. No consequential learner classification.
- Blockchain adds a deterministic two-peer competing-branch demonstration: validate hashes, links, proof and accounting before the toy same-target selection rule; ties are held. No actual network consensus or real funds.
- Existing game changes are opt-in navigation only: forklift link in Diesel and construction decision link in the KC training panel. The next worker passes must independently verify browser/device and scene fidelity; 44 automated tests passed on the local partial checkout. No live release.

## Independent reserve check — December 26, 2026
See [the dated verification matrix](SIMKIT-QA-2026-12-26.md) for browser, offline package and release-gate evidence. The aircraft workstream received the specialist pass. The shared classroom now pauses on graphics loss and waits for Resume after restoration. The aircraft and yard narrator displays a transcript notice if the browser reports a synthesis error.

## Aircraft engine rotation — December 26, 2026
See the [engine workstream verification](SIMKIT-ENGINE-QA-2026-12-26.md). The seven engine inspection stations passed browser practice in both learning modes. The specialty lab exposes a separate status when device narration fails. The next eligible specialist workstream is airplane-preflight.

## Airplane-preflight independent rotation — December 26, 2026
See [action-room recovery QA](SIMKIT-ACTION-ROOM-QA-2026-12-26.md). The isolated reserve fix blocks exercise advancement while WebGL graphics are unavailable, clears held input and resumes the existing scene and record when the context is restored. The school release branch remains untouched.

## Cross-room independent recovery rotation — December 27, 2026
See [shared action-room recovery QA](SIMKIT-SHARED-RECOVERY-QA-2026-12-27.md). Tugboat movement and the fictional blockchain action workflow independently exercise WebGL loss and restoration, keyboard/touch, privacy and local exports on the previous reserve correction. Results are scoped to isolated source and emulated mobile; full release remains blocked.

## Forklift independent rotation — December 27, 2026
See [cargo orientation and focused standards QA](../docs/engineering/SIMKIT-FORKLIFT-QA-2026-12-27.md). Reserve correction keeps attached cargo heading synchronized with stationary turns and initial loading. Five action steps, recovery and local export verified with desktop keyboard and mobile-emulated touch; related dump model verified in Node only. Full release remains held.

## ATC independent rotation — December 27, 2026
See the [fictional traffic-model clearance QA](../docs/engineering/SIMKIT-ATC-CLEARANCE-QA-2026-12-27.md). The three original training aircraft have conservative visible horizontal clearance rings, swept drag/directional and confirmation-snap guards, ground-only controls and actual placement progression. Desktop and emulated touch each completed all three assignments on a 17-asset isolated local pack; mobile needed four tap retries. Context interruption pauses input and export state is restored. Full school, physical-device, actual narration and normal game gates remain held; no operational ATC qualification or deployment.

## 2026-12-27 — CDL action-room independent QA (reserve)
- CDL stationary walkaround: attach synthetic discrepancy markers to the simulated tire sidewalls and curved hose covering instead of generic floor marks; preserve the original parked rig, six real action steps, healthy specimens and all other rooms.
- Two formerly failing surface-raycast assertions now pass; four scoped tests and 63 total selected school Node checks pass. Software-rendered Chromium desktop and touch-emulated mobile both completed six ordered actions using the actual offline staged action room, survived WebGL context loss with identical exported run state, and produced visible marker screenshots without external requests.
- The narrowly scoped 17-asset offline bundle resolves all local imports; no formal assessment assets, real GPS, instructor approval, roadworthiness assessment, route validation, physical-device performance or actual narration playback. The partial checkout cannot build the full school preview; no game build/deployment. See `docs/engineering/SIMKIT-CDL-CONDITION-QA-2026-12-27.md`.


## Dump truck bay interlock — December 27, 2026
See [independent action QA and limitations](../docs/engineering/SIMKIT-DUMP-BAY-QA-2026-12-27.md) and [standards applicability](../docs/engineering/SIMKIT-DUMP-STANDARDS-2026-12-27.json). Confirmed off-bay material operation was rejected after correction; 67 local school tests and desktop/emulated touch offline browser workflow passed. The original cargo visual mismatch, device, audio and full build checks remain open. Reserve only.
