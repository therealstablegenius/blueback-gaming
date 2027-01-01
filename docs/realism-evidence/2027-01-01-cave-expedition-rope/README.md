# Cave Expedition — existing rope follows the animated waist

**RESERVE ONLY / DO NOT MERGE OR DEPLOY** • January 1, 2027 CST. Howard's December 29 map pause/stability stop and December 26 release freeze remain binding. No new maps, boundaries, terrain, geometry, geographic assets or production changes.

Exact parent: [02ec9a88df31b000bcb5f050d77160cae208631](https://github.com/therealstablegenius/blueback-gaming/commit/02ec9a88df31b000bcb5f050d77160cae208631), the independent closed-eel realism milestone. The main source cave module (a06d5ee0a13e99c3e24118830129d37109dbadb8) lacks that earlier eel fix; do not revert it. Other active pack detail PR [#171](https://github.com/therealstablegenius/blueback-gaming/pull/171) concerns the backpack geometry, not these rope transforms. AXIOM's opt-in Three r170 pipeline was examined; the game uses existing title-local articulated scene and low-tier batching. All source baseline files hash verified; no shared engine change.

## Verified issue and fix

While attached, the original cylinder was aligned from the existing anchor to the **simulation root at foot level**, leaving the rope hanging below the boots through the character. Keep the same authored cylinder, anchor, materials and radius, and resolve its lower endpoint at the existing animated torso-local waist-webbing front surface (0, 0.08, -0.21). Run the visual update after the rig pose. All world/collision and movement rules, rope-length simulation, descent, swing, kick, keyboard/touch input, crawl, swim, oxygen, eel response, mission completion, camera, route and art direction remain exact. Resting rope remains 3 units and vertical; it now returns to that pose immediately on the max-length auto-release frame rather than one frame later. No mesh or texture was added, and no new draw, import, dependency, audio or environment acquisition. This is fictional appearance, not an equipment simulation or actual rigging guidance.

## Measured before/after (authored metric scene units)

| Measure | Exact parent | Candidate |
|---|---:|---:|
| Animated waist / rope endpoint separation, 399 active CPU pose/tier cases | 1.050478–1.103190 m | max 1.78e-15 m |
| Anchor endpoint error across active cases | 0 | 0 |
| Matched browser end pose endpoint gap, desktop + touch | 1.103190 m | 5.72e-17 m |
| Matched browser visible rope length | 3.000274 m | 1.912727 m |
| Desktop rendered calls / triangles at matched pose | 43 / 20,504 | 43 / 20,504 |
| Touch rendered calls / triangles at matched pose | 14 / 5,032 | 14 / 5,032 |
| Eel geometry (high/low triangles) | 400/280 | 400/280 |

Node 24: 4/4 new groups passed, 0/4 negative baseline as expected. 483 total paired source steps across high/auto/low (399 active). Actual Three.js geometry and authored animation; mocked renderer/DOM for CPU test only. Scope fence removes only the four rope changes and checks exact remaining source parity. Earlier eel test against its exact original parent and isolated eel child: 4/4 retained groups passed. New parity test retains prior eel vertices/triangles and scene object count. Source modules parse.

## Browser validation

Chromium 158.0.8127.0, loopback SwiftShader/WebGL. Four paired fixed-time native browser sessions: parent/candidate desktop 1100×750 and mobile-emulated touch 390×844 (actual native keyboard or CDP touch controls). Actual source step advances at 1/60 for matching poses; the harness suppresses intermediate draw calls within each step batch (ends render normally), not a performance measurement. 24 sampled attached points total incl. paired end captures; root, camera, pose, oxygen, stun, mode, input and mission snapshots match exactly cross-revision. Attach, descent, lateral swing, kick, climb and detach executed. Crawl, underwater and exit were scoped position fixtures, not a full continuous cave traversal. Four independent uninstrumented, wall-clock playable smoke sessions also entered, attached, supplied descent input and detached using actual keyboard or touch, closing the prior launch blocker. All eight had no page, failed-request or external-request errors. All four identical-camera screenshots visually inspected: unwanted below-boot rope disappears. Waist attachment itself is partly obscured by the original body and pack from the authored camera; stylized primitive mesh, no authentic hardware/rope sag or line collision, existing cave seams and light/shading remain. No performance FPS, real physical phone, full cave tour, WebGL recovery, accessibility assistive technology, complete title CI or release-gate claim.

- [Desktop before](before-desktop-rappel.jpg) / [after](after-desktop-rappel.jpg)
- [Touch before](before-touch-rappel.jpg) / [after](after-touch-rappel.jpg)
- CPU logs, browser JSON, source and evidence checksums reproducible below.

Reproduce from repository root. The original parent and current source must be staged in separate offline browser fixture directories, each with exact cave-kit.html/css/js and pinned three.module.js (Git blob 6bc781491ae24ffd29ee22c8f019cdb67c2c61b7). No production requests by harnesses.

    D=docs/realism-evidence/2027-01-01-cave-expedition-rope
    BASELINE_FILE=/path/to/before/cave-kit.js CANDIDATE_FILE=/path/to/after/cave-kit.js THREE_MODULE=/path/to/three.module.js node --test "$D/rope-contact.test.mjs"
    python "$D/rope-browser.py" --before /path/to/before --after /path/to/after --out /tmp/rope-evidence --chromium /path/to/chromium
    python "$D/realtime-smoke.py" --before /path/to/before --after /path/to/after --out /tmp/rope-evidence --chromium /path/to/chromium

## Freeze and coverage

Current main 6129cce9d683b347c73047cbad6671f4670c1f46 inspected with lobby, route and universe inventory (60 registered mixed doors, not a full playable title count). Live read-only GET health, KC3D, Truth Ave, DON, Cave Expedition and lobby: all 200; availability only, not map boot. Map worker disabled manually. Current main and exact parent workflow triggers (28 unique) examined. No production push/dispatch/deploy path matches this child. Existing graphics-live PR gate is read-only tests/artifacts; remote CI distinct from local evidence. Latest observed main monitor completed successfully; no deploy initiated. Main and THE DON dedicated refs preserved. See [coverage](coverage-ledger.md), [aerospace candidate intake](aerospace-intake.md), [provenance](asset-provenance.json) and logs.
