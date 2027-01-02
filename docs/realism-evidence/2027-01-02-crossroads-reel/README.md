# Crossroads · unlabeled tape reel — reserve only, January 2, 2027

**HOLD: do not merge, deploy, roll back, change production, or expand existing maps.** Exact child of [#311](https://github.com/therealstablegenius/blueback-gaming/pull/311) at `73fdec42d33be2cb934dacba5c2e4df90bb2b08c`. The original studio is an invented interior. Changes are to one existing collectable prop and its supporting furniture in that interior, not a map/terrain/road/geographic layer. Geographic and gameplay sources, collision, movement, save state, narrative, existing reel pickup coordinates, audio, old tape shelf and console preserved. When collected, the reel group hides; the stand remains. Act IX reuses studioSet, but was not played here.

| Measured physical/geometry property | Exact parent | Candidate |
|---|---:|---:|
| Appearance | 0.5×0.35×0.3 m floating rectangular box | original 177.8 mm circular open reel |
| Vertical air gap to nearest support | 825 mm | 0 mm through deck and four legs |
| Tape width | not represented | 6.35 mm |
| Central hub opening | none | 24 mm diameter, ray-tested |
| Original X/Z footprint | 0.5×0.3 m | same envelope (stand); no new collision |
| Draw batches | 1 | 8 |
| Triangles (mobile, medium, high) | 12 | 540, 796, 1,180 |
| New external textures / network downloads at runtime | 0 | 0 |

The actual exact Three 0.170.0 CPU bounds show reel bottom and deck top at 0.9111 m; four legs go from floor at 0 to deck lower face at 0.8831 m. Guide rails sit on the deck, with 0.4 mm flange clearance and 0.2 mm recessed spoke faces to avoid coplanar overlaps. Hub, oxide tape pack, flanges, spokes use shared original material values. Stand approximates a small fictional storage station; no claim of historical manufacturer replication, audio, electronics or structural certification.

Reference: [Library of Congress Guide to Vintage Audio Formats, Open Reel Magnetic Tape](https://www.loc.gov/programs/national-recording-preservation-plan/tools-and-resources/vintage-audio-formats-and-equiment-information/guide-to-vintage-audio-formats/) describes a 7-inch reel with quarter-inch tape (physical dimensions only). [Smithsonian Anacostia Community Museum collection record acm_2003.0032.0393](https://www.si.edu/object/panasonic-reel-reel-tape-recorder%3Aacm_2003.0032.0393) provides CC0 collection metadata about open-reel media and material context. No reference photograph, geometry, trademark, recording, music or model was copied or redistributed. The geometry is newly authored, not an authentic branded model. Three is the existing pinned MIT dependency, not newly vendor-imported.

## Executed evidence

- Parent 10/10 existing story and console tests; new combined test 10/15 (five intentional red groups). Candidate 15/15 native tests using actual Three 0.170.0. Exact old Crossroads JS reconstructed by inverse of only the two source hunks and matched parent blob e66243d94e189e9ff32a3da234fc3705bc14c1dd; old console source remains an unchanged prefix. Native tests exercise metric bounds, all three tiers, four leg placement/contact, guide spacing, true through-hole ray, visible flange, material ranges, triangle counts and pickup visibility separation. JS syntax checks pass.
- Two matched-camera CPU triangle-projection pairs generated from the actual candidate Three geometry and exact parent box dimensions, and rendered via Inkscape. These show the geometry/contact change, not the production/PBR renderer. Native images reviewed; triangle painter can have minor depth-order artifacts because it is not WebGL. See [stand before](render/stand-before.png) / [stand after](render/stand-after.png); [detail before](render/detail-before.png) / [detail after](render/detail-after.png).
- Actual local browser launch attempted before navigation; system Chromium wrapper could not launch, and bundled Chromium executable absent. No local desktop/mobile browser pass claimed. Scoped exact-parent/head push-only CI is requested: actual Act I entry, two profiles, original motion and keyboard/touch USE, next objective, reel collection and persistent stand, matched prop camera. Fixture positions the player's eye next to the pickup for the second/final interactions, and intercepts non-loopback requests. Runtime screenshot, artifact and executed CI outcome pending until independently verified. No hardware frame timing, full narrative, actual audio, full build or release gate claim.
- Read-only five route GETs returned HTTP 200 after redirects (/kc-3d, /truth-ave, /africa, /big-blue, /the-don); no complete live map boot, movement, WebGL recovery, or release claim. GitHub map-worker state disabled_manually. Latest main read at 0b0791649e497dce1f701a9b913b22928375fb3b; previous workflow runs reviewed; no active production run observed in sampled results. Dedicated THE DON: 32/32 narration folder blob names and hashes match exact #800 child; 29 recorded cue files, no additional approved recordings in either inspected branch; 201-cue backlog as previous verified status. Neither branch changed.

Parent's 23 workflow triggers were inspected: legacy deployment/voice push paths only main, azure-**, voices or the-don-release; all other triggers manual, scheduled or PR-only. The new workflow runs only on the exact reserve branch and has contents:read, no deploy steps or credentials. Main workflows inspected separately; map expansions remain disabled. Draft targets the prior isolated branch; no merge or release.

[Coverage ledger](coverage.md) · [provenance](asset-provenance.json) · [native candidate log](candidate-tests.log) · [parent red log](parent-tests.log) · [browser blocker](local-browser.log).
