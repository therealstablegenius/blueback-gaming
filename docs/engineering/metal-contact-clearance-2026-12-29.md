# Decorative metalwork — support clearance · 2026-12-29
**Reserve only.** Exact stacked parent #379 `8c8441b4faea5c7ea3d80471171ac572a22c6728` (school release base `194eb8022aa24a0db9316f13481be3345e9e14d1`). Latest main `0de1b22e08a82f660b7c8807d7bea73c56a80009`; CDL roster `ed32a26704756eaf04a8c0181f5171a1bb3039cf`. #513 wind exact scoped QA independently passed 58/58 targeted and 121/121 school/Institute, isolated preview, desktop/mobile virtual latch/fault/recovery; [run 52482673349](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52482673349). #513's matrix names blacksmith as next oldest public specialist. Four adult-only tracks remain held. Next eligible construction.
 
## Requirement / physical model
Independent specialist reproduced present source support overlap in all three box axes, despite a positive sample face gap. Original sample body width .90, fixed center −.55, receiver center .35+gap, gap range 0–.8, original .6 virtual m/s fixed-step carriage. Original lower fixed support .98, upper .96, moving .96. For aligned supports, planar clearance = body width + gap − (fixed width + moving width)/2. Correct all three widths to .86, shared source width and center, clearance = .04+gap throughout approach/retraction. Both materials, original round decorative motif, bevel dimensions and centers, rail scene, anvil, controls, instruction, original thermal state and action/replay/record are unchanged. Shared mesh factory constructs the actual rendered bodies and three supports; no new third-party assets, no hot metal, weapon mechanics or real operating dimensions. No extra per-frame geometry, allocations or solver work. This isolates lateral cross-carriage overlap; it does not claim no intended stacked/rail attachment intersections, real structural strength, collision solver or measured real dimensions.

| Exact source input | Parent lower / upper clearance (invented scene m) | Candidate lower / upper | Model transfer |
|---|---|---|---|
| step 75, gap .05 | −.02 / −.01 (intersections) | +.09 / +.09 | 0 |
| step 80, face contact | −.07 / −.06 (intersections) | +.04 / +.04 | 0 |
| all 8,001 gap poses | negative close to contact | min +.04 | original fixed tick state |

Spatial contract uses existing Three.js 0.170.0 dependency (repo pin); public [Box3 docs](https://threejs.org/docs/pages/Box3.html) world-space bounds, [MIT upstream license](https://github.com/mrdoob/three.js/blob/dev/LICENSE), no version upgrade or copied code. Current r170 official tag retrieval unverified; exact runtime behavior verified only by test gate, not documentation conformance. AABB valid for these aligned box supports; beveled sample face gap checked to 1e−6 scene m tolerance in tests. Numerical check independent of native geometry: max double-precision face gap error 1.388e−16, not real accuracy.
 
## Verification and evidence
[Exact V8 evidence](evidence/metal-contact-clearance-20261229/results.json): 16/16 synchronous callbacks (9 original cold-prop, 6 supplemental unchanged, 1 new pure layout), 19,771 assertions inclusive of constructor-recording stub. Geometry-only 3 native tests not executed locally: execution environment handshake failed. Stub confirms support dimensions/positions from exact factory, not actual Three or WebGL. Independent agent separately ran exact simulation model and extracted prior boxes. New test exercises actual Three.r170 transformed bounds at all 17 slider marks, 160 approach/retraction ticks plus 80 fault retract ticks. No thermal source changed. Run `node --test school-simulators/metal-contact-rig.test.mjs school-simulators/metal-room.test.mjs school-simulators/metalwork.test.mjs school-simulators/immersive.test.mjs`; exact PR-only isolated QA also runs school/Institute suite and builds local preview. Paired browser packages differ only in contact-room runtime (parent exact metal-room.js; added unreferenced factory file in baseline). Loopback only; inspection callback injected in test delivery, no application global. Actual desktop 1280×800 keyboard and mobile 390×844 touch/reduced-motion, DPR1 SwiftShader; slider .05 and contact snapshots, exact world-space bounds, completed/fault exports, context-loss reload, 60 idle/active rAF intervals p50/p95/p99 with 12 warmup. Test prepared, execution pending at commit. No physical-device, sound listening, screen-reader, full shared build or matched industry performance claims. Supplemental plate equalization unchanged; independent review identified its stale readout vs live color/export mismatch — separate future issue, not bundled.
 
## Dated industry quality scorecard
Released PC [Blacksmith Master](https://store.steampowered.com/app/2292800/Blacksmith_Master/), publisher Hooded Horse, released Nov 19 2026, publicly describes broad nonweapon crafting and store/resource management. Compare only documented breadth; no purchase or copying, no equivalent hardware settings or demo execution. This is a fictional classroom contact model, not a commercial shop game. 0 absent, 1 basic, 2 limited demonstrated, 3 broad independently comparable, 4 physically calibrated; U unverified, B below published breadth, C/O only with matched evidence (none).
 
| Dimension | Prior → candidate | Industry | Basis |
|---|---|---|---|
| Material and photorealism | 1→1 | U | unchanged stylized PBR materials |
| Geometry and scale | 2→2 | U | corrected measured model clearance; no real calibration |
| Lighting/reflection/shadows | 1→1 | U | unchanged direct/hemisphere lighting |
| Characters/animation | U→U | U | no characters; same carriage movement |
| Camera/effects and cinematic staging | 1→1 | U | same overview/detail |
| Gameplay depth/feel | 2→2 | B | measured contact fidelity only; commercial broad management absent |
| Input latency | U→U | U | actual hardware not measured |
| UI/navigation/onboarding/accessibility | 2→2 | U | same physical controls and text; scoped emulation pending |
| Frame timing/load/memory | U→U | U | browser sampling prepared; no native hardware, GC, load or input-to-photon |
| Audio | U→U | U | no actual listening |
| Save/recovery/reliability | 2→2 | U | local evidence, unchanged training scope; native/browser pending |
| Network/multiplayer | U→U | U | local offline school exercise |
| Map/casino | N/A | N/A | fictional classroom, no wagering |
| Regression safety | 2→2 | U | exact focused numerical checks; native and shared full release gates pending |

[Active NASA-STD-7009 B Change 1, document date 2024-03-05](https://standards.nasa.gov/standard/nasa/nasa-std-7009) research reference for explicit acceptance criteria and model traceability, no NASA approval/conformance, no additional protocol/library claims. Eight-domain 27-workforce checkpoint in [coverage matrix](simulation-standards-coverage-20261229-0248-metalwork.json); prior 139 source/alias portfolio inventory carried, not a current verified live count. No new route. Candidate world opt-ins KC3D and Howard Mall not integrated; ordinary gameplay untouched. Direct public homepage retrieval failed this pass, not proof of outage. Current main Cloudflare workflow 52480661873 succeeded, Azure 52480661885 failed; school release prior 52068503543 failed. Scope gate does not satisfy full graphics/normal game/device requirements.
 
## Freeze
Compared current main to prior exact workflow audit `958da5fbdb6e71c58cf9a2c241d584d047e04043` (2 new commits / 2 files, no workflow changes); school exact base to #379 (2 commits / 45 files, no workflow changes). Prior complete main+school workflow audit in #506, production pushes main/Azure/exact school ref only. New workflow only `pull_request` on exact parent reserve and head/path guard, read-only credentials, no publish/secret/deploy. No production worker, main or school release ref changes; draft stack only. Actual-device and full release gates held. 
