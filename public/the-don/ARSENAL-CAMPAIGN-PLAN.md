# THE DON — nine-episode loadout plan (reserve)
December 27, 2026 · Parent `99cc6d93cb36bcbe291732472f16b588c0acd562`.

## Player-facing checkpoint

Following the episode-specific pin feature, the briefing now includes an
optional **Review 9-episode loadout** control. For the current protagonist
or companion role, it displays exactly nine campaign entries in order,
showing the selected utility, its pinned/default scope, its effective charge
or check-in limit, cooldown, and chapter compatibility. The current episode
is identified in text and by `aria-current=step`. An incompatible Float Petal
choice retains its saved preference and displays the actual chapter warning.
Caretaker displays one check-in in chapters without survivors. The summary
counts pins and incompatible episodes and distinguishes session-only choices.

Reading the plan does not refresh, save, equip, launch, adjust charge stock,
or change progression. The existing briefing role snapshot is authoritative;
existing equip, comparison and pin events update the open plan. Changing roles
or chapters closes the optional list and releases its rows. The native toggle
fits the existing controller navigator and keyboard path, and the specified
portrait layout is a single column. The plan is read-only and not an extra
loadout slot, new utility or external asset.

## Executed evidence

- Scoped branch source and all 61 existing native test modules were fetched
  at the parent commit; shared Three.js r170 fixture hash verified as
  `6bc781491ae24ffd29ee22c8f019cdb67c2c61b7` (test-only, not committed).
- Node 24.24.0, `node --test --test-concurrency=1 the-don-tests/*.test.mjs`:
  parent **230/230**, candidate **232/232**, zero failures/skips. Focused
  comparison/catalog suite **28/28**. New coverage checks all 324
  role/chapter/utility combinations in the read-only plan, pinned and default
  selection, real compatibility/capacity, no storage reads or writes from the
  helper, actual briefing event handlers using DOM doubles, live pin/equip
  updates, chapter/role changes, and the real controller navigator's A edge.
- Both changed JS modules passed `node --check`; the extended existing
  desktop/portrait Playwright script passed Python compilation.
- Browser execution was attempted, but Chromium's launcher exits with code
  127 because `/usr/lib/chromium/chromium` is missing. No browser layout,
  WebGL, GPU draw/fps, audio, physical controller/phone or full release gate
  is claimed. The authored browser checks include nine rows, current episode,
  no storage writes, one-column portrait layout, and live pin status.

## Asset/performance boundary

58 existing original catalog entries across 12 domains: 18 utilities,
33 vehicle operations, 2 standard issue and 5 inspection-only prototypes.
Existing PBR/two-tier LOD tests pass, including all 33 fleet models; no new
geometry, materials, textures, models, media, simulations, or imports.
Three changed runtime/UI files: +3,997 raw bytes and +967 summed deterministic
Python gzip bytes. The overview builds at most nine rows when explicitly open;
no new per-frame work, rendering context, inventory slot or storage schema.
No measured hardware performance improvement is claimed.

## Reserve coordination

Read-only inspection: main `e521f503136b91015325190365127b22e1858901`,
production foundation `b18c3d7caa3b27059e15eb212aaa05865f8f714d`.
Campaign and regional map blob IDs match all three refs. At the checkpoint
parent, arsenal is 108 commits ahead and 36 behind production. Their game and
renderer files differ; this checkpoint does not modify either, nor any
character/facial/dialogue/narration or unrelated game file. Existing draft PR
#266 is coordination only. Integration with the realism worker and full
browser/release gates remain outstanding.

Inspected all six arsenal/foundation workflows and 23 main workflow files.
Production deployment push triggers match main (Azure also checks azure-**),
voice worker matches voices, and THE DON's release gate matches the-don-release.
No declared production push trigger matches the-don-arsenal. No workflow,
main, foundation, live site, gallery, production Worker or deployment request
is included in this change. The branch remains reserved under the release
freeze. A fresh integration review is necessary before any release decision.
