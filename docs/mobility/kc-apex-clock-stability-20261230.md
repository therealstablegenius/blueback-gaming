# KC Apex timing fault — isolated reserve, December 30, 2026

**Release blocked: map expansion pause / Map Stability Stop / Release Freeze.**
Parent and observed live source commit: `d4c045bf766241eda33f7eeb719efb189fb69fcb`.
Production manifest fingerprint: `810ed54b1e6b02b0fd1cc080708ec390f32be0f33b944ea831507dc6dfd9b2de`.
No production mutation, map expansion, asset acquisition or feed activation was performed.
The production SIM safety panel reported “Simulation ready”; this is not a full playable-map health result.
The main monitor workflow 52706322699 had a successful wrapper but 22/34 HTTP checks and 0/5 browser checks; its walk probe timed out. These are independent unresolved observations, not proof this clock fault caused historical map crashes.

## Fault and smallest repair

At exact parent, floor/kc-3d.js computes `Math.min(0.05,(now-last)/1000)` and Fly mode calls `craft.step(dt,...)` unconditionally before requesting the next animation frame. An injected duplicate timestamp makes dt zero. DuctedCraft calls KernelTrack.move, which divides by dt, and HyperAerospaceCore.step throws `RangeError: The number NaN cannot be converted to a BigInt because it is not an integer`. The subsequent animation-frame scheduling is not reached. This reproduces a conditional fault, not a naturally observed production crash.

Guard only DuctedCraft.step against non-finite, nonpositive, or reciprocal-overflow time samples, before any mutations or callback. Keep positive timestep/substep integration unchanged. No changes to the map, controls, world data, other simulation classes, feeds, physics kernel, game rules or saves.
Existing independent map stability #600 and flight-core work #626 are not replaced.

Exact parent blob IDs:
- aero-models.js d13f3ecadba455456ce02695c3a9553a8b9b284b
- aerospace-core.js deb343705b1b0bbfe86cad06a2d1393b1b0fb539
- kc-flight.js 24a5ea442f989ba76c2d60d9e7d52c01312a538d
- kc-3d.js 44f1aca8eb4a7e2c174ed59dd09ac90dd1855716
- aero-vehicles.js 1372891d8018d7463b0bc31236c6a309c6e24fde

## Evidence

- `node --test deploy/test-kc-flight-clock.mjs`: candidate 8/8 (tracked/untracked duplicate times, negative/subnormal/nonfinite timing, Infinity, deterministic resume). Exact parent, running duplicate-frame tests only, fails 2/2: kernel RangeError and untracked ground callback.
- Paired tracked/untracked 1,200 positive steps per trajectory with alternating 1/120, 1/60, 0.05, 0.008 s and varying ahead/up/jets, constant side/turn: exact parent and candidate snapshots/pose deep-equal, 2/2.
- Node syntax check passes.
- Paired local Chromium/SwiftShader (software rendering; not actual GPU or phone), Three r170, original buildCraft geometry, desktop 1280x720 CSS and mobile emulation 390x844 CSS/DPR 2 with touch flag. Test harness imports exact original geometry and track/core; repeated animation timestamp injected on second frame, using the same frame-delta formula as KC. Parent stops after first rendered frame with identical RangeError on both viewports. Candidate renders all six harness frames on both, zero exceptions; step 2 preserves pose/tick/time/hash; the 8 kernel substeps after valid motion resume. In both candidate harnesses, WEBGL_lose_context forced loss and restore each delivered one event; redraw 11,492 triangles, equal to pre-loss. This is not a complete KC map render/control/recovery test or FPS measurement. No external requests.
- Restore-ready provenance: exact parent SHA and blob IDs above; single two-line source guard, easily reviewable and reversible in reserve. No rollback has been authorized or attempted.
- CI trigger check: all 25 workflow blob hashes at parent matched fully inspected workflow inventory. Production deploy workflows are main/manual scoped; graphics-live PR validation is read-only. No branch workflow edits. External Cloudflare behavior not independently verified.
- Outstanding: full repository build, actual full KC/Truth Ave map boot/movement/navigation/assets, real desktop and mobile-emulated complete map context recovery, reduced motion/accessibility, review and Howard's specific release approval. Do not use this evidence to release any live runtime.

No certified physical validity, live availability guarantee or performance claim.

Reproduce paired browser checks using the evidence directory alongside this document. Prepare two separate throwaway roots, `baseline/axiom0-casino/floor/` and `candidate/axiom0-casino/floor/`, with the four exact modules above (aero-models, core, track, geometry); candidate substitutes only the guarded aero-models.js. Copy the locally installed Three 0.170.0 build files into both. Run `CHROMIUM_EXECUTABLE=/path/to/chromium python browser.py /path/to/paired-standalone-test-root` using installed Python Playwright. This serves only loopback, blocks other requests, and writes measured results to the isolated root's evidence directory. Do not use the live map or external data. The full result from this pass is browser.json.
