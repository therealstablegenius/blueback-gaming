# Keeper of the Rage — velocity-driven airborne silhouette

**Candidate only; HOLD for exact-branch CI, real-device visual and audio inspection, and Howard's release authorization.** 2026-12-25 CST. Original authored character and existing assets reused; no new media, copied material, or paid services.

Source baseline: main `8b55a3f580db0df9da60331b0dd7b25d2608849e` (tree `e1927b38c392af3d69c88fa303192bea562c8f7e`). During testing main advanced to `5d52ccdaf0602b0d2cc7740bc127a0d9d0b62345`; comparison showed GIS/data/test changes only, no Keeper runtime delta. Feature branch from tested baseline, not from a concurrent worker's branch. The dedicated DON head `3c733e5f91278e55f8f64594b7575380b902d237` is untouched. Existing Keeper branches (all-series, doors, front-doors, core title and policy) have no new flight-pose work; no Keeper-specific open PR found.

## Defect and change

The actual 3D view passed a constant 3 m/s to the shared animator whenever `p.ground` was false, including stationary jumps and falls. The drawn renderer similarly used a fixed 0.7 walk amplitude in the air. Both caused a suspended running gait instead of a recognizable tucked jump and landing approach. The candidate stops the ground phase while airborne and applies bounded asymmetric hip, knee, ankle, torso, and balancing-arm angles using the current vertical velocity. Falling toward a landing extends the legs. Reduced motion lessens articulation; hold, file and ring gestures still override the balancing arms. 2D keeps the original silhouette/colors/case/hat, using two bent knee paths and suppressing the airborne cyclic bob. Only the two title-specific render modules change; no edits to shared Three or skinned model code, rules, jump physics, GPS, audio, input, saves, episode gates, map, casino, payments, or services. Existing run position remains authoritative. No ground foot-contact or landing-blend claim: these are still separate priorities.

## Reproducible paired evidence

Actual local game page loaded from the pinned main source, with only the two candidate files swapped. Local HTTP fixture serves exact Git blobs from pinned tree (uses a checked-out file only if its Git blob SHA matches, otherwise `git cat-file`), and builds glTF loader exactly as `deploy/build-casino.mjs` bundles it; installed Three 0.170.0. Chromium 158.0.8127.0 SwiftShader; anonymous offline contexts; desktop 1000x650, mobile 390x844 with touch and reduced motion, low-quality primitive 3D and drawn fallback. Clicked Walk, honored/skipped warning, skipped prologue, clicked Begin, direct keyboard/held CDP touch jump, observed actual air/land frames and paused. Instrumentation wraps the real render methods to record rig joint angle and phase, or drawing options, not a replacement simulation. No external network, geolocation request, account or wager. Audio muted; raw source page does not exercise injected production narrator script. Desktop attempt with high tier loaded existing `strong` skinned body and passed after holding keyboard through a simulation step.

| Profile | Before | After |
|---|---:|---:|
| Desktop 3D: adjacent airborne phase advances | 15/15 (max 0.402124 rad) | 0/13 (max 0 rad) |
| Mobile 3D reduced motion: adjacent airborne phase advances | 7/7 (max 0.402124 rad) | 0/15 (max 0 rad) |
| Desktop drawn: nonzero walk in air | 31/31 | 0/27; 27/27 articulated |
| Mobile drawn reduced motion: nonzero walk in air | 17/17 | 0/19; 19/19 articulated |
| High-tier desktop candidate, existing skinned `strong` body | Not run | 0/11 adjacent airborne advances, actual jump/land/pause |

All 4 paired profiles and the high-tier candidate passed warning/entry, direct jump, landing and pause. No page errors or HTTP errors in successful runs. Counts differ because software-rendered frames sample variable simulation time; these are pose/state samples, **not FPS** or frame-time claims. Initial quick mobile tap press/release happened between fixed simulation steps and timed out on both versions. Retried with a held CDP touch until airborne. Initial high-tier quick key tap also timed out; a held key passed. Failures and repeats retained in `browser-results.json`. No physical phone, hardware GPU, full audio/listening, complete 81-episode visual playthrough, full build, broad repository test or CI claim.

## Automated checks

- `node --check` both modified files passed.
- `node --test test-keeper-flight.mjs`: **5/5** focused groups (actual original rig, velocity extremes and reduced motion, real `Run` jump/landing, ground no-op, fallback geometry). The bundle includes the title's actual view modules/shared rig; generated Three/glTF imports are resolved to pinned npm package; CPU-only, not a rendered timing test. Fixture uses old read-only checkout with matching edited baseline blobs; scope matches main, but not all unrelated repository files.
- `node --test test-keeper.mjs`: **8/8**, executed in separate existing checkout `3d75ff3adea8aae63bd53366d37908792359ca23` whose Keeper source, test, build, route and gallery blobs matched the inspected baseline. Exercises all 81 winning run tapes, unattended non-wins, story, location, route, and narration coverage. Candidate changes are view-only; exact-current full build/CI still required.
- Additional desktop candidate repeat passed both renderers; documented separately in JSON.

Reproduce: from a repo checkout with npm dependencies, `node --test test-keeper-flight.mjs`. For paired browser run, build glTF as per `deploy/build-casino.mjs` (`esbuild axiom0-casino/floor/gltf-src.js --bundle --minify --format=esm --target=es2022 --external:three`, replace `from"three"` with `from"./three.module.js"`). Run the two `server.py` fixture instances against the pinned git object tree, with `--candidate` pointing at the candidate checkout (one `--baseline`, distinct `--port`); then `python check-browser.py --chromium /path/to/chromium --base http://127.0.0.1:8765 --candidate http://127.0.0.1:8766 --output browser-results.json`. Use `--desktop-only --three-only --candidate-only --quality high` for the skinned candidate. The test script sends held direct inputs; install Playwright for Python and provide Chromium with WebGL support. Code and raw results included. Scoped release hold remains; no main merge/deploy.

Next rotation: The Things We Keep, then Truth Ave and Kansas City in 3D (coordinate civic and character workers). See coverage.md.
