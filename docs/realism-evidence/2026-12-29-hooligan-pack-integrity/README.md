# Hooligan KC — source and packed asset integrity gate
**2026-12-29 CST · reserve QA, do not merge or deploy.** No runtime, geometry, map, sound, workflow, payment or account change. This pass establishes a reproducible preflight check for later asset replacements, not a visual improvement.

## Exact baseline and coordination
- [Portfolio main 0de1b22e08a8](https://github.com/therealstablegenius/blueback-gaming/commit/0de1b22e08a82f660b7c8807d7bea73c56a80009) ships a Godot 4.3 web preview at `public/hooligan-kc/`; gallery registrations are source evidence, not public availability checks.
- [Original portfolio source 3929f35c29e4](https://github.com/therealstablegenius/blueback-gaming/tree/3929f35c29e4c1d148c9821a36c068039f0c657a/apps/hooligan_kc).
- [Independent Hooligan source 3893406ecd32](https://github.com/therealstablegenius/hooligan-kc/tree/3893406ecd32cf0febae190e0c0fbdcbf0a73b1f), the exact sourceCommit declared by the portfolio build manifest. All 26 original-source manifest paths match original branch blob SHAs; 25/26 match the independent source. The only change is the README (standalone metadata and validation notes), not a runtime file.
- An independently maintained [audio reserve head](https://github.com/therealstablegenius/hooligan-kc/commit/c6c9b5f1d22a16205ebef63987e53e2bf7ba5218) is two commits ahead of standalone main, modifies project.godot, main_alley.gd, dungeon_controller.gd, smoke test and metadata and adds hk_audio.gd. No competing audio, main_alley or compiled PCK edit. Existing audio code provides 13 story captions, optional installed-device TTS and controls; it does not contain recorded actor voices or a score. Its exact-head [hosted CI run 52469569981](https://github.com/therealstablegenius/hooligan-kc/actions/runs/52469569981) succeeded: 105 logged PASS lines, Godot 4.3 import, release Web export, and Chromium WebGL startup without page errors. This is **existing hosted evidence**, not newly executed browser tests or an audibility measurement. No mobile touch gameplay, complete visual playthrough, or physical device audio test established by those logs. Its head and checkout SHA were inspected.
- [THE DON isolated head](https://github.com/therealstablegenius/blueback-gaming/commit/1c87fde006311308057cfebc6186f38cb372e8e6) unchanged; [prior recorded narration audit #507](https://github.com/therealstablegenius/blueback-gaming/pull/507) retained. Prior isolated 29/230 recorded cues and 201 unrecorded remain an audio priority. Mind #495, Heavell #478/#480, STL rail contact #485 and other reserve work remain separate.

## Newly executed integrity tests
Fetched the exact main Git blob `c5517f176ce1a39903724767927d8e7d75a6c2b2` of `public/hooligan-kc/index.pck` as base64 and decoded 70,256 bytes. Used an original in-memory JavaScript parser with the [Godot 4.3-stable pack layout reference](https://github.com/godotengine/godot/blob/4.3-stable/core/io/file_access_pack.cpp). The checker is scoped to unencrypted standalone Godot 4.3 PCK v2, ASCII paths/remaps; it fails closed for unsupported formats and is not a full Godot resource decoder. Verified MD5 implementation against five standard digest vectors; embedded MD5 is a corruption check only, not proof of authorship or security.

| Check | Baseline result |
|---|---:|
| Declared Godot version / PCK format | 4.3.0 / 2 |
| Directory boundary / payload base | 3,600 / 3,600 bytes |
| Actual packed byte length / boot fileSizes index.pck | 70,256 / 70,256 |
| Entry payload bytes (excluding 315 padding bytes) | 66,341 |
| Unique directory entries / matching embedded MD5 | 41 / 41 |
| Out-of-range or overlapping payloads | 0 |
| Encrypted/nonzero entry flags | 0 |
| Existing remap targets | 19 / 19 |
| Compiled scripts / compiled scenes | 12 / 7 |
| External model, image, texture or audio asset extensions | 0 |
| Embedded game-metadata.json equals distributed JSON | exact |
| Original source manifest matches | 26 / 26 |
| Standalone source matches runtime originals | 25 / 26 overall; README alone differs |

The newly executed negative regression cases were all detected (7/7): truncated header, truncated payload, wrong magic, encrypted flag, invalid path length, changed payload byte, and unsafe 64-bit offset. The reusable `verify-pck.mjs` parser **is the same function body exercised in the in-memory JS runtime**. The optional Node CLI uses native crypto and has not been executed because the local development environment failed to start. No dependency or game bundle modification.

Reproduce from a checkout with Node:
```sh
node docs/realism-evidence/2026-12-29-hooligan-pack-integrity/audit-pck.mjs public/hooligan-kc/index.pck
```
Compare the JSON output with the pinned baseline above, then verify source manifests and inspect actual Godot import/export and playable screenshots before any approval. A new build can have a different entry count; an unexpected absence of assets or new unapproved assets must be reviewed. No changes made to the compiled export.

## Reality gap, next milestone and quality gate
The PCK has no separate model, texture, or recorded audio asset resources. Source shows the original cast is still capsule / sphere proxy detail: head radius 0.23 m and head height 0.45 m; detached sphere hands; hair variants. Follower collider height 1.65 m and visual capsule 1.5 m, positioned at y=0.85, with head center 1.72 m. A head proxy can sit above the collider envelope; these are source dimensions, not verified world contact measurements. Original procedural static box environment uses roughness 0.87. No approved imported Living City heritage scenery or rigged actor asset is established by this package. The first permitted geometry task is a small original cast limb-and-foot-contact rig retaining collision envelope, or one measured fictional warehouse frontage with tiered detail and supported ground contact. Reconcile against the separate audio branch before touching shared scripts; do not overwrite the original source or patch exported binaries.

For that task capture identical-camera desktop and emulated touch pairs, verify dimensions/contact against licensed references, Godot project import, 13 objective logic checks, player/follower collision and navigation, input, pause/reset, accessibility, narration state and scene continuity. Set explicit geometry/material and high/medium/mobile budgets before recording measurements; currently no new triangle count, timing, frame rate, texture tier, or before/after visual test is claimed. No new game geometry is committed because the local environment failed its connection handshake; Godot, Node, rendering, actual audio, full campaign and hardware tests were unavailable. The PCK integrity check is the verifiable improvement this run.

## Rotation ledger
Re-counted current main `axiom0-casino/floor/universe.js`: 60 distinct IDs and 60 distinct routes (includes indexes, course rooms and casino entrances; not 60 confirmed playable independent games). Current main also contains Hooligan KC, What the Mind Cannot, The Holler, Genine, Hell's Half Acre, Slaughterhouse 9, Scream and the Don saga distributions. Prior detailed [portfolio rotation ledger](https://github.com/therealstablegenius/blueback-gaming/blob/1b8dc8597bf18f75df21183e697c82398cfaf724/docs/realism-evidence/2026-12-29-mind-ground-travel/coverage.md) is retained, with Hooligan pack qualification appended here; Stratusphere remains unconfirmed as a standalone title; HEAVELL: The Veil is verified registered. No claim that all named worlds are deployed.
Next priority: Hooligan original rig/frontage when Godot and exact-head paired capture are available; otherwise rotate to a civilian aerospace asset/code qualification, after inspecting the current v6.5 core and exact license, and keep THE DON narration restoration queued. No third-party music, geometry, or proprietary code acquired in this pass.

Release gate: all 25 workflow definitions at this main SHA checked. Production push workflows apply to main (Azure also has azure-* builds with production gated to main); named release/voice branches and path-filtered PR checks do not match this docs-only reserve. No manual dispatch, main push, merge, production upload or deployment. The only additions are this evidence and optional local read-only tool under docs.
