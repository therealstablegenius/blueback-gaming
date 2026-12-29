# What the Mind Cannot — resolved ground-motion realism (reserve only)
Baseline: `958da5fbdb6e71c58cf9a2c241d584d047e04043`. Fictional, stylized top-down Canvas 2D opening sequence. This is not a metric reconstruction of Kansas City or a 3D model.

## Verified defect and scoped improvement
The existing `move(dt)` accumulated `footClock` while an input was held, regardless of resolved position: at the existing building collision fixture (934,1000), one second pressing right never moved Ezra but emitted two step cues. The source also had no explicit footwear shapes. The candidate:
- retains exact collision checks, walking 145, running 230, driving 330 canvas units/s, independent aim, checkpoints and mission logic;
- advances gait and step cues only by resolved travel at the existing intended walk cadence of 145 × 0.38 = 55.1 world units per step; no cues when blocked or idle, neutral gait on entering/exiting vehicles or resetting a mission;
- draws two original small boot silhouettes with alternating four-unit movement, tied to resolved travel direction; reduced-motion preference holds them neutral. Existing cue oscillator and all music/narration paths unchanged. No downloaded asset, new audio, engine, payment or GIS change.

## Evidence
Actually executed now: entire baseline and candidate classic scripts compiled and run in isolated V8 with controlled DOM/canvas mocks; 39 assertions passed. Wall-blocked steps 2 → 0; 145 and 230 units/s preserved; simulated 1 second free walk 145 units, exactly two step cues; vehicle, reduced motion, aim, wall sliding, idle and reset checked. See `v8-report.json`. This is not a physical audio, real browser, frame-rate or human visual test.

Read-only CI recipe: exact candidate source syntax/native tests, full integrated build and independently paired desktop keyboard + emulated-touch browser runs, using actual title markup, hosting CSP, Canvas2D and key/touch events with a deterministic 10ms animation clock. The screenshots use matching camera/state; results are **pending** at the checkpoint. Native V8 mocks do not substitute for this gate; no readiness claim. Still require visual review of feet at intended screen size, actual audible feedback/mobile audio/accessibility and full 13-sequence campaign testing.

## Asset provenance and budgets
Original procedural artwork: two boot silhouettes and two heel/toe highlight rectangles per frame on foot; no geometry downloads, textures, third-party models, samples or dependency imports. Four solid-color Canvas2D draw rectangles; zero additional download assets, no 3D LOD tier applicable, and reduced-motion static pose. World units are fictional canvas units, calibrated to the original player body and movement; not meters or verified real-world scale. Foot contact is distance-linked visual/audio approximation, not biomechanical simulation.

## Scope / release
Only this individual game's portfolio distribution, scoped test recipes and this evidence record are touched. The standalone source repository and Hooligan Godot distribution were not changed; reconcile the title's original separate repository before any subsequently authorized release to avoid divergence. No main merge, production push, deployment or shared engine changes. Reserve HOLD.
