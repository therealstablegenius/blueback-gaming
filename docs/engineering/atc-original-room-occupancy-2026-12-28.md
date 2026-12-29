# ATC tabletop practice room — occupied zones · December 28, 2026

Base `194eb8022aa24a0db9316f13481be3345e9e14d1`. This hold applies only to the original action room at `/simulation-lab/practice3d.html?lab=atc`, which the school package already lists. [Issue #403](https://github.com/therealstablegenius/blueback-gaming/issues/403) describes the occupied-zone reproduction. Separate traffic workshop, cached-navigation repair, aviation replays and formal assessments are outside this patch.

The original room accepts placement at a marked zone already occupied by a second model. It also permits a direct or swept move through a token already placed. The reserve introduces one opt-in scene rule. At confirmation, reject a zone if another aircraft model lies within 1.5 horizontal scene units of its center. While moving an unlockable token, reject a swept straight drag or direction step through an already placed model's 1.5-unit disc. Failed movement preserves position and distance. Repeated blocked moves against the same model count once until a clear move. Movement of unplaced models, altitude separation, contact physics and arrival trajectories have no real-aircraft interpretation. No field calibration, device performance measure, feeds, transmissions or clearance authority.

| Requirement | Before | Reserve evidence |
| --- | --- | --- |
| Confirm occupied target | Accepted | Blocked, goal and event history unchanged |
| Drag endpoints and sweep around placed token | Accepted with zero contacts | Blocked before position/distance mutation |
| Direction control and repeated blocked samples | Accepted | Same guard, 2 contact episodes for the scripted run |
| Complete a clear run and export | Three placements | Clear run completes with zero contact, recovery run 3 placements and 2 local contact events |
| Preserve other room behavior | Baseline | 32 spec validators, single exact opt-in, existing moot-court placement check |

Reproduce with `node institute/test/practice3d-atc-occupancy.test.mjs`. Ran the actual core and specs in V8 on disposable state. Test source baseline failed the occupied-placement guard, reserve passed the scenarios above. This is independent code verification of the model's explicit assumptions. [NASA-STD-7009B](https://standards.nasa.gov/standard/NASA/NASA-STD-7009), document date March 5, 2024, is publicly accessible and was reviewed for intended use, acceptance criteria and evidence traceability. Applied only as research guidance. No conformance, library adoption or certification claim. Aviation and rendering standards are not implemented in this focused tabletop change.

The original isolated school workflow [52068503539](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52068503539) passed its browser/build checks at the parent SHA. Shared integration [52068503543](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52068503543) stopped at the Azure test command with a duplicate declaration and missing modules. No fresh browser or physical-device results here. Touch, keyboard, WebGL context-loss recovery, offline bundle and audio checks remain pending for the reserve. Retain the separate lifecycle work and verify these gates before considering the school-only deploy workflow. School deploy is gated to its exact branch. This branch stays in reserve.
