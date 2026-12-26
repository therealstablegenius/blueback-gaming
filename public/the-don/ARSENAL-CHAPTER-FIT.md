# Chapter-aware equipment locker — December 26, 2026

This reserve-branch milestone improves the existing loadout rather than importing
new assets. All 58 catalog identities remain inspectable; 33 vehicles, 18
playable utilities, two standard-issue items and five inspection prototypes.

* New **Chapter-compatible utilities** readiness filter combines with the
  existing domain and text filters. It uses the original campaign mode, not a
  second chapter list. It includes 18 utilities in episodes 1, 4 and 7 and 17
  in all other episodes. "Compatible" means it may be used in the chapter;
  moment-to-moment readiness, charges, and cooldown still govern activation.
* Float Petal remains equippable and inspectable in every briefing, but its
  description and catalog row warn when the selected chapter cannot use it.
  Saved character preferences are never rewritten automatically. Runtime
  rescue/escort gating uses the same chapter-fit rule.
* Caretaker reports its effective check-in allowance: two in survivor
  chapters, one elsewhere. Both role presets remain independent.
* No geometry, external media, textures, assets, real-world data or network
  dependencies added. No per-frame work: briefing descriptions are refreshed
  at the existing set-role/equip boundaries. No claims of FPS gains.

## Verification evidence

The actual source modules and the existing catalog test callbacks were
executed in an isolated JavaScript runtime after adapting module import/export
syntax. The existing DOM-contract fixture was driven using lightweight event
and URLSearchParams adapters, with assertion-equivalent checks. Three.js model
construction was not invoked. Baseline: 11/11 catalog test groups passed.
After change: 13/13 passed (11 existing, 2 additional), including 18 chapter/role
combinations and 324 utility/chapter/role combinations, real initial inventory,
Float Petal readiness and Caretaker capacity calls, catalog filter intersection,
role preference preservation, and UI text/selection/inspection event handlers.
The chapter-fit calculation is read-only, and tests verify that it does not
change actual mission state.

Added assertions to the existing desktop/mobile Playwright catalog regression
for the new mission filter, unchanged full utility list, Float Petal warning,
and Caretaker allowance. Native Node suite, Python syntax check, Playwright,
browser layout, WebGL, physical phones/controllers, FPS, GPU and full campaign
runs were **not executed** in this run; no computer runtime was attached.
Those checks remain release gates. The previous Float Petal checkpoint reports
188/188 native scoped Node groups; that is prior evidence, not a new run.

## Integration and reuse

Inspected main `33fbaa3a7aae8c4e08dad7bd567b939c7b01eb9d`,
production `3c733e5f91278e55f8f64594b7575380b902d237`, and arsenal
`1658e77a0a19262cd2020c1856bed0aad4921429` before development. The
existing feature branch was 86 commits ahead and 33 behind production.
Retain its lineage pending controlled integration with the realism worker.
The currently available main shared input, procedural aviation/vehicle,
marine and geoterrain sources were reviewed at interface level; do not copy
real GPS terrain or real-world procedural simulation into fictional arenas.
Existing arsenal, mobility, campaign, and shared rendering/input architecture
is retained. Production has companion-recovery and narration changes that
will need separate integration; no character/facial/dialogue files, unrelated
games, accounts, payments, ledger, main or production changes in this patch.

Next: reconcile the reserve branches through an authorized review, run the
native and browser/controller release gates on an integrated candidate, then
prioritize remaining original inspection-only support equipment and mobile
graphics budgets. Do not merge or deploy without Howard's explicit approval.
