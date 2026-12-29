# The Holler — creature ground contact (reserve only)

Baseline `a5f7d533f463c7d5369b0a731778f9340c81fb5c`. Dedicated THE DON `1c87fde006311308057cfebc6186f38cb372e8e6` unchanged. This is independent of the Westport lamp PR [#370](https://github.com/therealstablegenius/blueback-gaming/pull/370). No scene, story, mission, audio, shared engine, map, save, collision, input, account or production edits. No merged release.

## Verified defect and geometry

The authored original procedural creature uses two 0.14 × 0.10 × 0.28 local-unit box boots, 0.81-unit hip height, 0.40-unit upper limb and 0.37-unit shin. Each of the 16 actual combat/survival scenes uses a nominal flat play surface at y=0 (cave/road base); its positive uniform creature scales are 0.91, 1.04, 1.30 and 1.65. Previously the animated rig applied an unrelated root bob without checking its actual boots. This caused either floating or sinking even when the world root was at ground level. Source-exact pose arithmetic now computes the minimum rotated boot corner in the rig coordinate frame, and applies its negative as the vertical rig offset at spawn and during idle/motion/windup. No change to root position, yaw, any joint angle, telegraph, scale, material, vertex buffers or triangle budget. No new model or audio, dependencies or third-party assets. Built-in original primitive art and existing bundled Three.js r170 (MIT, `public/the-holler/vendor/THREE-LICENSE.txt`) retained; no new licensing claims.

| Measured on authored flat play plane | Before | Candidate |
|---|---:|---:|
| Paired geometry poses across every 16 actual enemy scenes | 3,888 | 3,888 |
| Lowest boot vertex below plane by > 1e-6 scene units | 2,832 | 0 |
| Lowest boot vertex above plane by > 1e-6 | 1,056 | 0 |
| At least one boot vertex within 1e-6 of plane | 0 | 3,888 |
| Worst penetration | 0.0813953 | numerical residual < 1e-6 |
| Worst air gap | 0.0197922 | numerical residual < 1e-6 |

Positive local-axis geometry contact only; assuming scene units are nominal metres, maximum baseline penetration ≈8.14 cm and air gap ≈1.98 cm. Actual enemy variants 71–83 meshes, 5,456–6,536 triangles excluding the unchanged indicator; identical before/after. Maximum candidate local root offset tested ≤0.04165 units; no mesh/texture memory or draw-call additions, no new allocations or traversal in each frame. Existing desktop/mobile geometry retained; renderer shadows and scene quality settings untouched. This is not full planted-foot IK, sole-flat correction, horizontal slip control, dynamic terrain contact or accurate anatomy; rails, water, props, uneven ground and footwear design remain independent concerns. Other NPCs and narrator unchanged.

## Evidence

Actual in-memory V8 executed exact fetched Three.js r170 library, original `art.js`, `rust.js`, story and old/new `creature.js` (only ECMAScript import/export wrappers adapted). It instantiated actual mesh/transform hierarchies and evaluated every original box boot vertex via `matrixWorld`, not a mock model. 7,875 checks passed, 3,888 pairs (spawn + 121 samples each at speed 0/1, 12 yaw values and five windup values). Every paired geometry/material signature and nonvertical transform matched; attack telegraph parity checked. Five mutants independently rejected: no spawn grounding, legacy bob, wrong sign, other foot, omitted toe depth. [Exact numerical report](results.json).

Workspace connection failed, so local Node CLI, actual browser, screenshots and full release regression were not executed this pass. A scoped read-only PR workflow checks exact baseline bytes with native Node, then actual same-camera original creature mesh and plane in Chromium on desktop and emulated touch, plus actual playable scenes 6 and 54 including real keyboard/touch hold, enemy approach, and preserved health/scene state. Fixture culling disabled only in the visual test to preserve mesh count across pairs. Capture artifact expected: four identical-camera images and recorded contact/draw/triangle and gameplay evidence. No screenshots or browser pass claimed until workflow finishes and images are inspected. No physical-device, frame timing, full campaign, release CI, audio or hardware claim.

Reproduce after checkout with baseline parent present:
```sh
node --test tests/realism/holler-contact-native.mjs
npm ci --prefix engine/axiom --no-audit --no-fund
engine/axiom/node_modules/.bin/playwright install --with-deps chromium
node tests/realism/holler-contact-browser.mjs
```

## Gate

25 main workflow definitions reviewed. Production deploy triggers main-only, Azure main/azure-prefixed, voice voices-only, and special game-release branches; schedule/monitor not invoked by this feature branch. New workflow is PR-only, exact branch guard, contents read, exact head checkout with credentials not persisted, local captures and no deploy. No merge, force push, production action, or released changes. HOLD pending native/browser outcome and visual inspection. Next: Hooligan original geometry when Godot and approved assets can be exercised; separate narration reconciliation remains Don's explicit priority.
