# Black Salt trilogy — steering grip contact (2026-12-26 CST)

**Candidate only — release HOLD.** The same original noir RV cab appears in all three games. Its steering wheel turned with driving input while the two floating procedural hands merely bobbed vertically. Correct the palm/rim contact and sleeve orientation without introducing a competing vehicle model or changing the game simulation.

## Baseline and scope

- Parent: `c1bdf4d7326f404109bbac7c988d2b9ca3b8c56f`. The initial inspected main was `8627654b2210f5323399d3616c0b9763f94c8a0f`; subsequent main changes were Institute-only.
- Isolated branch: `realism/black-salt-steering-grip-20261226-0147`.
- Only runtime edit: `axiom0-casino/floor/black-salt.js`. Existing shared `noir-models.js` and AXIOM pipeline unchanged. Prior Black Salt graphics / soybean field branches reviewed; no overlapping PR found.
- Existing cab torus radius 0.23 m, tube radius 0.017 m; neutral grips around 9 and 3. Actual wheel quaternion provides the hand pose; fixed-length 0.365787 m sleeves aim toward the original authored elbow reference. Original cab, hands, materials, wheel movement, narrative roles, hidden-hand behavior, inputs, accessibility, camera consent, state, persistence, lighting and audio retained. This is visual contact only, not a full-body rig or a vehicle physics change.
- Lawful general positional reference: [California DMV, steering/hand positioning](https://www.dmv.ca.gov/portal/handbook/california-driver-handbook/). No reference text, media, external model, or texture copied. Original Blueback geometry reused; no claim of make/model accuracy or physical driving instruction. See [asset provenance](asset-provenance.json).

## Measured before/after

From actual source meshes, sweeping 141 angles (-0.7 to +0.7 rad inclusive) for both hands. Signed gap is minimum signed distance of the palm vertices to the analytical torus; negative means overlap, not exact skin contact.

| Measure | Before | After |
|---|---:|---:|
| Palm samples separated by >1 mm | 200/282 | 0/282 |
| Maximum signed palm/rim gap | +104.376 mm | -6.625 mm |
| Minimum signed palm/rim gap | -15.321 mm | -6.625 mm |
| Max wheel-local grip displacement | 246.121 mm | 0 mm (rounded to micron) |
| Max relative orientation drift | 0.510432 rad | 0 rad |
| Sleeve length and cuff-gap error | 0 mm | 0 mm |
| Max sleeve-end displacement from old elbow reference | 0 mm | 190.297 mm |
| Original cab mesh count / triangles | 66 / 3,542 | 66 / 3,542 |

No additional mesh, texture, material, LOD, or draw-call budget. Original quality selection retained. Sleeve end moves rather than solving a full shoulder/elbow chain; low-poly palms still intersect the rim by 6.625 mm and no individual finger or soft-tissue IK is introduced.

## Actual controlled before/after browser frames

Chromium 158.0.8127.0, WebGL2 SwiftShader, Three r170. Actual source-page desktop 900×650 and emulated touch 390×650 low tier; reduced motion. Local scoped snapshots, `kit=off` procedural character path, blocked external requests, audio muted and camera never activated. Manual RAF and held renderer/mirror during intermediate navigation; final render restored at matched driver viewpoints. Pointer lock request stubbed; not a physical pointer-lock test. Images are actual rendered canvas exports, not illustrations; UI overlay omitted for matched camera comparison.

| Game / device | Before | After | Draw calls / triangles (both revisions) |
|---|---|---|---:|
| Part 1 desktop | [Before](baseline-part1-desktop.jpg) | [After](candidate-part1-desktop.jpg) | 110 / 67,370 |
| Part 1 touch | [Before](baseline-part1-touch.jpg) | [After](candidate-part1-touch.jpg) | 70 / 28,496 |
| Part 2 desktop | [Before](baseline-part2-desktop.jpg) | [After](candidate-part2-desktop.jpg) | 165 / 101,156 |
| Part 2 touch | [Before](baseline-part2-touch.jpg) | [After](candidate-part2-touch.jpg) | 165 / 48,956 |
| Part 3 desktop | [Before](baseline-part3-desktop.jpg) | [After](candidate-part3-desktop.jpg) | 88 / 186,490 |
| Part 3 touch | [Before](baseline-part3-touch.jpg) | [After](candidate-part3-touch.jpg) | 88 / 57,070 |

12/12 controlled sessions: Part 1 resumes saved chapter 2 and advances authored dialogue until Listen; Part 2 begins and reaches the soybean narrative card; Part 3 begins, dismisses dialogue and steers via real keyboard A or CDP touch pad. Matched Part 3 motion x 1.6 → -0.1441671422, z -24.3669822746 → -29.9562034874, wheel angle 0.67782655358 rad, released input false. Sound-off control toggled (not audible verification). No page errors, warnings, failed requests or context losses. More exact details in [browser results](browser-results.json) and [log](browser.log).

## Reproduction

Check out parent and candidate as sibling directories `baseline` and `candidate`; copy the committed evidence files into a third sibling directory `evidence`. Use existing repo JS module setup. Where the source snapshot omits local Three, extract the pinned three@0.170.0 package's build/three.module.js into each floor directory (tested cache tar SHA-256 `4a608a355dcaba72e0e5383cdc814303f5b6060b43c238cdf6932dceb699238d`; tool dependency only). Use installed Playwright and a compatible Chromium executable (CHROME_PATH). Run:
```sh
node --check candidate/axiom0-casino/floor/black-salt.js
node --test evidence/grip.test.mjs
(cd baseline && node --test test-salt.mjs)
(cd candidate && node --test test-salt.mjs)
CHROME_PATH=/path/to/chromium node evidence/paired.cjs
```
The focused test has 2/2 passing groups; the existing rules have 5/5 passing groups per revision. [Geometry log](grip-tests.log), [baseline rules](baseline-rules.log), [candidate rules](candidate-rules.log). The syntax check passed.

Not run: continuous full chapters, full repository build, actual device/GPU, speaker/audio, dense-scene or frame-time benchmark, CI, asset-on humans, physical pointer lock, release. No measured FPS claim. Follow up with full seated upper-body rig and finger contact only in a separately tested compatible branch.

## Portfolio and aerospace

[Rotating ledger](coverage.md): 58 gallery door records, not 58 distinct games; new Operating Room source found. Dedicated THE DON branch unchanged; prior 29/230 approved original cues reconciled, 201 remain. No new approved recordings found in inspected branches; no competing work. Next: The Underground environment/contact baseline, avoiding ongoing Burning Spear/cave work, with older unverified games retained.

NASA GMAT R2026a is a **candidate, not imported**: [official release](https://github.com/nasa/GMAT/releases/tag/R2026a), pinned commit `08c2a2aae0b5fed077b2e7b4fda992ff54386c60`, [Apache-2.0 license](https://github.com/nasa/GMAT/blob/08c2a2aae0b5fed077b2e7b4fda992ff54386c60/License.txt), [CMake setup](https://github.com/nasa/GMAT/blob/08c2a2aae0b5fed077b2e7b4fda992ff54386c60/CMakeLists.txt). Native C++17, CMake 3.19+, wxWidgets 3.2.9 and optional language bindings are not a direct browser fit. Consider offline civilian orbit reference validation first. Exact dependency notices, redistribution/third-party terms, security and performance must be audited before integration. Prior MIT satellite.js candidate remains simpler for browser use. No external asset or source imported, no spending, no production change.
