# THE DON — original skin-fitted civilian lip contours (reserve only)
January 2, 2027. Parent #800: 06f0b82b11bd2b480eca216f4cdc9e695356eb8f. Dedicated branch 1c87fde006311308057cfebc6186f38cb372e8e6 stays unchanged. Main inspected e4ca6ac7f8a6984d970151294a93c9fdd2d7e9bf. AXIOM README confirms shared Three r170 renderer + optional asset pipeline; the title already uses its locally pinned Three r170. No shared engine adoption or replacement required.

The civilian mouth had five ellipsoid meshes including detached-looking corner beads. Reuse the existing title-local indexed surface sampler against the civilian's actual static indexed skin: two continuous lip ribbons with tapered edges and subtle upper central contour, plus shallow dark seam. Use the civilian's existing warm lip/skin palette with a muted seam. Existing expressive widths and corner controls, injury opening and silent aperture are preserved; the mouth stays in skin contact without animation of independent floating shells. The Don's own recorded-energy articulation and coalition partner remain exact. No oral cavity, teeth, anatomical simulation, or new speech claim. No new scans, texture, audio, collision, maps or gameplay changes.

## Metrics (same six poses and local ray sample grid on actual indexed skin)
| Metric | Parent | Candidate |
|---|---:|---:|
| Visible mouth meshes | 5 | 3 |
| Vertices | 1105 | 325 |
| Indexed triangles | 1760 | 480 |
| Samples exceeding .015 head-local relief | 2292 | 0 |
| Peak relief across sampled poses | .0387077 | .0060887 |
| Skin ray misses | 0 | 0 |
| Dedicated tests | 1/3 | 3/3 |
| Full scoped title suite including new negative controls | 195/197 | 197/197 |

180 actual skin/lip contact vertices: rim range -.0018001 to +.0014002, central crest .0041090 to .0062001 local units. All six states retain visible lip and seam. 37-69 visible seam samples; 152-210 visible lip samples. Static scalp, bounds and material unchanged outside target; 363 paired animation states plus 15 exact geometry/material SHA-256 fingerprints exclude only civilian lip meshes and corner controls. Geometry follows the existing stylized head scale (.60,.58,.60); these are engine-local units, not a claim of real human metric anatomy. Shared geometry tier budget: one topology across profiles (325 vertices, 480 triangles, three draws before visibility/culling), 1,280 fewer triangles and two fewer meshes per civilian; no added texture bytes or generated assets. No hardware frame rate measured.

Qualitative anatomical reference only: Piccinin & Zito, *Anatomy, Head and Neck, Lips* (StatPearls, updated 2023-06-05), https://www.ncbi.nlm.nih.gov/books/NBK507900/; separate lip surfaces, their meeting edges and expressive function. No text, image, model or licensed data imported. Original authored shapes, stylized not a scan; no use of a real person's likeness.

## Test scope
- Verified exact downloaded parent file blobs before local tests. Node v24.24.0, pinned Three r170 blob 6bc781491ae24ffd29ee22c8f019cdb67c2c61b7. Candidate 197/197 title tests, all 194 previous parent tests passed (plus one positive new negative control). Existing Don/partner mouth test now expects only partner primitives; civilian replacement is explicitly covered separately.
- 32/32 narration entry blobs match the dedicated production-side branch; 29/29 locally decoded waveform and envelope checks pass. 201 approved original recordings remain absent.
- Local Chromium launch failed before navigation (exit 127, missing /usr/lib/chromium/chromium). PR-only exact-head workflow stages paired desktop/touch episode-seven checks, keyboard/touch travel, survivor following, original cue-0215 MP3 decoded signal, pause, unchanged saves/memory, same-camera front and oblique screens, programmatically matched draw/triangle deltas, no external requests. Browser results and captures pending; no hardware or full-campaign claims.
- Six read-only live route GETs were 200: homepage, KC-3D, Truth Ave, Africa, Big Blue, THE DON. This is HTTP availability only.
- No PR merge, deployment, production/map writes, map acquisition or financial changes. All release gates HOLD. Current baseline and staged independent PRs preserved; full shared release review remains outstanding.
