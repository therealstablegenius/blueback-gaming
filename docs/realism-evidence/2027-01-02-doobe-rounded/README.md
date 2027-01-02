# Mr. DooBeFlunkin — original rounded cafeteria tabletop corners (reserve)

January 2, 2027, Central. Exact child of [reserve #317](https://github.com/therealstablegenius/blueback-gaming/pull/317), parent commit `9807aa63484a9d83c22bd25bf739f2fe9f6aefb8`. Scope: fictional Level 3 cafeteria geometry only. The previous milestone grounded three tables and six benches; both the laminate deck and edge band still used square-ended box geometry, producing a sharp plan-view corner. Replace those six box instances with original concentric rounded rectangular prisms, preserving the metric outer envelope (2.44 × 0.76 × 0.74 m overall table), 35 mm outer radius and 25 mm inset laminate radius, 10 mm perimeter reveal, existing thickness, materials and supports. These are design choices, not a claim of compliance with a real furniture safety standard. No geography, room bounds, collision, behavior, saves, dialogue, learning tasks, shared source, school services or payment/ledger changes.

| Metric (three tables, including benches and labels) | Parent | Candidate |
|---|---:|---:|
| Standard/high triangles | 1,302 | 1,710 (+408) |
| Mobile/low triangles | 1,158 | 1,374 (+216) |
| Instanced PBR batches | 5 | 5 |
| Label planes/textures (256×128) | 3 | 3 |
| Maximum prop draw batches | 8 | 8 |
| Table/bench ground-contact feet | 36 | 36 |
| Outer/inset plan corner radii | 0 / 0 mm | 35 / 25 mm |
| Corner segments, standard / low | N/A | 4 / 2 |
| Added texture, model download, dependency bytes | 0 | 0 |

## Reproducible evidence

- Exact parent source and local pinned Three r170 verified by blob SHA and SHA-256 respectively; actual npm package build digest `ce1fa418de16a19495a9f72495580e3015d7745c296d3ce0485897f902ddedfb` matches #317 fixture. 12/12 parent native cases and 15/15 candidate (8 inherited script/route/goal/saga, 4 inherited geometry/wiring, 3 new). Exact-parent new-test negative control 0/3. New tests evaluate actual Three BufferGeometry: closed manifold triangle edges, cap and outward side normals, original normalized bounds, corner radius, no sharp corner vertex, all actual instance matrices, support parity, unchanged labels and draw batches. Native tests use a minimal canvas stub solely to construct label textures; no real rasterization or sound.
- Four identical-camera offline CPU mesh projections, using the actual geometry and instance matrices: [standard before](before-standard.svg), [standard after](after-standard.svg), [low before](before-mobile.svg), [low after](after-mobile.svg). Viewed the renders. These deliberately magnify the corner, use approximate face shading, and are not playable WebGL screenshots; no camera or lighting was changed in the game.
- The local Chromium launcher lacks its actual binary (exit 127). The branch includes a read-only exact-parent/candidate paired browser workflow, using the previously established saved chapter 2 → Level 3 route, native keyboard and emulated touch interaction, same input/objective progression, same camera and save state and exact tabletop triangle budgets. This has not run locally. Browser, hardware FPS, accessibility-device, dense-scene, full-game, full build and release validation are not claimed.
- Existing AXIOM GLB/KTX2 and tier manifests reviewed. The title already uses the pinned Three story/walk renderer; no shared engine migration or new dependencies. Low uses two corner subdivisions instead of four. The earlier procurement reference is retained for nominal table dimensions/scale, not copied. See provenance.
- Main `3d82ceec72162ea2292fbc1a52a726d5ca4cc9e9` inspected; current Universe register has 60 doors (not 60 verified distinct playable games), route and lobby source confirm DooBeFlunkin. All 23 exact parent workflow triggers and differences in main checked; no reserve push matches deployment triggers. Candidate workflow reads contents only and never deploys. At observation, map-worker disabled manually; no in-progress or queued Actions. Deployment listing endpoint not exposed. Read-only live KC-3D, Truth Ave, Africa and Big Blue HTTP 200; not full boot verification.
- THE DON dedicated branch still `1c87fde006311308057cfebc6186f38cb372e8e6`. Latest #807 child and dedicated narration tree identical (29 MP3s, 32 entries), main has only distinct manifest. Prior 201-cue recording backlog unchanged. No audio import or new recordings, no fabricated speech or lip-sync claims.
- No main merge, live deploy, map expansion, offline mapping, rollback, asset import or spending. Hold pending Howard's explicit release approval and relevant gates. See rotating coverage ledger.

```sh
node --test test-misfits.mjs tests/realism/doobe*.test.mjs
node docs/realism-evidence/2027-01-02-doobe-rounded/mesh-compare.mjs /absolute/parent /absolute/candidate /tmp/doobe-comparison
python tests/realism/doobe-rounded-browser.py /absolute/parent/axiom0-casino/floor /absolute/candidate/axiom0-casino/floor /tmp/doobe-browser
```
