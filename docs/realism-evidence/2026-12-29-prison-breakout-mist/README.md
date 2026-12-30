# Prison Breakout — coherent original Afro Drac mist transformation (reserve)

2026-12-29 CST. Exact main baseline: `83e91f298e34b46bf66fc766ebf29ec47a37cd3d`.
No merging, production, rollback, map edits, geographic acquisition, asset expansion or deployment.

The gallery, universe door and router confirm the existing fictional playable `/prison-werewolf` route; its floor implementation imports the original `afro-drac.js`. The existing transformation hides the torso, head, afro and cape, but not the gold medallion, both red eyes or both fangs. Those five isolated components remain visible while the hero becomes mist, contradicting the original fictional visual effect. The original playable renderer independently hides the articulated limb rig. This pass extends the original body visibility list to the five missing parts. It keeps direct child order (required by the host torso adjustment), geometry, PBR colors, material roughness, shadows, cape motion, controls, ability energy, cooldown, independent hypnosis effect and orbiting bats intact. No new asset or external reference; existing original Blueback style and exact authored scale are the reference, not anatomical or real-world accuracy. No shared pipeline change.

| Native Three r170 measured model | Baseline | Candidate |
|---|---:|---:|
| Visible solid meshes in normal form | 15 | 15 |
| Solid triangles in normal form | 2,372 | 2,372 |
| Leaked meshes in mist form | 5 | 0 |
| Leaked solid triangles | 148 | 0 |
| Mist effect meshes | 10 | 10 |
| Independent orbiting bats | 5 | 5 |
| Native tests | 2/3 | 3/3 |

Local original-source defect reproduced using pinned Three.js 0.170.0 MIT package already cached in npm; source tar SHA256 4a608a355dcaba72e0e5383cdc814303f5b6060b43c238cdf6932dceb699238d, actual renderer module SHA256 ce1fa418de16a19495a9f72495580e3015d7745c296d3ce0485897f902ddedfb. No dependency added or imported into the repository. Exact baseline source blob ce0788335ddf0f08a3f38efe166b645281464eca, candidate blob 8730b3ac01bc2d488030ee6de9b563afccee766a. The existing fixtures branch `realism/prison-breakout-fixtures-20261226-0647` and graphics branch `graphics/prison-werewolf-20261222` both carry the identical original source blob. No competing file delta from those branches. Other files untouched.

- Native exercises actual mesh hierarchy and duration, energy, duplicate activation, repeat recovery, cape and independent hypnosis state. All normal/dash/recovery geometry and draw-scene object budgets unchanged except five previously leaked draw meshes. All high/auto/touch tiers use this same original character model; exact scene draw-call counts depend on view and tier.
- Local Chromium wrapper failed executable check; no physical hardware or local WebGL result asserted. PR-only exact-head scoped browser gate prepared: isolated actual playable source with fixture-only read-only renderer observer, exact original Three pin, seeded random, reduced motion, manual deterministic stepping; public keyboard/touch UI form + mist activation; six cells, movement, energy and restoration; same camera and screenshots on desktop and touch. Actual hosted results pending.
- Original 60-door inventory revalidated on baseline: 60 unique IDs; prior #630 register retained, updated one entry only. Dedicated THE DON branch `1c87fde006311308057cfebc6186f38cb372e8e6` untouched. Latest dedicated #624 had 29/230 approved recordings, 201 outstanding; no new audio or code candidate acquired in this pass.
- Current main Azure/Cloudflare builds failed (runs 52648623006 and 52648623081). Monitor 52648922725 passed but does not certify playable maps; deployment endpoint and public route web check unavailable. #629 owns assembled map-import diagnosis. Existing issue #615 records a still-active scheduled map-expansion GitHub workflow, independently rechecked active: do not use it, no new map acquisition. No workflow settings or production changes by this pass.
- All 25 pinned main workflow triggers checked: production Cloudflare main only; Azure main/azure-**; separate exact release branches/voices etc.; candidate name matches none. Shared graphics-live PR gate is contents-read validation only. New test workflow is contents-read, PR-only and restricted to the exact reserve branch. No live deployment gate has passed.

Next: rotate to another verified fictional non-georeferenced asset or isolated civilian aerospace mathematical qualification distinct from #627. Keep dedicated Don original-narration reconciliation ahead of more facial rig work when approved source clips become available.
