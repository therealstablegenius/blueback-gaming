# THE DON — mixed-input locker focus continuity
December 28, 2026 · reserve only · the-don-arsenal

## Correction
The catalog search is intentionally a native text field, not an equip or
inspection action. After typing or using Clear filters, focus is on that
field; the next gamepad direction formerly jumped to the very first action
in the briefing. Similarly, entering the preview heading and pressing Up
ignored the heading's position. Both defects reproduce in the parent.

When focus is on a non-action element inside the current menu, fresh D-pad
directions now resume at the nearest visible enabled action in document
order, wrapping at the ends. This handles search, headings and other
non-action focus anchors without adding them to the action list or trying
to simulate typing. A-only entry still focuses the first action without
clicking; an outside/detached focus anchor still uses the existing first
control fallback. Direction wins over simultaneous A, and existing neutral,
ownership, Back, select and domain-shortcut semantics remain unchanged.

The change adds no new asset, geometry, render pass, input loop, dependencies,
persistence or gameplay behavior. It uses the already-filtered controls,
with at most one short scan only on a directional edge from a non-action
anchor. No additional per-frame work or measured FPS/latency claim.

## Executed verification
Pinned parent: `efd5b7a9cc3374adeaf152c5b1da77b4f834c088`
Campaign foundation: `1c87fde006311308057cfebc6186f38cb372e8e6`
Read-only main: `aa9c7e71be082f25d4fd9b4d5ada5dd909249f4c`

Native workspace connection failed before execution. The actual fetched
mobility-input and arsenal-menu-pad module bodies and existing test files
were executed in a V8 fixture runner; module import/export syntax was
adapted and Node's test/assert and Event/EventTarget were replaced by
small adapters. Existing mock DOM/gamepad fixtures were retained. The
three new fixtures use document-position flags to model browser ordering.

| Scoped test groups | Parent | Candidate |
|---|---:|---:|
| Existing controller/locker tests | 14/14 | 14/14 |
| New mixed-input and wrap tests | 1/3 | 3/3 |
| Total | 15/17 | 17/17 |

Parent reproduced reset-to-top following search and incorrect upward
entry from an inspection heading. Candidate passes both and preserves
outside/detached entry. New coverage checks disabled/hidden actions,
direction+A priority, no accidental click, nearest preceding/following
action and wrapping. The paired synthetic-controller browser script also
now contains a real search-to-filter focus assertion and checks that
the selection remains untouched; that browser script was **not run**.

Native repeat from checkout:
```sh
node --test the-don-tests/mobility-input.test.mjs the-don-tests/arsenal-menu-pad.test.mjs
python the-don-tests/arsenal_menu_pad_browser.py
```
The second command requires the existing loopback game fixture with built
Three.js and installed Playwright Chromium. It exercises desktop and
portrait touch viewports, not physical hardware.

## Registry and integration
Re-executed the actual catalog/fleet/campaign/model registry definitions:
58 unique entries across 12 domains; 33 playable vehicle registrations,
20 utilities, two standard issue entries and three inspection-only
concepts. All 58 have inspection registrations; 12 relief craft, nine
episodes and nine cave contexts remain. This verifies registry coverage,
not rendered asset performance or full game playthrough.

Read all six feature and campaign workflows and all 24 main workflow
trigger definitions. No production-deploy push trigger matches
the-don-arsenal. The draft PR #266 remains open against the-don-production
and unmergeable (137 commits ahead, 42 behind before this change).
The three code/test paths and this evidence file are restricted to the
arsenal lane. No campaign/realism, character, facial, dialogue, map,
casino, payment, or unrelated game files changed. No force push, main
merge, deployment or production upload.

Remaining: native Node repeat, desktop/portrait browser test, physical
controllers and mobile, GPU performance, conflict-aware integration
with campaign/realism and the complete nine-episode release gate.
