# Dungeon Chamber — grounded adventurer gait (reserve only)

**Date:** 2026-12-29. Exact main parent [829736141031806d5b3200eb0d256484767776e1](https://github.com/therealstablegenius/blueback-gaming/commit/829736141031806d5b3200eb0d256484767776e1); baseline source blob `43e8bdb2c569d811fdeea38676e2b39c926c273c`; candidate source blob `61066a12ec4fc7dfd98eb78195d54be76d590a81`. No deploy/merge authorization. Isolated fictional hall only, with no changes to maps, props, floor geometry, terrain, geography, controls, mission logic, audio, saves, shared engine, production services or other pending branches. Existing sconce change `realism/dungeon-sconces-20261226-0347` at `eb7f48d9b4c0bed1e82cee35e0d4073f172ac42d` remains independent; reconcile both when separately authorized. Graphics branch `graphics/dungeon-20261222` inspected; main already includes the articulated character.

## Measured defect and correction

The original animation swung the hip and shin without a planted-sole constraint. An ankle offset rotated with the shin, compounding separation. Candidate retains the same original mesh dimensions (.42 m thigh, .40 m shin, .08 m sole radius), palette, camera, render tiers and collision root. A separate ankle pivot keeps the foot level and the original .065 m forward offset horizontal. An original analytic two-link visual IK solver uses a bounded pelvis height and 60% stance interval, per-foot phase offset and .12 m swing lift. During a straight, constant-heading stance, the local foot path cancels root displacement. Reduced motion has a fixed moving pelvis height. The 1.05 m visual stride is a stylized game design assumption, not a human gait measurement. Source reference: [AAPM&R KnowledgeNow, Biomechanics of Normal Gait, updated March 20, 2025](https://now.aapmr.org/biomechanics-normal-gait/) supports the approximate support/swing timing only. No third-party geometry, textures or code acquired or copied. Existing Three 0.170.0 (MIT) was obtained from the local package cache for testing only, matching root pin; module SHA-256 `ce1fa418de16a19495a9f72495580e3015d7745c296d3ce0485897f902ddedfb`.

| Actual Three world-matrix measurement | Baseline | Candidate |
|---|---:|---:|
| Both soles greater than 1 mm above floor, per 42 moving samples (each tier) | 42/42 | 0/42 |
| Maximum lower-foot gap | 69.43 mm | less than 0.001 mm |
| Highest sampled swing sole | 347.39 mm | 119.33 mm |
| Idle sole | 10.00 mm | less than 0.001 mm |
| Straight root movement at same input/time | 2.10 m | 2.10 m |
| High / medium draw calls / triangles | 118 / 9,398 | 118 / 9,398 |
| Mobile draw calls / triangles | 111 / 6,570 | 111 / 6,570 |

Node: 4/4 groups, 4,200 dense normal/reduced-motion pose comparisons, 599 stance target steps, 1,000 varied-step checks. Paired actual Chromium 158 / software WebGL: 6/6 controlled-tick playable cases (3 quality tiers x exact baseline/candidate), and 4/4 real unpaused RAF normal-motion desktop/emulated-touch movement-and-release cases. Real keyboard and DevTools touch pointer events; all controlled cases completed the existing cabinet/ledger/gate/exit-state sequence and wolf-eye toggle with no page errors or external requests. Fixed-camera captures taken at equal traveled distance and deterministic reduced-motion lighting: [high before](before-high.jpg) / [after](after-high.jpg), [medium before](before-medium.jpg) / [after](after-medium.jpg), [mobile before](before-mobile.jpg) / [after](after-mobile.jpg). Screenshots are direct browser captures; numerical floor contact is the primary evidence, not a photorealism claim. Initial prototype failed actual mesh contact due to the rotated foot offset; the final added ankle pivot corrected this and the paired tests were rerun.

## Reproduction

Stage the parent and candidate `axiom0-casino/floor/dungeon-chamber.{js,html,css}` in separate baseline/candidate folders. Supply root-pinned Three 0.170.0 `build/three.module.js` alongside each. Run from repository root:
```sh
DUNGEON_BASELINE=baseline/dungeon-chamber.js DUNGEON_CANDIDATE=candidate/dungeon-chamber.js node --test tests/dungeon-gait/gait.test.cjs
CHROMIUM=/path/to/chromium python tests/dungeon-gait/paired_browser.py baseline candidate evidence
```
Python harness inserts an identical test-only matrix/render probe into temporary copies before serving on loopback; runtime source is otherwise unchanged. Controlled-tick play uses explicit step calls with input events; separate normal-motion checks use the actual animation loop. Evidence: [Node output](node-results.txt), [browser metrics](results.json), SHA-256 [screenshots](screenshots.sha256), [rotation ledger](coverage.md).

## Hold and limitations

Flat floor only; turns, step onset/stop, heel-to-toe roll, upper body weight shift and sprint-specific biomechanics are approximate. Input speed (5/8.2 scene m/s) is deliberately unchanged and the visual cadence is not measured human running. No collision change, new rig asset or cross-game adoption. Browser checks use software WebGL, not hardware GPU, physical mobile or measured FPS; full root build, shared game regressions, navigation after exit handoff, release gates and production verification were not run. No branch workflow causes deployment: 25 exact-main definitions inspected; only the PR-scoped graphics-live workflow matches the changed floor path, and it is read-only validation. Main Cloudflare and Azure deployment runs failed at the examined SHA; monitor success is not proof of full live map boot. Current Don branch unchanged; separate narration work and 201 missing recordings remain. Orbital-light #554 exact hosted head completed license/math and paired offline WebGL, but existing SimKit count assertion failed; no integration or release authorization.
