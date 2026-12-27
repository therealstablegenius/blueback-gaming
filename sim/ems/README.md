# EMS-only simulation and build triage

This is a stand-alone Python fixture harness for Blueback's **fictional** call
manager. It does not replace the existing JavaScript living-map call manager or
its police, fire and court integration. No actual radio, patient, responder,
GPS, CAD, historical dataset or authorization data is used. Locations are
abstract sectors A–Z only. IDs are invented fixture IDs. No medical decision
making, real dispatch, network or persistence integration is provided.

Run from the repository root:

```sh
python3 -m unittest discover -s sim/ems -p 'test_*.py' -v
python3 sim/ems/ems_update_service.py
node --test test-public-safety-manager.mjs
```

One simulated ambulance can handle one incident at a time: QUEUED →
ASSIGNED_SIM → COMPLETE_SIM; completed calls can be cleared and units reused.
Manual assignments require an available unit. Automatic advances select one
transition deterministically; lower fixture priority numbers come first, ties
use insertion order. All records are SIM and ambulance is a logical asset key,
not a new model or real tracked vehicle.

The deferred functions are **only** local test-harness guards which raise
errors. They are never installed under the production module paths, are not
imported by the frontend, and cannot satisfy missing build imports. The four
deferred categories correspond to previously reported failures of full-build
and visual CI (run 52037229819, monitor issue #267). The harness passing is not
a build, Graphics or visual regression pass; none of those gates is waived.
The release freeze remains in force. Full game repair, licensed live feeds,
and any map integration remain separate work.
