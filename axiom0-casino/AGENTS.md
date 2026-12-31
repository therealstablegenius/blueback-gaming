# Agent Instructions

Read context/01–06 before edits (03-code-standards, 04-ai-workflow-rules, 05-ui-context); 06-progress-tracker is the source of truth. Open the active specs/ unit, mark it In Progress in the tracker, stay in scope and inside the invariants.
Run `npm test && node src/demo.js` before closing any unit and report exact
pass counts. Invariants are gates: never weaken the settlement gate, the
verdict contract, or the Oriole's independence (export + public key only).
Ezmerelda/Ollama never enter the settlement path and never speak from
unsettled records. Never ship gambling dark patterns (engineered
near-misses, LDW celebration, chase prompts). Banking-and-courier runs
carrying play credits to a Safe House are permitted mechanics (added by
Howard's order, 2026-12-27) provided they use none of those patterns:
no engineered near-misses, no loss-disguised-as-win celebration, no
chase prompts. Never fake an Ollama connection, never
claim licensing/certification/real-money readiness. Secrets via environment
only. Nothing pushes or deploys without Howard's explicit go-ahead.
