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

