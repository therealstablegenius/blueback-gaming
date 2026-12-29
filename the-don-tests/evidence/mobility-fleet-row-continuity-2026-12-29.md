# THE DON — record refresh without fleet-card churn (reserve)

Date: 2026-12-29 · Kansas City. Isolated feature branch only.

## Inspection and scope
- Main at `671f3ad936f26e951d2f271687ea4f8ba22481da`, production at `1c87fde006311308057cfebc6186f38cb372e8e6`, feature parent at `e29226178ca6072673172cf039560552dc836bc6`. The existing arsenal branch was 153 commits ahead and 42 behind production; draft PR #266 is the integration path. No merge or production overwrite.
- Read main and production DON directories and the actual feature catalog, mobility, hangar, operation entry, preview and menu code. Executed the real catalog modules: 58 fictional entries, 12 domains, 33 vehicles, 20 playable utilities, 2 baseline items, 3 concept entries, all nine episodes. This is source inventory, not a claim that every asset was visually verified today.
- Inspected six feature workflows and all 25 default-branch workflow trigger declarations at the pinned heads; no production-deploy push trigger matches `the-don-arsenal`. No workflow configuration edited or dispatch requested.

## Improvement
The fleet list formerly replaced all buttons and child labels whenever hangar records were refreshed, even when the canonical craft ordering was identical. That needlessly recreated native controls and could interrupt focus. Reuse the mounted list only if craft identities, ordered row identities, count and record-label presence match. Keep the latest selection callback, update changed record labels and pressed state, and rebuild on membership/order/profile-presence changes or a mismatching mounted row. The weak-key cache owns only the current listing for each host; no new models, texture, contexts, input handlers, dependencies, storage writes or changes to arcade mechanics. No character, facial, dialogue, narration, campaign, map, casino, account or payment edits.

## Executed regression
Workspace shell failed its connection handshake. The exact fetched JS runtime source and repository test bodies were compiled and executed in an isolated V8 JavaScript harness with static ESM import/export adaptation and a strict-assert/test shim (DOM doubles supplied by the tests). This was not Node's native runner and did not execute real browser APIs.

- Parent + new regression cases: 9/11 test cases passed; both new continuity cases failed as expected, including 177 additional element allocations on the unchanged full fleet refresh.
- Candidate: 11/11 test cases passed; 20,641 assertion calls. Existing hangar and all-pair comparison tests included.
- Full 33-craft same-order record update: 177 elements on initial construction, **0** new elements and **0** list detaches on subsequent update, precisely 2 changed record labels, and focus remained on the same row in the DOM double. No-change refresh writes zero record labels. Zero-ring and zero-support scores, resets, newer callback, selected state and stable asset identity retained.
- Reorder, cave subset, record-label presence changes, mounted-row mismatch and empty results exercised; the list follows prior rebuild behavior when its shape changes. Existing 33×33 fleet comparisons and cave-only constraints passed.
- Remaining gates: native Node test invocation, actual Chromium keyboard/touch/controller focus, WebGL render/context recovery, hardware frame timing and full campaign integration. No FPS or browser claim.

Run in a normal checkout: `node --test the-don-tests/mobility-hangar.test.mjs the-don-tests/mobility-comparison.test.mjs`. Follow with the existing mobility graphics/UI native test and fleet-catalog browser regression on the eventual combined reserve branch. No release authorized.
