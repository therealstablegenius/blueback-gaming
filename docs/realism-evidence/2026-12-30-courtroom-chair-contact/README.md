# Courtroom — original chair-back contact reserve

**Do not merge or deploy.** Parent: d4c045bf766241eda33f7eeb719efb189fb69fcb. Feature: realism/courtroom-chair-20261230-0147. The isolated existing fictional interior is not a geographic expansion; shared map sources, paths, save state, law/case/credibility rules, dialogue, audio and controls are unchanged.

## Verified defect and smallest repair
The authored chair constructor placed a walnut back panel 35–145 mm above its existing padded seat tops with no joining members (15 chairs: judge, 12 jurors, defendant and reporter). Existing four legs terminate in the seat rails. Two original 55 × 75 mm rectangular walnut stiles per chair now bridge the gap, connecting to the current rear legs, rails and back panel at the existing transforms. Rail engagement 95 mm vertically; back panel engagement 120 mm vertically; minimum rear-leg depth engagement 14.6 mm. This is geometric continuity, not a structural load certification. Authored furniture dimensions/poses and material pipeline are the reference; no real courthouse dimensions claimed. No imported art or third-party assets. Existing procedural walnut texture and high PBR/low vertex-color batched paths retained; no added material, shader, texture or new draw batch category.

| Metric | Before | After |
|---|---:|---:|
| Chairs with no back support | 15 | 0 |
| Attached support paths | 0 | 30 |
| Chair box pieces | 120 | 150 |
| Chair triangle count all tiers (12 per box) | 1,440 | 1,800 |
| Original footprint, seat height and 120 old boxes | retained | retained |

## Executed locally
- Exact extracted chair call/transforms validated 15/15, including rotations, bounds, rail/back/rear-leg overlap and unchanged source outside constructor; see native.json. Same code runs every quality tier, no new LOD or textures.
- Existing test-court.mjs: 7/7 baseline and 7/7 candidate, including 1,000 distinct simulated cases, objection rules, record checks and existing yard shot regression. JS syntax and Python compilation passed.
- Local Chromium wrapper present but missing actual executable; no local browser, hardware or performance certification. Scoped read-only hosted PR gate stages baseline/candidate with pinned Three r170, supported high procedural-body and low touch tiers, no remote requests, same camera screenshots and manual classic trial gameplay. Browser results pending at initial commit; do not call the full release passed. General graphics and municipal CI checks are separate; no deployment.

## Remaining
Await hosted actual browser metrics/screenshots and verify scoped and general gates. No structural strength test, full skinned-human mode, physical mobile device, frame time, all-game or full-map checks performed. Existing courtroom plaque/exhibit/cart work untouched. Keep all in reserve.

