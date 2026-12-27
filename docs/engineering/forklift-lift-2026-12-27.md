# Forklift pallet transfer · December 27, 2026

School base 194eb8022aa24a0db9316f13481be3345e9e14d1. Main inspected at 197af95505d4ce03dbb482688b8a12bc87582d01. The read-only public forklift HTML request returned HTTP 200. This reserve exercise opens through **Pallet lift exercise** in the existing forklift room. The original room remains the default. CDL, yard and rotorcraft reserve PRs were checked for overlap. The prior CDL pass concluded with PRs #294–296, so the next work item moved to a previously unworked equipment room.

## Functional change and model assumptions

The original workshop uses a static mast and attaches the pallet to vehicle center. The new room moves the fork carriage and binds the load to the rotated fork pose. Pickup requires fork center within 0.42 model m, pickup height within 0.025 m, and runner alignment within the approximate 12.7° gate in either aisle direction. The geometric offsets were chosen against the existing original Blueback mesh in the model's local coordinates, with the fork center 1.38 m forward and the lower stop at 0.18 m. The 0.50–0.85 m travel band, 1.12 m upper stop, and input-sized increments are fictional constraints. A deposited pallet remains on the floor when the vehicle moves away. Positioning uses existing discrete controls and point obstacle checks. Tire contact, load balance, swept collision, hydraulic forces, and physical equipment tolerances are unverified. Original procedural meshes and existing pinned Three.js; no new third-party material. Local practice export only.

## Verification

From an exact school checkout and the candidate checkout with the pinned Three.js dependency, build the school preview using the existing dependency walker. For the narrow local browser replay, stage baseline/ and candidate/ with axiom0-casino/floor/ assets and the pinned three.module.js. Run the provided Python Playwright browser script with CHROMIUM_EXECUTABLE set to the installed Chromium path. Use `node --test school-simulators/forklift-lift.test.mjs school-simulators/immersive.test.mjs` from the candidate. The browser script traverses the normal forklift entry, rejects early pickup and elevated deposit, raises the 3D carriage, deposits, parks and checks export and reset using UI controls.

- 41/41 Node cases, including three new geometric/interlock cases and three identical whole-route replays inside the end-to-end test.
- Complete WebGL route on Chromium 158 with keyboard buttons and touch emulation. Touch run used reduced-motion preference. No overflow, page errors, or external requests. With WebGL disabled, actions are unavailable. Context restoration, assistive technology, actual listening, long sessions and real phones remain unverified.
- AMD EPYC 9V74 virtual host, ANGLE Vulkan SwiftShader software, DPR 1. Idle browser rAF (45 samples per scene and profile) p50/p95/p99 milliseconds. 1280×800 baseline 16.7/16.8/116.7, exercise 16.7/16.7/16.8. 390×844 emulation baseline 16.7/16.7/16.7, exercise 16.7/33.4/49.9. Short sequential samples are sensitive to scheduling. Desktop tail moved in one sample set and the mobile tail worsened. No general performance win or device FPS inferred. Map fidelity is inapplicable to this fictional interior.
- [Before/after images and raw evidence](evidence/forklift-lift-20261227/).

## Benchmark scorecard

Scale 0 absent, 1 schematic, 2 functional under tested conditions, 3 polished and repeatably verified, 4 demonstrated parity on the same method, 5 measured lead. U unverified. Documentation comparisons to Aerosoft’s released PC **Forklift Simulator** and professional reference Simlog. No paid access or head-to-head testing.

| Dimension | Original → exercise | Industry status |
|---|---:|---|
| Materials, scale, surroundings, lighting, reflections, camera | 1 → 1 | Visual parity U. Procedural scene, simple lighting and orbit camera. |
| Equipment animation, mechanics, progression and gameplay breadth | 1 → 2 | Below documented scope. Aerosoft offers four equipment types, inspection, varied cargo and career; Simlog describes 15 modules and diagnostic tooling. |
| Desktop and mobile controls, onboarding, UI | 1 → 2 | Comparability U. Actual software browser buttons worked; tactile fidelity and input-to-photon latency U. |
| Frame pacing, loads, memory and stability | U | Industry U. Internal samples above. No real GPU, network or memory profile. |
| Accessibility, sound, saved progress, recovery, network/multiplayer | U | Industry U. Local export/reset and safe no-WebGL tested. |

[Publisher product details](https://www.aerosoft.com/en/shop/games/truck-traffic/4331/forklift-simulator) · [Simlog training reference](https://www.simlog.com/product/forklift-personal-simulator/) · [ASME V&V 10 2019 (R2025)](https://www.asme.org/codes-standards/find-codes-standards/standard-for-verification-and-validation-in-computational-solid-mechanics/2019). ASME is a terminology/reference check only. No standard text or library was imported. No conformance claimed.

The school release branch has a prior isolated deploy success and failed full school QA at the same commit. The exact release workflow is scoped to its school release ref. Latest full platform graphics failures on nearby drafts stem from the unchanged duplicate aerospace wx declaration. Full gates remain outstanding. Work is staged under the December 26 freeze. No spend.
