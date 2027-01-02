# Dungeon Chamber — original masonry ceiling ribs
**Reserve only / release HOLD.** Exact isolated parent #719 at `d2e710ad77f0bf1a58a1788f23260b3c7c0acd86` (JS blob `6c6b52bca6cc608dd6117c1054a863c0b224586a`); candidate JS blob `d3a93b2c65b377143bd1efb4cb077c597d18bada`. Independent original wall sconces branch `eb7f48d9b4c0bed1e82cee35e0d4073f172ac42d` is not touched or duplicated. #620 gait and #719 lantern remain exactly intact. Main `91d66196a60b5dd54e3a9ae93069614c59848455` inspected, not altered.

The old four fictional interior ribs used 16 identical 1.62 × 0.28 × 0.70 metre boxes rotated tangentially around a shallow ellipse. In the actual planar centreline test, 2,088/4,096 samples lay inside multiple boxes (as many as three). The overlap produces protruding corners at both springers and irregular seam widths. The replacement comprises 16 near-equal arc-length stone pieces and 15 12 mm mortar pieces, all following the same ellipse, touching their adjacent piece exactly in parameter space, retaining the same 16.48 m centreline span, 1.08 m rise, .28 m normal section thickness, .70 m depth, four z locations, column tops and existing stone/trim batch materials. No collision, player, quest, camera, lighting, cadence, renderer, movement, input, audio, account, financial, or saves code changed. Original geometry only, no geographic work. Existing static batches remain one draw per material if rendered, not a measured driver count in this environment.

| Measured metric | Exact parent | Reserve candidate |
|---|---:|---:|
| Overlapping centreline samples (4096) | 2088, max 3 boxes | 31 contiguous intervals, zero parameter-space gaps/overlap |
| Original stone pieces / joints per rib | 16 overlapping boxes / 0 | 16 / 15 |
| Stone arc-length range | constant 1.62 m tangent box width | 1.043953–1.049953 m |
| Mortar arc length | not authored | 0.012 m |
| Ribs triangle budget high/medium | 768 | 2256 |
| Ribs triangle budget mobile | 768 | 1744 |
| Existing stone/trim materials, batch count | unchanged | unchanged |
| External asset/dependency additions | 0 | 0 |

Actual Three 0.170.0 BufferGeometry tested: all generated vertex positions/normals finite; normals unit-length and outward triangle-oriented; all closed pieces positive signed volume; minimum triangle area 0.001643 m²; x range ±8.380000 m, y 4.860000–6.080000 m, existing cap contact. The analytic arc-length lookup uses 2048 chords; this is an original render approximation, not an engineering certification or scan. Static architecture follows the archived fictional game, not a real surveyed building. High uses existing procedural stone PBR with roughness and bump; medium and low retain Lambert fallback; no texture or light additions. Desktop/medium subdivision .10 rad maximum, mobile .16 rad maximum. No new collision or streaming layers.

### Evidence
- 3/3 scoped native Three geometry and exact-runtime-scope tests; exact-parent negative 0/3. Initial 2/3 result was a Float32 endpoint equality tolerance, fixed to 0.00001m and rerun (record retained).
- Original gait parent 4/4 and lantern parent 3/3; functional child gait 3/3, lantern 2/2 (3,000 pose samples). Core native 23/23 and sandbox demo exit 0. Complete nested test attempted locally; floor fixtures unavailable in this sparse local archive, so full suite cannot be claimed. Hosted workflow requests exact checkout nested tests.
- Four fixed front orthographic CPU mesh projections (before/after × desktop/mobile). Reviewed visually: old protruding box corners disappear, while span and crest remain. These are not screenshots from a running game, not material/light fidelity claims.
- Attempted local native Chromium but /usr/lib/chromium/chromium missing (exit 127). Read-only PR-only exact-head workflow requests 6 paired controlled-tick WebGL high, medium, emulated touch quest cases, plus 4 normal RAF movement/release cases, matched native gameplay and rib views, no new external requests, preserved grip/gait/quest/light counts and measured renderer deltas. Pending when committed. No physical device, hardware FPS, full game CI, production map boot or release readiness claim.

Reference: [1911 Encyclopaedia Britannica, arch illustration, Vol. 2 p. 342](https://commons.wikimedia.org/wiki/File:1911_Britannica-Arch1.png), identified on the source as US public domain. Consulted only for the general contiguous tapered masonry principle; no pixels, measurements, text or model copied. Geometry uses existing fictional dimensions; no third-party asset imports.
  
Reproduce: use exact parent and candidate, obtain the repo-pinned Three 0.170.0 module (SHA256 `ce1fa418de16a19495a9f72495580e3015d7745c296d3ce0485897f902ddedfb`) and set DUNGEON_PARENT, DUNGEON_CANDIDATE, THREE_MODULE, RIB_EVIDENCE. Run `node --test tests/realism/dungeon-ribs.test.mjs`. Paired browser harness uses two loopback snapshots, no deployment; see workflow. Portfolio [coverage ledger](coverage.md). Production is read-only; 6 routes HTTP 200, reachability only.
