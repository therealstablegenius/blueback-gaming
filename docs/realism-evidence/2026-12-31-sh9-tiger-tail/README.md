# Slaughterhouse 9 — original connected tiger tail
**December 31, 2026 · HOLD / reserve only.** Exact parent `d70bd5115699dd1712daf3fb57a2eb9880c6cde5` (#673 Crow tail); no map expansion, shared engine change, production write or rollout.

## Scope, evidence and provenance
The fictional cave Tiger in Acts 3, 5, 6, 7 and 8 had two straight capped cylinders with a 72.13° elbow and a disproportionately blunt distal segment. The candidate replaces only those two decorative tail pieces with a tapered, curved original eight-sided, twelve-segment surface sharing all seam coordinates and closed ends. It uses the title's existing Three r170 module, Phong palette and torso vertex-colour batch. The root and tip center positions, original creature scale, all other geometry, pose equations, game rules, controls, shared cave geometry, georeferenced layout, release schedule, save/audio code and dependencies are unchanged. The Smithsonian National Zoo [tiger fact sheet](https://nationalzoo.si.edu/animals/tiger) was consulted for general stripe/coat appearance, not as a model or texture source. No source image, mesh, code or texture was copied or redistributed. Original stylized fictional model, model units (not validated real animal dimensions); no PBR or complete zoological anatomy claim.

| Measured comparison | Exact parent | Candidate |
|---|---:|---:|
| Edge-connected tail surface components | 2 | 1 |
| Largest centerline direction change | 72.134° (single elbow) | 22.612° (neighbor segment samples) |
| Tail root/radius | 0, .94, -.59 / .072 | unchanged |
| Tail tip/radius | .25, .81, -1.87 / .063 | same center / .036 |
| Base ring points inside torso | not sampled | 8/8 |
| Tail triangles | 64 | 208 |
| Complete tiger triangles | 1,744 | 1,888 |
| Tiger rendered draw calls | 7 | 7 |
| New external texture bytes | 0 | 0 |

The candidate has no degenerate triangles or unmatched/inconsistently wound edges in its welded tail surface. All 1,680 non-tail Tiger triangles retained exactly; all original Crow, Walker and Goat triangle and pose tuples retained. 288 paired poses (72/species) and 5,760 paired actual cave status snapshots (720/act across 8 encounters) identical; 192 renderer-callback tests (not frame-rate measurements). Identical camera and deterministic seed, no map or world coordinates changed. Same low-poly geometry in existing mobile/desktop tiers; +144 rendered triangles per visible tiger, no added draw calls or external assets; no new quality-tier implementation. The stylized body stripes and gait remain unchanged, and the tail still travels with the torso rather than articulating independently.

## Automated and actual browser verification
- `native-test.mjs` passed on pinned Three r170; baseline-only negative control deliberately fails at 64 vs 208 tail triangles. Initial test incorrectly counted vertex- rather than edge-connected surfaces; changed the connectivity definition and reran, then verified the negative control. See raw results and negative log.
- Existing `node --test test-slaughterhouse9.mjs`: 5/5 (release schedule, question bank, act I run, existing map-pin round-trip, entity packs). First attempt was missing a sparse-checkout source file; expanded only checkout of that existing source and reran successfully. No map files changed.
- Four actual local Chromium 158.0.8127.0 software-WebGL2 sessions: exact parent and candidate at 1280×800 desktop keyboard and 390×844 emulated touch. Existing Act III fight module: move to right lane, first Tiger contact, action advances 1/7, return center lane, force actual WebGL context loss/recovery with identical status, no page/request/HTTP errors. Four portraits and four gameplay captures reviewed. Initial portrait mobile camera clipped the model; final fixture uses same wider 52-degree portrait field of view for both variants and all four sessions rerun. Actual encounter forward camera occludes much of the tail; paired rear portraits show the changed surface.
- Measured actual portrait calls/triangles 7 / 1,744 → 7 / 1,888 on both profiles. Encounter desktop 62 / 13,296 → 62 / 13,440; touch 60 / 13,232 → 60 / 13,376. No hardware frame-time, physical phone, full-game shell, all nine wins, audio playback, full CI/build or live map boot claims.

| Profile | Parent portrait | Candidate portrait | Parent Act III | Candidate Act III |
|---|---|---|---|---|
| Desktop | [Before](desktop-baseline-portrait.png) | [After](desktop-candidate-portrait.png) | [Before](desktop-baseline-fight.png) | [After](desktop-candidate-fight.png) |
| Emulated touch | [Before](touch-baseline-portrait.png) | [After](touch-candidate-portrait.png) | [Before](touch-baseline-fight.png) | [After](touch-candidate-fight.png) |

## Reproduce
With Node 24, Python Playwright and a working Chromium executable (software rendering supported), from the exact candidate:
```sh
bash docs/realism-evidence/2026-12-31-sh9-tiger-tail/prepare-fixtures.sh /tmp/sh9-tiger-tail
cd /tmp/sh9-tiger-tail
node native-test.mjs > native-results.json
SH9_CHROMIUM=/path/to/chromium python browser-test.py
```
Pinned blobs: parent infected `d82f52f08a284fea1df5c0d9a19eca27fc977e83`, candidate `99a20854f7c79a690b25c7388dff43dcc5afbd86`, unchanged fight `dd7416aad61efbc36199125c1eaeab87207a4ded`, cave `d9a843c97a08047b6998aa1ebbb929b144c9d5df`, existing Three `6bc781491ae24ffd29ee22c8f019cdb67c2c61b7` (SHA256 ce1fa418de16a19495a9f72495580e3015d7745c296d3ce0485897f902ddedfb).
[Native results](native-results.json) · [Browser results](browser-results.json) · [Title tests](title-tests.log) · [Negative control](negative-native.log).

## Freeze
Inspected main `9370347818cb25626e27bdc4d5f7c46e62cb0c01`, current lobby, universe, routes, AXIOM pipeline and asset manifest, main and parent workflow triggers. Current main Worker deploy is explicitly dispatch-only and Azure pushes restricted to main/azure branches; parent Worker push targets main only. Candidate branch matches no production push trigger. Main's observed push workflow was Azure failure; no new Worker run associated with this exact push returned. Read-only GETs: /health, /kc-3d, /truth-ave, /slaughterhouse9, /the-don all HTTP 200 (not playable production verification). Existing #441 quadruped cave-kit, #353 estate and #673 Crow reserve preserved; this exact child only changes Tiger after #673. No main merge, dispatch, rollback, geographic acquisition, new geographic runtime, or production release. No release authorization inferred. HOLD.
