# THE DON — cross-tab vehicle record refresh and corrupt-record guard (reserve)

Date: December 27, 2026 (America/Chicago). Exact feature parent:
`a9cf0e92d03500443fa7f6ed07e17a752b8a26dc`.
Campaign/realism head: `8a289bc50c9d0010428947852c1a44321039e3ca`.
Main recheck: `5253801060502a3194f97a8abd7324865715d670`.

## Change and guardrails

The existing hangar and completed debrief now refresh their visible scores from
authoritative local Garden storage after a relevant cross-tab storage event or
window focus/pageshow. This is a read-only update. It never retries a save,
writes from an earlier cached read, advances a live/paused course, replays an
operation, changes role/chapter/quality, or introduces a new game inventory.
An unchanged vehicle-record projection leaves the DOM and inspection alone,
even when unrelated Garden progress changes. Rebuilt lists retain focus on
the same visible craft; if a record filter removes it, focus returns to the
record filter. Pinned reference, search and sort stay intact. Completed debrief
rows and simulation snapshots stay intact. An empty-string stored value is now
treated as malformed JSON, not as an absent record; a genuinely deleted key
still reads as empty, and explicit recovery must always read valid storage.

No new model, materials, textures, graphics context, animation loop, vehicle
physics, campaign/map, character, facial, dialogue, narration, casino, ledger,
payment, account or unrelated edits. Original catalog: 58 inspectable entries
across 12 domains (33 playable vehicles, 20 utilities, 2 standard issues,
3 inspection-only concepts); nine chapters and both roles retained.

## Executed regression evidence

- 108 feature-parent scoped source/test/map/package files verified against exact
  Git blob SHAs; pinned Three.js 0.170.0
  `6bc781491ae24ffd29ee22c8f019cdb67c2c61b7` and shared game-input
  `4b86115c18a3ec456b8ac33fc3445f1d6ce1d881`.
- Node 24.24.0: exact parent **253/253** test groups; strengthened tests against
  the unmodified runtime reproduce four failing assertions (16/20 passed).
  Candidate **255/255** across 65 scoped native suites. Tests cover valid
  external changes, unrelated keys/fields and storage areas, focus restoration,
  filter removal, reference continuity, authoritative read rather than event
  payload, delete versus corruption, unchanged active simulation/debrief rows,
  and zero observer writes. Changed JavaScript syntax checked.
- Chromium 158.0.8127.0, local Playwright and SwiftShader: **2/2** (desktop Don
  episode 5, 390×844 touch-emulated ally episode 9). Used real separate
  same-origin tabs and actual storage events, not injected simulation state.
  Both verified the unchanged DOM on a meal update, 3/5→4/5 external bests,
  focused craft after resort, pinned reference, removal under a record filter
  with focus restoration, malformed empty value retaining last-known counts,
  deletion recovery, role/chapter and filter continuity, no game-page storage
  writes, no horizontal overflow, no course started and zero uncaught page
  errors. One actual Cairn PBR WebGL turntable retained its exact canvas,
  rotation and 264-triangle reduced tier during record changes; closed with
  zero canvases. Geometry count is not FPS. No additional WebGL draw or context is required for an unchanged preview.
- Not executed: full browser debrief run after external changes (native
  event-loop coverage only), physical phone/controller, hardware frame times,
  complete nine-chapter playthrough, whole-repository build, combined
  campaign/realism release gate or live deployment.

Reproduction (local fixture only):
```sh
node --test --test-concurrency=1 the-don-tests/*.test.mjs
python -m http.server 8766 --bind 127.0.0.1 --directory public
# from another shell (Playwright + local Chromium; pinned Three.js bundled):
THE_DON_BASE_URL=http://127.0.0.1:8766/the-don/index.html python the-don-tests/mobility_record_sync_browser.py
```

## Release coordination

Main and production campaign/map blobs match the feature branch; independent
character/narration revisions have not been reconciled. Feature parent was
116 commits ahead and 39 behind production; existing draft PR #266 targets
the-don-production and remains draft. Checked six feature and 24 current-main
workflow sources: no production deployment trigger for a push to
`the-don-arsenal`; dedicated release validation targets `the-don-release`.
Do not merge, change main, trigger a release workflow, or deploy. Next:
integrated conflict resolution and release gate, separately authorized; physical
input/performance testing and the remaining three original concept interactions.
