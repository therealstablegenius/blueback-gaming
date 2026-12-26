# THE DON — Playable MedSling companion recovery checkpoint (2026-12-26)

Feature parent: `09f1c520e5ff2d9b07829f882c38d58ed9dca78c` on `the-don-arsenal`.
Inspected main `ecb8bfef7f3c5a297b4aba57a58c1f541297a39a` (shared input and Three.js build contract) and production `3c733e5f91278e55f8f64594b7575380b902d237` (campaign recovery state and realism/narration checkpoint). The branch comparison was 77 commits ahead, 33 behind at the start of this pass. The separate workers' changes still require an integration review; this checkpoint does not merge those branches.

## Creative and gameplay scope

Promoted the existing original **MedSling** rescue cradle from inspection-only to an optional playable utility. Equip it for either protagonist or companion in any of the nine episodes. The actual utility action is available only when the fictional companion is down, the player is active and has positive game health, the companion is within five arena units, and a charge is ready. It restores the companion to **20 game health**, costs one of two charges, and recharges for 24 simulation seconds before another use. Denied attempts never consume a charge. Paused time does not recharge; a fresh run resets charges. It cannot restore the player, revive a standing companion, move either actor, award score, or advance objectives.

Ordinary no-loadout companion recovery is unchanged. Mender and Triage still help only living injured actors; MedSling offers a limited alternate recovery option. Far-away companions show a bounded arena direction/range hint; the HUD explicitly labels the recover-companion action, reports denied/readiness states, and uses the existing keyboard V, touch/click and standard controller X/square path. The choice persists independently for each local role. If a newer campaign state has a separate recovery-progress field, it is reset when the companion is recovered. The utility performs no real medical treatment, physical stretcher transport, or operational procedure.

No new catalog identities, dependencies, binary downloads or unrelated game changes. No campaign, character, facial, dialogue, narration, AI, physics, controls or renderer files were edited. The existing single utility slot, existing activation animation, shared arena and 3D inspection paths are reused.

## Catalog and model budgets

| Readiness | Parent | Candidate |
| --- | ---: | ---: |
| Playable vehicle operations | 32 | 32 |
| Selectable utilities | 14 | 15 |
| Standard issue | 2 | 2 |
| Inspection-only concepts | 10 | 9 |
| **All inspectable entries across 12 domains** | **58** | **58** |

MedSling retains its original teal padded cradle, ivory grips and original PBR materials. Its emissive registration tab now has the same bounded decorative pulse on both geometry tiers. Native measured geometry and actual detailed/reduced WebGL previews retain **200/116 triangles**, **14/7 meshes** (42% fewer triangles and 50% fewer model meshes in the reduced tier). No new geometry, texture, context, or render loop. This is stylized game art, not a photorealistic or physically simulated medical device. Counts are model-only, not device FPS/memory/thermal benchmarks.

## Executed verification

- Reconstructed the isolated previous feature fixture against current feature Git content hashes: all listed executable source and test files matched before editing; two absent Markdown documents were not test dependencies. The shared input source matched the pinned branch and main blob `4b86115c18a3ec456b8ac33fc3445f1d6ce1d881`; the existing built Three.js module reports revision 170. No copied test fixture or generated browser files are included in the commit.
- Node 24.24.0: **163/163 parent** scoped groups; **166/166 candidate** groups. All three new native tests failed on the unchanged parent as expected and passed on the candidate. Checked all 18 chapter/role starts, downed vs standing, exact range boundary, cooldown, pause, depletion, retry, no mutation on rejected activation, ordinary recovery differences, role persistence, PBR/LOD/animation budget, and actual DOM-handler labels and readiness. JavaScript syntax and Python browser-test compilation passed.
- Additional isolated contract check against the exact production `game-core.js` blob `73a6b7e9b2aad3d015aae6e2db53483ce4d4e336`: **18/18** candidate-utility/production-core chapter-role state combinations restored 20 game health, reset the newer recovery meter and remained at 20 after the next simulation step. This is not a full merged campaign or a character/narration integration test.
- Chromium 158 software WebGL: **3/3** targeted local browser scenarios passed (desktop keyboard, Don chapter 1; touch-emulated portrait, ally chapter 5; synthetic standard controller, ally chapter 9). Used a Playwright-only deterministic downed-actor state fixture outside the ordinary recovery radius; the actual equipment selection, utility code, input events, renderer, pause, and persistence were unchanged. Each case verified model preview at both LODs, denied out-of-range activation, successful 20-point recovery, charge count, unchanged mission progress/score, frozen recharge and saved role selection. No uncaught page errors. The detailed preview and in-game activation screenshots were inspected on desktop and touch; this surfaced a long recovery caption touching the existing mobile minimap, so the final caption was shortened to 'Companion +20 HP'. The final portrait touch check includes a real bounding-box assertion for non-overlap. The existing stylized scene remains unchanged. No narration assets in isolated fixture.
- Existing catalog-filter browser regression: **2/2** desktop/touch cases passed (58 inspectable, nine prototype, zero unmodeled; direct equip and persistence). A broader legacy loadout rerun completed one of four cases before Chromium aborted a subsequent reload. This interrupted run is not a full legacy browser pass; the all-chapter fleet browser rerun was not reached.
- Physical mobile devices/gamepads, full nine browser mission completion, whole-repo build/CI, physical FPS, release integration with current character/audio work, and deployment are **not verified** in this checkpoint.

## Next priorities

After coordinated integration, test the ordinary recovery and MedSling path together in the current narrated campaign. Continue promoting remaining inspection-only rescue/engineering/defensive concepts only when an original bounded gameplay loop fits the existing scene; retain the same geometry, controls, local save and performance contracts. No main/production merge or deployment without Howard's explicit release authorization.
