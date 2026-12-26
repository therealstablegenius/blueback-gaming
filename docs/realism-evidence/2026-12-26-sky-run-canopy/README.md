# Sky Run — lower canopy and suspension-line contact

**Isolated CPU-verified candidate / release HOLD.** Baseline `b94cec40609e96d68541e60171d65d223a67f301`, branch `realism/sky-run-canopy-contact-20261226-0447`. Main and dedicated Don head (`3c733e5f91278e55f8f64594b7575380b902d237`) were independently rechecked before commit. No live services, transactions or release gates changed. The prior ledger's Sky Run candidate selection was confirmed against actual route, Three/AXIOM assets and open PR #165 (launch light, different source hunks). Courtroom/Prison overlap (#176/#225) remains held.

## Defect and bounded implementation

The original 38-cell fictional ram-air wing's clamped lower-surface chord rows collapse multiple rows to the same location. Its suspension lines are attached to a different analytic airfoil without cell ballooning and without exact interpolation of deformed triangles. This yields visually disconnected endpoints, even at rest. Preserve the fictional shape, intact open leading edge, livery, nominal 11.8 m span, 2.65 m centre chord, 6.7 m line length and existing arch radius of 6.8 m. Distribute lower rows over [0.08,1] without duplicates; precompute each endpoint's actual indexed lower triangle and barycentric weights, then read deformed position on each update. Keep each cascade junction shared and carabiner origin fixed. This is visual contact only, not true cloth/line tension, closed-cell simulation, actual rigging guidance or verified flight equipment engineering.

Reference: [PMA Standard: Periodical Inspection of Paragliders V2024.12.1, definitions](https://p-m-a.info/wp-content/uploads/2024/12/PMA_Standard-Periodical_Inspection_of_Paragliders-V_2024_12_1-20241210.pdf#page=5) describes factual suspension-line attachment to lower sail via loops. No drawings, text, CAD or reference textures reused. See `asset-provenance.json`.

## Paired quantitative contact evidence

Independent UV barycentric search of actual indexed lower triangles, then Euclidean distance to line ends in each pose. Degenerate surfaces counted by squared cross-product length below 1e-18. Neutral, left brake, right brake, paired brake/bar, asymmetric and reduced-motion poses. Each tier has 112 attachments x six poses. Values are CPU floating-point geometry residuals, not physically measured fabric tolerances.

| Metric | High before → after | Low (mobile-tier geometry) before → after |
|---|---:|---:|
| Endpoint samples outside 1 mm | 508/672 → 0/672 | 543/672 → 0/672 |
| Maximum residual | 21.909316 → 0.000559 mm | 21.031857 → 0.000416 mm |
| Degenerate triangles (max per pose) | 608 → 0 | 152 → 0 |
| Maximum cascade seam gap | 0 → 0 mm | 0 → 0 mm |
| Vertices | 8,874 → 8,874 | 2,310 → 2,310 |
| Triangles | 17,024 → 17,024 | 4,256 → 4,256 |
| Attachments / segments | 112 / 224 → same | 112 / 224 → same |

High and low retain one cloth mesh and two line segment objects (object counts, not GPU draw-call measurements), original roughness, metalness, colors, high-tier 512x512 procedural ripstop normal map, low-tier simplified standard material, upper cloth and index arrays. No new texture, material, draw object, dependency or collision change. Added per-anchor static binding metadata and interpolation work; no frame-time measurements available. No new medium tier, compression, instancing or chunk/streaming claims.

Paired fixed-camera diagnostic images from actual vertex arrays (not WebGL/gameplay screenshots):
- [High before](before-high-geometry.png) / [High after](after-high-geometry.png)
- [Low before](before-low-geometry.png) / [Low after](after-low-geometry.png)
- Exact measurements in [metrics.json](metrics.json).

## Repeatable checks and gates

From checkout root with Three r170 available (existing version), use:

```sh
D=docs/realism-evidence/2026-12-26-sky-run-canopy
# Optional THREE_MODULE points to the existing r170 ES module if not installed at default path.
EVIDENCE_DIR=/tmp/sky-evidence node --test "$D/contact.test.mjs"
python "$D/preview.py" /tmp/sky-evidence /tmp/sky-images
node --test test-aerospace.mjs
(cd axiom0-casino && npm test)
```

For a shallow clone fetch baseline commit or set BASELINE_ASSET to exact baseline asset from that revision. Test imports the same r170 module for both revisions, with a minimal CanvasTexture constructor stub. These are CPU tests, not render validation. The tested module was SHA-256 ce1fa418de16a19495a9f72495580e3015d7745c296d3ce0485897f902ddedfb. Images require NumPy and Matplotlib only.

- [contact.log](contact.log): 4/4 paired CPU checks; independent UV oracle, upper cloth/colors/materials and reduced motion, integration source/build allowlist.
- [aerospace.log](aerospace.log): 9/9 existing aerospace tests (candidate checkout; not a direct canopy test).
- [nested.log](nested.log): 51/51 existing nested regression checks, no casino product files modified.
- [sandbox-demo.log](sandbox-demo.log): local sandbox demo, valid witness SINGS / tampered witness SILENT; no production/account activity.
- [browser.log](browser.log): separate desktop and emulated-touch launch attempts both failed before page navigation because `/usr/lib/chromium/chromium` is missing (exit 127). No actual playable-mode, screenshot, FPS, continuous flight or GPU/device result. Full root build, CI, sound, dense-scene and hardware tests not run. Recheck these gates in a provisioned runner, including keyboard/touch pilot input, motion preference, launch/fly/land transitions and after #165 integration. This candidate is not approved for release.

## Civilian aerospace code / asset acquisition ledger

Evaluated [Astronomy Engine 2.1.19](https://github.com/cosinekitty/astronomy/releases/tag/v2.1.19), release dated 2023-12-14, annotated tag object `03084ee684bdcc490273fe85f9df4f1c8fb66199`, resolved commit `61dc07020aaa6885d2c7f688a4d82beaf6edb9ef`. Inspected exact pinned [MIT license](https://github.com/cosinekitty/astronomy/blob/v2.1.19/LICENSE) (Don Cross, 2019–2023), and [JS manifest](https://github.com/cosinekitty/astronomy/blob/v2.1.19/source/js/package.json). Commercial use and redistribution permitted subject to preserving copyright and license text, no warranty. JS package has no declared runtime dependencies and offers browser/Node module entry points; plausible low-coupling adapter for civilian Sun/Moon/planet ephemeris, educational sky rendering and time/reference transforms. Not an orbit propagator for arbitrary spacecraft or an engineering flight dynamics substitute. Latest release inspected is old; maintenance, source integrity, dependency/security scan, CSP/worker fit, accuracy against independent reference ephemeris, bundle/CPU/memory budgets and adapter tests have not been completed. No source import, lockfile change or attribution notice for distributed code is necessary yet; if approved, pin commit and checksum, inventory SPDX MIT and all included notices, test isolated adapter before any release. Prior Trick evaluation remains in earlier ledger.

No external aerospace asset or model license was cleared or acquired in this pass; no SpaceX graphics, data or software imported. The changed model is already-authored Blueback procedural geometry. No new general asset library, SDK release, cost, or trademark permission asserted.

[Rotating portfolio coverage](coverage.md) records actual inventory, carry-forward checks, remaining candidates, the isolated Don narration hold and priority for next pass.
