# 21:06 CST — KC import recovery proof, diagnosis only
Map Expansion Pause / Map Stability Stop / Release Freeze remain active.

Exact main 83e91f298e34b46bf66fc766ebf29ec47a37cd3d, failed Worker action 52648623081 and Azure 52648623006. Live manifest 99c7c2ab761716e2eb500532ba01c4ca1746db77; initial 18th & Vine render and DEMO_ONLY health observed read-only. No movement, navigation, mobile emulation, asset completeness, WebGL recovery, or restore-certified build verified. Main has not been shown to build or match deployed bytes.

## New evidence: two existing original blobs retrieved
Issue #600 recorded the exact served Git blob hashes below. Both expected paths on main remained absent (pinned Contents 404), but an authorized GitHub blob-by-SHA read returned each identical object. Local git hash-object matched both byte-for-byte:
- axiom0-casino/floor/flight-school-narration.js: 792df3091750c0a7689a1e60d355717011af3ef6
- axiom0-casino/floor/kc-marinas-desk.js: 71c714e61ec8d2ff199543438c6664b4eed228a9

This locates exact originals, not stubs, and does not establish their originating source commit or a release candidate. Return them to the existing recovery-owning worker for provenance and dependency review; do not substitute or run them on production. All 13 second-layer source-path helpers were also read from the pinned main and hash-verified. No new geographic data collected.

## Reproduce safely
In a disposable fixture (never edit main), gather the 23 paths and verify the Git blob pins in evidence/kc-import-closure-20261229/recovered-fixture-hashes.json. For the 21 source modules use main Contents at the pinned commit except the two known recoveries (Git blob API by SHA); copy the two pinned deploy scripts from main. Obtain the repository's normal acorn dependency in the local test environment; use no runtime imports or external feed requests. Run:
`node docs/mobility/check-kc-recovered-closure-20261229.mjs /path/to/disposable-fixture`

Local Node v24.24.0, actual repository checker, two identical runs:
- 23 byte-pinned inputs; 21 staged modules; exact 702-entry floorFiles inventory.
- 6 direct missing edges in baseline; staging four source-present modules leaves 2 direct and exposes 13 deeper missing imports.
- Staging the 2 recovered originals and 13 actual source helpers resolves targeted missing edges. All 35 internal import edges in the partial graph pass the actual static checker; zero further unlisted imports within that staged graph. Removing either recovered original independently restores its original missing-edge failure; replacing it clears that failure.
- Remaining 83 fixture fault edges point to already inventoried, generated, or recursively copied files not staged in this partial fixture. Their bytes, named exports, transitive edges, and runtime behavior are **unchecked**, not passes.
- This is not a full repository build, candidate, restore-ready bundle, confirmation of original owner commit, or runtime cause of the reported historic crashes. The known broken source build is reproduced, and minimal recovery inputs are identified.

## Hold
No runtime/module inventory or workflow changes carried by this validation-only draft. No production writes/rollback, feed activation, data expansion, or deployment. Existing #602/#610/#347/#600 ownership remains intact; share findings rather than create competing repair. Full source provenance, complete output build and module check, graphics, movement, navigation, asset loading, mobile/reduced-motion and WebGL context recovery remain mandatory prior to Howard's separate authorization. Aircraft and rail both NOT_CONFIGURED, zero observations in Blueback; provider drafts not sent, zero direct provider polling this pass.
