# THE DON — Sable Kit relief relay checkpoint
December 27, 2026 · **Reserve only — no release or deployment**

## Equipment improvement

Promote the existing original Sable Kit support pack from inspection-only art
to an optional selectable utility in authored relief-relay episodes 2 and 6,
in both The Don and companion roles. A damaged but still-operating fictional
beacon within five arena units may receive up to 24 game integrity points per
use, capped at its existing maximum of 100. Two charges per attempt, 18
simulation seconds between successful activations. A failed, full, distant,
incompatible, paused or depleted state cannot spend a charge. The existing
mission clock, victory thresholds, characters, other equipment, score and
extraction rules remain unchanged; only the beacon's game integrity and the
equipment inventory/receipt can change on a successful activation. The
terminal result reports actual restoration, not speculative damage prevention.
This is an abstract fictional game mechanic, not real infrastructure repair,
electronic access, weapon equipment or an operational procedure.

Reuses the canonical loadout, chapter compatibility, role-specific/episode
pins, search, comparison, campaign review, live HUD, generic activation
animation, V/touch/standard-controller activation routes and terminal receipt.
All nine chapters remain selectable; a saved Sable preference is kept when
incompatible. No character/facial/dialogue/narration, terrain, map, physics,
shared input, other game or account/payment/ledger source changes.

## Asset budget

The original ceramic relief-pack model is unchanged: 404 detailed / 152
reduced triangles, 15 / 9 meshes, a 62.4% triangle reduction. These are
native Three.js geometry measurements, not new WebGL draw calls or hardware
frame rates. The two LODs retain identical animated gem poses and the
two-sided PBR artwork; no new geometry, external textures, models, downloads,
render loops, WebGL contexts or dependencies. Main runtime changes total
+3,161 source bytes (sum of two modules) / +657 deterministic gzip bytes.
Sable's existing activation model is now reachable through the normal
mission renderer. Catalog remains 58 inspectable items, 12 domains:
33 playable vehicle operations, 20 selectable utilities, 2 standard-issue
displays, 3 inspection-only concepts (Veil Vest, Dune Mask, Lightbridge).
Chapter-fit totals are 18 in episodes 1–8 and 17 in episode 9.

## Executed verification

- Native Node 24.24.0 from a sparse exact Git checkout: parent **237/237**;
  candidate **241/241** scoped tests passed (4 new groups, 0 skipped).
  Three.js r170 6bc781491ae24ffd29ee22c8f019cdb67c2c61b7 and shared input
  4b86115c18a3ec456b8ac33fc3445f1d6ce1d881 staged from this branch's existing
  Git blobs for test imports only; not committed or republished.
- All 18 role/chapter contexts: eligibility, range boundary, charge and
  cooldown, pause/retry, full/down rejection, capped repair, immutable HUD
  view, exact receipt and no unintended actor, mission or score mutation.
  Four independent native gameplay cases (both roles × episodes 2/6) use
  the actual deterministic game step and movement until the authored
  simulation produces genuine beacon damage, then check restoration without
  mission-clock or score changes. No manually induced damage in those four.
- Actual DOM-event-handler fixture checks role/episode loadout, model opener,
  chapter-fit warning, action/accessible label, charge readiness and HUD.
  All 360 role/chapter/utility pin and launch combinations, comparison,
  inventory/debrief, 58 previews' camera/LOD geometry, fleet controls and
  existing campaign/core regressions pass. DOM fixture is not a browser.
- Three new Sable native cases were also run against exact parent arsenal.js:
  0/3 passed as expected; all pass on candidate. An initial candidate
  reported one stale model-readiness expectation; updated that assertion
  without weakening its art tests, then reran the full suite successfully.
- JS syntax, Python AST checks for 5 changed/added browser scripts,
  and git diff whitespace checks passed. Added a targeted three-input
  Playwright regression using genuine game-clock damage and the existing
  preview. Attempted actual Chromium startup; exit 127 because
  /usr/lib/chromium/chromium is missing. No browser page reached, so
  desktop/touch/synthetic controller behavior, renderer pixel evidence,
  and WebGL/FPS are NOT newly verified. Physical hardware, full nine-episode
  browser completion, integrated realism build, and repository release
  gates remain unexecuted.

Reproduce in a full checkout with shared shipped Three.js/input served from
public/casino-floor (test fixtures must not be committed):

    node --test --test-concurrency=1 the-don-tests/*.test.mjs
    node --check public/the-don/arsenal.js
    node --check public/the-don/arsenal-ui.js
    THE_DON_BASE_URL=http://127.0.0.1:8784/the-don/index.html python the-don-tests/arsenal_sable_kit_browser.py
    THE_DON_BASE_URL=http://127.0.0.1:8784/the-don/index.html THE_DON_MODEL_ID=sable-kit python the-don-tests/arsenal_model_browser.py

## Branch coordination

Feature parent 18610c033c1cabc75abcbfd471a02b487bbb1105;
main inspected 7ae8e8b5601933ab1192ef6d48cbd24742d3c2d6 and foundation
b18c3d7caa3b27059e15eb212aaa05865f8f714d. The campaign Git blob
b1d38e5d38679508a349b490212c0e98b0d7f39b is identical on all three.
The feature parent is 111 commits ahead and 36 behind foundation; existing
draft PR #266 is not mergeable. Reviewed main's shared input, PBR/aviation
vehicle, land dynamics, marine, terrain and graphics-quality interfaces;
retain existing fictional game-space renderer and controller path rather
than importing other games or real geography. Production's independent
character/iris/narration advancements remain untouched; do not integrate
or overwrite them through this milestone.

Six feature workflow files and 24 main workflow trigger definitions inspected
at those refs. The declared production push workflows are restricted to main
(Azure build also matches azure-**); voice to voices, release validation to
the-don-release, and path-specific PR jobs concern other subsystems.
No declared production trigger matches the-don-arsenal. Existing draft PR
is coordination only. No main/production push, merge, publish, direct Worker
upload, deployment, external asset import or workflow dispatch authorized.

Next: rerun the targeted and catalog/model browser tests in an executable
browser, then coordinate a separate reserve integration with the realism
worker before any release-gate consideration.
