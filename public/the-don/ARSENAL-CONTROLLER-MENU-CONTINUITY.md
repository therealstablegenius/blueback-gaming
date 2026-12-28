# THE DON — controller continuity between menu scopes
Dec. 28, 2026 · reserve only · the-don-arsenal

## Player-facing correction
The previous controller ownership milestone protected the active device while
polling one menu or vehicle course. Opening or closing the equipment inspection
panel still reset the entire menu input object. With a second standard pad in
an earlier browser slot, the opening player could lose control of the locker
even though their controller remained connected; a neutral guest could also
close the panel with a fresh Back press.

Scope transitions now clear the previous menu's hint and require fresh neutral
input from the same controller, rather than relinquishing device identity.
A real disconnect still follows the existing neutral replacement handshake.
Leaving the menu system or explicit blur/visibility reset still releases
ownership. This is an input continuity correction, not new multiplayer or a
change to vehicle controls, inventory, campaign, character or dialogue.

## Executed test evidence
Parent: `16bcaaac410448ddfcacbd9bad4f34c903ea334c`.
Campaign foundation: `1c87fde006311308057cfebc6186f38cb372e8e6`.
Main read-only: `316eae2f8dfe12e092b675e06be32b7b5852eeca`.

The native executor was unavailable (workspace connection handshake failed).
Executed actual fetched mobility-input and arsenal-menu-pad module bodies,
existing test files plus three new regression groups, using a V8 fixture
harness. Node test/assert and Event/EventTarget are adapted; DOM and gamepad
fixtures are the test files' originals. No native Node, browser rendering,
physical controller or GPU run is implied.

| Scoped fixture groups | Parent | Candidate |
|---|---:|---:|
| Existing input and locker tests | 11/11 | 11/11 |
| New scope transition tests | 1/3 | 3/3 |
| Total | 12/14 | 14/14 |

Two failing parent groups reproduce the held-guest lockout and neutral-guest
Back takeover. Candidate passes both; true loss during scope entry, neutral
handoff, reconnect, explicit reset and leaving all menus remain covered.
Existing groups include select changes, opposing chords, shoulder navigation,
visibility/focus, disconnect and hotplug.

Native repeat from a checkout:
```sh
node --test the-don-tests/mobility-input.test.mjs the-don-tests/arsenal-menu-pad.test.mjs
```

## Scope and performance
Registry source rechecked: 58 unique original items across 12 domains, 33 vehicle
operations, 20 utilities, 2 standard issue entries, 3 inspection-only concepts;
58 inspection registrations, 12 relief vehicles, 9 episodes and 9 cave contexts.
No new meshes, textures, sound, storage, event loops, dependencies or external
assets. Runtime menu source grows by 236 characters; transition uses the
existing lightweight neutral handshake, with the same polling loop. Counts
are registry data, not rendered asset measurements or new FPS evidence.

## Integration and release
All six workflow files on the feature parent are identical to those on
the-don-production. Inspected those and all 24 main workflow definitions:
no production-deploy push trigger matches the-don-arsenal. Existing draft
PR #266 targets the-don-production, which remains diverged (136 ahead/42
behind before this milestone) and not mergeable. Keep the draft isolated;
do not overwrite campaign or realism changes. No main merge, force push,
deployment or production upload.

Outstanding: native Node repetition, paired desktop/touch Chromium including
scope transitions and virtual dual pads, real controllers and mobile devices,
hardware frame timing, conflict-aware reserve reconciliation with campaign
and realism workers, and the complete nine-episode release gate.
