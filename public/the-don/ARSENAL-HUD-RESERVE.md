# Equipment HUD reserve checkpoint — 2026-12-26

## Scope

The live HUD used to show Float Petal's nominal `2/2` charges even in a
chapter where it cannot activate, and it showed a countdown to a new charge
after the final one was spent. This was particularly unclear on touch devices,
where a button's hover title is not readily available.

* The briefing's existing chapter-fit rule now also informs the live status:
  incompatible Float Petal displays **Not usable in this episode**. The
  saved preference and game inventory are untouched.
* Exhausted utilities say **Depleted** rather than advertising a recharge.
  A final active guide still shows its remaining time, and the last Glyph
  challenge explicitly remains a **Final sequence** until it ends. Caretaker's
  existing distinct-recipient count is retained. Empty inventory has a visible
  reason when an existing contextual guide is not already present.
* All activation decisions, mission scoring, simulation clocks, input mapping,
  model ownership, game mechanics, and saved loadout preferences are unchanged.
  No new textures, music, external assets, geometry, rendering contexts, or
  per-frame loops. The HUD continues to update text only on change.

## Actual verification

Source fixture assembled from pinned remote arsenal commit
`59d9fdeec7ab1ea1b522903823678a3fff184dc7`. The same-branch MIT Three.js r170
vendored build (blob `6bc781491ae24ffd29ee22c8f019cdb67c2c61b7`) and shared
input module (blob `4b86115c18a3ec456b8ac33fc3445f1d6ce1d881`) were copied
into the site's expected local paths. All 97 unmodified source/test files
checked against their Git blob SHA; both dependency copies matched too.

* Node v24.24.0: `node --test the-don-tests/*.test.mjs` — baseline **190/190**,
  patched **191/191** test groups, no failures or skips (scoped source fixture,
  not the full repository build). New test drives the actual HUD and utility
  handlers across nine episodes × both roles, verifies unchanged rejected
  state, fully spends Iris charges, and verifies the last glyph sequence and
  expiration. Existing actual Three.js model and simulation tests ran too.
* JavaScript syntax and Python `py_compile` of changed files passed.
* Expanded existing loopback Float Petal Playwright regression to verify the
  incompatible HUD label and final-charge state via keyboard, emulated touch,
  and virtual controller. Attempted execution but the installed Chromium
  launcher could not start: `/usr/lib/chromium/chromium` is missing. No
  Playwright scenario ran; browser regression, rendered layout, hardware
  controls, frame rate, GPU timing, full campaign playthrough and release-gate
  execution remain outstanding. The narration/media binaries are not part of
  this scoped fixture.

## Measured asset inventory (actual CPU geometry)

Instantiated and disposed all 58 canonical display models using Three.js r170;
all had two nonzero detail tiers with reduced triangles at low detail.
No new model was added in this checkpoint.

| Category | Entries | Detailed triangles per model | Reduced triangles per model |
| --- | ---: | ---: | ---: |
| Playable vehicles (separate operations) | 33 | 356–2,604 | 106–340 |
| Playable utilities | 18 | 176–1,224 | 96–320 |
| Standard issue | 2 | 392–1,352 | 212–332 |
| Inspection-only concepts | 5 | 256–672 | 120–176 |
| **Total (12 domains)** | **58** | **176–2,604** | **96–340** |

Detailed mesh counts 10–31; reduced counts 5–17. These are per-model CPU
geometry measurements, not WebGL draw-call or FPS measurements.

## Branch and release constraints

Reviewed main `2b697dfa8c852c0348f28db04cdda2b4470ab0fb`, production
`3c733e5f91278e55f8f64594b7575380b902d237`, and the arsenal parent above. Main's
shared input module remains identical to the feature copy. The aviation model,
marine, vehicle physics, quality-tier and terrain interfaces were reviewed;
no real geography/operations or unrelated game systems were imported.

At inspection the reserve branch was 87 commits ahead of and 33 behind
production (common ancestor `1eb618f910fb102f66a0f7b66dd0f7a9237a9ce1`). The
realism worker's files and audio were not edited; no claim is made that the
latest production companion/narration contract is fully integrated. Keep
integration separate and review conflicts before a unified release candidate.

Checked all six arsenal workflow definitions and main's workflow declarations:
production deployment pushes are scoped to main (Azure build also matches
`azure-**`), voice recording to `voices`, and the dedicated Don release gate
to `the-don-release`. This reserve-only update does not match those triggers.
No workflow dispatch, production deployment, merge, live site write, gallery
upload, ledger/account/payment or unrelated game changes are authorized.

Next: execute actual browser/controller tests in a functioning Chromium
fixture; review a controlled integration candidate with the realism worker;
continue inspection-only equipment and original mobile performance work.
