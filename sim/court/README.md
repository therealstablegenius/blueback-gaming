# Blueback court development capstone (SIM)
This optional, local test fixture is not a replacement for the existing KC 3D courthouse/jail. It uses fictional citizens only. The active city integration is reviewed separately. There are no real incident, patient, court, police or custody records, and no real-world decision authority.
 
From the repo root, use Node 24+ and the project's existing `npm ci` (ws is already a root dependency). Then:
 
    npm --prefix sim/court test
    npm --prefix sim/court run demo:court
    npm --prefix sim/court run audit:gate
    bash sim/court/capstone.sh --court-only

The capstone archives the previous log without deleting archives, runs unit tests, writes fresh fictional NDJSON, evaluates the audit gate, starts its own loopback court socket, probes a JSON acknowledgment, and shuts down only the subprocesses it started. Run `bash sim/court/capstone.sh` for full root tests and both socket probes only if a compatible **simulation-only** local haptic bridge is provided through HAPTIC_BRIDGE_PATH. The MedSim HTML and haptic source aren't present in the reviewed repository snapshot, so no haptic or device verification is claimed. No hardware commands are sent.

To run the court HUD test service manually, cd into sim/court and use `node run_court_demo.mjs --serve`. The service is bound to 127.0.0.1 only; read-only clients can receive simulated case updates. Set a temporary COURT_WS_TOKEN for authorized action requests; do not use production credentials. Ollama is optional and off by default; the local-only dialogue adapter uses offline rules without a model. No wildcard origins or external feed access.

The audit gates are test-fixture checks, not proof of real-world judicial fairness. All fictional case records are local; the existing game is unaffected.
