# Shared 3D practice input verification · 2026-12-28

Owner: independent SimKit QA. Roster rotation: ATC, following airplane preflight (#394). Base: school/simulation-laboratory-rooms-20261226 at 194eb8022aa24a0db9316f13481be3345e9e14d1. Hold for integration review. The ATC placement room shares the canvas controller with other rooms. Check the retained room directly, even if another workshop replaces its menu entry. The occupied-zone defect (#403) remains separate.

## Reproduction and change

Pick a movable model with pointer 1. Move pointer 2 over the canvas, press and release it, then continue dragging pointer 1. The original controller moved the model with the foreign pointer and let its release end the first gesture. It also continued interrupted drags after loss of capture, window blur and hidden-page events. Camera rotation had the same ownership gap.

The first active canvas pointer now owns the gesture. Its release, cancellation or capture loss ends it. Reset, blur, page hiding and WebGL loss discard stale drag and held inputs. No changes to object geometry, completion tolerances, curriculum, feeds, accounts, storage, telemetry or scoring rules. Graphics restoration is still outstanding (#394).

## Evidence matrix

| Scope | Reference and applicability | Test and outcome | Limits and next gate |
| --- | --- | --- | --- |
| ATC placement and 11 more movable scenarios, shared canvas | [W3C Pointer Events 3, 30 June 2026](https://www.w3.org/TR/2026/REC-pointerevents3-20260630/), pointerId, pointer capture and lostpointercapture. W3C permissive document license. Native browser API, no library added. | practice3d.js, school-simulators/practice-pointer.test.mjs. Original 40/136 passed. Candidate 136/136 twice with identical summaries. | Partial implementation evidence. Verify native capture, cancel, blur, multitouch, reset and loss of graphics on desktop and phone. |
| Protocol 3 and 7, reproducibility and evidence | Local input order and goal state only. No distributed messages or claim of HLA, DIS, DDS or formal VV&A compliance. | 32 scenarios structurally validated per replay. Synthetic ray hits in 12 draggable scenarios. Zero task credit from these gestures. The three ordinary ATC placements also complete via core logic. | No actual rendering, hardware or independent physics reference involved. No performance or device uncertainty bounds available. |
| Protocol 8, performance and context recovery | Browser input events only. | Controller body parsed without imports in V8. | Frame times, memory, WebGL recovery, physical audio, keyboard and accessibility pending. Protocols 1, 2, 4, 5 and 6 are outside this input-only change. |

Run `node --test school-simulators/practice-pointer.test.mjs` on a full checkout. The test reads local trusted repository files and executes isolated event bindings with synthetic pointer IDs, ray targets and DOM stubs. This pass executed the replay function in V8, without the Node test runner or real DOM. The orbit angle tolerance of 1e-9 radians checks floating-point arithmetic only. A successful controller replay does not establish end-to-end scene behavior.

Before integration run the Node test, offline preview build, actual browser and device checks, and all repository gates. Check reset mid-drag and after context loss, no inadvertent task progress, keyboard operation, native pointer capture and mobile camera controls. Baseline school QA run 52068503543 failed. Do not merge or deploy. No simulator qualification implied.
