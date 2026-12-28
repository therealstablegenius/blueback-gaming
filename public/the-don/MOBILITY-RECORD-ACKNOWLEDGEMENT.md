# THE DON — hangar record acknowledgement boundary

2026-12-28 · reserve only · `the-don-arsenal`

## Fix

The vehicle-record adapter kept successfully saved scores in its retry queue.
A subsequent valid Garden reset or record removal (for example, in another
tab) could therefore display removed records in the hangar and silently
restore them on the next write.
Only outstanding, unacknowledged course bests belong in the retry queue.
A fresh valid read acknowledges each craft whose queued score is present
or exceeded. Relief support and ring evidence acknowledge together so a
pending support result cannot be detached from its earned course score.
After a successful save, the detached last-readable snapshot preserves the
newly saved values during temporary read denial, without putting them back
into the write queue. A newly readable record always takes precedence.
The existing Garden key, scoring bounds, role-independent course bests,
33 craft and 12 relief variants are unchanged. No new assets, network
calls, storage keys, dependencies, rendering loops or production writes.

## Evidence

Pinned before this change:

- main: `7cfd99b4ac53b143a6c11dc9eefd08d248a6b480`
- production-development: `1c87fde006311308057cfebc6186f38cb372e8e6`
- arsenal: `492730b133a484d80c4cfe644e9f5f42cec81b11`

The workspace executor was unavailable. Tested the exact fetched
mobility-core, garden-profile, mobility-hangar, and records modules by
evaluating their bodies in a V8 JavaScript isolate, binding their actual
module dependencies and substituting a synchronous test/assert harness
for Node's test runner. No runtime logic was stubbed; only the existing
storage fixtures and the runner were used. This is a focused logic test,
not Node's native module-loader test or a browser test.

- Existing 8 record contract tests: 8/8 before and after.
- Four added regression tests: 0/4 before, 4/4 after.
- Combined focused tests: 12/12 candidate; includes all 33 craft, 12
  relief variants, zero-ring records, temporary denied reads, external
  partial acknowledgement, detached snapshots, resets, and replays.
- Runtime source delta: +944 characters (ASCII); no change to PBR/LOD or
  frame-rendering code. No current hardware FPS/VRAM measurement claimed.
- Reproduce with the native runner once available:
  `node --test the-don-tests/mobility-records.test.mjs`.

All six arsenal workflow definitions and 24 main definitions were read;
no production push trigger matches `the-don-arsenal`. Draft PR #266
remains review-only. Ahead/behind before this checkpoint: 129 / 42 against
production development, with previously documented 13 conflicts across
five shared entry files. No merge/combine/release attempted, and no
character, facial, dialogue, audio, terrain, casino, ledger, payments,
account or unrelated game files changed.

Next: run the native scoped Node suite and the actual hangar storage and
record-retry browser checks, then jointly reconcile the documented
campaign integration seams with the realism work. Combined nine-episode,
mobile/physical-controller, graphics and audio gates remain unexecuted
in this run. Do not merge or deploy without explicit authorization.
