# Five-pass ledger 4 — imagery tile lifecycle reserve
**Status:** local verified; exact paired remote check required before pass credit. No release or merge.

## Scope and evidence
Pinned parent `d7bc964455aea7ab43ded5eb549bfb1109033dde`; parent/live geo-tiles git blob `7ad0130815dffbce4c0da9bf83620715e55a84b3`. Source consumer: Blueback Estates. KC-3D imports IMAGERY_URL only, which is unchanged. Main/listed routes read-only HTTP checked: /estates, /kc-3d, /i70 and other gallery titles. HTTP status is not production browser boot. No competing imagery lifecycle changes found during relevant PR/branch review. No changes to geographic coverage, roads, terrain, provider URLs, credits, maps or data acquisition. No imported assets or license change. This is a demonstrated resource ownership bug, not a diagnosis of any previously reported crash.

Eviction previously disposed the material's shared fallback even when surviving tiles borrowed it; callbacks could also attach a late texture to a retired tile or launch an unnecessary coarser retry. Mark tiles retired, dispose each owned photo on eviction or a late arrival, and ignore callbacks after retirement. Preserve live tile crop, geometry, coordinates, layout, visible fallback and loading behavior.

| Metric (native and actual title fixture) | Parent | Candidate |
|---|---:|---:|
| Disposal events on shared fallback | 2 | 0 |
| Disposal events on evicted owned photo | 1 | 1 |
| Disposal events on orphan late photo | 0 | 1 |
| Stale loaded delta | 1 | 0 |
| Stale failure delta | 1 | 0 |
| Stale coarser requests | 1 | 0 |
| Retired material assigned late texture | yes | no |
| Active tiles | 26 | 26 |
| Active geometry vertices/triangles | 289/512 | 289/512 |
| Active photo repeat and offset | [0.5, 0.5] | [0.5, 0.5] |

Native 3/3 with known parent negative and candidate positive; candidate contract against original exits nonzero. Actual title fixture: four offline Estates WebGL sessions, keyboard W / left-canvas touch walking, actual title-owned ImageryGround in original scene. Same one-tick movement and ground position, mode, active tile keys/positions, imagery crop, no context loss or shader/page errors; desktop 53 draw calls / 8088 triangles and touch 51 / 7176 matched within each parent/candidate pair. Low quality intentionally controlled on both profiles; no hardware FPS, dense-map performance, full geographical traversal, live provider availability, context recovery, save or release gate claim. Gameplay code and saves unchanged. Synthetic one-pixel test textures and deterministic delayed loader callbacks exercise ownership, not a real imagery data source. Actual boot uses noimagery and flat so no provider calls, test-only frame loop freeze and actual movement input; no payments or online services. Playwright 1.62.1 Chromium software rendering. Four screenshots of actual walking scene; clock/HUD transient differences are not imagery comparisons; ground parity and lifecycle captured in numeric evidence. Existing visual style retained. Full CI logs/artifacts required on exact remote SHA; no production deployment authorization.
