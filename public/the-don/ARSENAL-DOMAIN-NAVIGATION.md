# THE DON — equipment locker domain navigation (reserve, 2026-12-26)

## Player-facing improvement

The original 58-entry, 12-domain equipment locker has enough actions that
moving through it one control at a time is cumbersome on a controller.
While the locker is open, a fresh standard-layout LB/RB edge now
focuses the first enabled action in the previous/next visible domain.
From outside the result list, RB goes to the first visible domain and LB
to the last. The order wraps. A single matching domain remains navigable;
empty results and closed lockers do not intercept shoulder commands.
The controller hint explains the shortcut only when results are visible.

The jump uses the actual visible, enabled controls, including current
readiness, domain and text filters. It never activates equipment or a
vehicle link, changes a selection, or starts a 3D preview. A shoulder
edge takes precedence over A and opposing shoulders cancel. B retains
top priority. The existing neutral/reconnect/scope handshake and the
standard D-pad, A, keyboard, touch and X utility interaction are retained.
Preview, atlas, other campaign screens and live gameplay are not given
this shortcut. No additional animation loop, mesh, texture, storage key,
asset imports, inventory changes, or mission mechanic.

The 58 existing original assets remain unchanged: 33 separate playable
vehicle operations, 18 selectable utilities, two standard-issue displays,
and five inspection-only models. No new equipment or real operational
capability is implied.

## Verification

Exact feature parent: 481af7da36efcdfdd5c7185863a2c10e01857c09.
100 selected runtime, test and documentation files matched the parent's
Git blob hashes before edits, including the campaign and map; only the
menu-pad module and its two regression files differ in the test fixture.
The shared Three.js r170 module matched repository blob
6bc781491ae24ffd29ee22c8f019cdb67c2c61b7, shared game-input matched
4b86115c18a3ec456b8ac33fc3445f1d6ce1d881, and the narration
manifest matched ae28a6b2c840d012136b4e8aba67401144e884ed.
The previous milestone's actual full-catalog render sweep is not a new
browser sweep in this milestone.

- Node 24.24.0: exact parent **197/197** native tests. New focused
  regression against parent fails as expected (**2 pass, 1 fail**); final
  candidate **198/198** native tests, no failures/skips. New test covers
  hidden, disabled and inert domains, wrap, one/zero visible groups,
  fresh edges, simultaneous A and shoulder edges, back priority and
  separate inspection scope. Existing catalog, PBR/LOD, inventory,
  role/chapter and vehicle tests all pass.
- JS syntax and Python compilation passed.
- Runtime source delta: +1,212 bytes; no new binary assets and no geometry
  change. Group building occurs only on fresh shoulder edges. This is
  navigation efficiency, not a measured rendering/FPS improvement.

- Actual loopback Chromium 158.0.8127.0 / Playwright software WebGL:
  **2/2** cases, desktop 1366×768 (Don episode 9, Bridge Guard:
  116 rendered reduced triangles) and touch-emulated portrait 390×844
  (ally episode 4, Caretaker: 120 rendered reduced triangles).
  Synthetic standard-layout controller successfully selected role/chapter,
  equipped utility, rotated and toggled original PBR preview, moved across
  all-domain/filtered result controls, wrapped, rejected repeats and
  opposing shoulders/A, ignored shoulders on empty results and in the
  preview, restored focus on back, handled disconnect/neutral, launched
  the correct episode with the chosen utility and used X in-game.
  Both reported zero page errors. Browser initially could not start via
  the broken system Chromium wrapper; the completed runs used the
  available actual Chromium binary. Portrait emulation and synthetic
  controller are not physical-device tests. No frame-time, GPU thermal,
  real handset/controller, assistive technology or full portfolio build
  claims.

## Coordination and release freeze

Read main 1311fb41a9ef6afb390237bdf2ec875063a9bba3 (AXIOM graphics
pipeline, aerospace models/kernel, civil NPC scenery, ocean rendering,
vehicle physics, terrain and shared game-input). Reused the existing
standard Gamepad edge/neutral contract instead of importing new systems.
Read production foundation 3c733e5f91278e55f8f64594b7575380b902d237;
its newer character rig and recorded narration remain independent.
The feature parent is 92 commits ahead and 33 behind the foundation.
The integration requires careful reconciliation of overlapping game shells
and realism/narration work; the feature branch still lacks installed
recorded narration. No full release gate or nine-episode browser
playthrough is claimed.

Checked all six feature workflows and 23 main workflow definitions.
No declared production push trigger matches the-don-arsenal; production
push paths match main, Azure also matches azure-**, voice recording
matches voices, and the Don validation workflow matches the-don-release.
Existing draft PR #266 targets the production foundation. No production
or main modifications, merges, deployment, workflow dispatch, live/gallery
publication, character, facial, dialogue, maps, account, ledger, payments
or unrelated game changes.

Next: reconcile the two lines of development only on an authorized
isolated integration branch, rerun the release gate there, then measure
physical handset/controller behavior and actual GPU frame times before
seeking a game-specific deployment instruction.
