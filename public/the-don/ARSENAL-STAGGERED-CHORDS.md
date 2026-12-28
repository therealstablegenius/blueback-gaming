# THE DON — staggered controller chord isolation

2026-12-28 · reserve only · `the-don-arsenal`

## Player-facing improvement

The preceding menu correction handled opposing buttons pressed in a single
poll. A player who held Up and then added Down (or Left then Right) still
generated only the second button's fresh edge. A subsequent A press while
both were held could equip an item, close inspection or launch a vehicle.

The standard-controller adapter now supplies the already-sampled button
state to both menu consumers. Opposing directions remain canceled for as long
as both buttons are held, including a separately pressed A. The locker also
checks opposing held shoulder buttons before choosing a domain. A fresh
unopposed orthogonal direction still works; releasing a direction does not
generate a new movement or activate a held A. Back retains priority. The
existing neutral handshake, edge-only behavior, menu scope, select navigation,
pointer/touch/keyboard paths and vehicle gameplay controls are unchanged.

## Executed verification

Read-only heads:
- Main: `74402c737b3d229c5400cc56a6031f1d62712f78`
- Campaign development: `1c87fde006311308057cfebc6186f38cb372e8e6`
- Arsenal parent: `7c048991c79be079c4f869b529a75a2c900a8beb`

The native executor remains unavailable (workspace handshake failure).
Executed the fetched parent and candidate module bodies with the existing
and extended controller fixtures in a V8 JavaScript harness, using explicit
import bindings, the actual vehicle HTML, and minimal URL/Event/EventTarget
and strict/deep assertion adapters. This is not a native Node or browser run.

| Test groups | Parent | Candidate |
|---|---:|---:|
| Existing input and actual vehicle event-loop / menu fixtures | 24/24 | 24/24 |
| New staggered chord regression groups | 0/3 | 3/3 |
| Total | 24/27 | 27/27 |

The new vehicle event-loop group exercises both roles × nine episodes ×
standalone/embedded (36 contexts), four opposing D-pad orderings, both
Start and inspection Close, A pressed on a later poll, and fresh A after
release. Locker tests cover all four D-pad orderings and both shoulder
orderings, focus preservation, Back precedence, and releasing directions
while A remains held. Existing fixtures cover neutral/hotplug, pause, menu
scope, all craft/role/episode resume paths, debrief and relief input.
The parent fails all three new groups; the candidate passes all three.

Native repeat:
```sh
node --test the-don-tests/mobility-input.test.mjs the-don-tests/arsenal-menu-pad.test.mjs the-don-tests/mobility-resume-controls.test.mjs
```

Catalog source-registry checks: 58 unique entries across 12 domains; 33
registered playable vehicle operations, 20 selectable utilities, two
standard-issue entries, three inspection-only concepts; all 58 are registered
for 3D inspection. Nine cave contexts, 12 relief craft and nine campaign
episodes are retained. This is not fresh rendered-model or playthrough
certification. Runtime source grows by 510 characters; the new snapshot
reuses the existing per-poll button array (no extra array allocation), adds
no render loop, mesh, texture, storage write, dependency or new asset bundle.

## Release boundary / next gate

Inspected all six workflows on the arsenal parent, confirmed the production
development workflow blobs match, and reviewed 24 main workflow definitions.
No matching production-deploy push trigger for `the-don-arsenal`. Existing
draft PR #266 targets `the-don-production` and stays non-mergeable pending
joint conflict reconciliation (134 commits ahead and 42 behind before
this milestone). Do not overwrite campaign/realism entry files.

Next: native scoped Node tests; real desktop/touch browser paired controller
checks, physical controller/mobile and hardware GPU measurements; coordinated
reserve integration with the campaign branch, all nine episodes and release
gates. No main merge, deployment, force push, character/facial/dialogue,
terrain, campaign, asset or unrelated game changes in this milestone.
