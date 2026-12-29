# Reserve evidence — fleet comparison row continuity — 2026-12-29

Parent: `44fe055c8a746dd256ac05eb308aaf43f09a6da8` on `the-don-arsenal`. Only THE DON hangar presentation, its scoped comparison tests, and this evidence are changed. No map data, geographical boundaries, shared renderer, game controls, campaign, character, narration, storage, account, ledger or payment changes. No new asset imports.

The comparison view is read-only and still uses the canonical fictional fleet and saved course data. A same-shape refresh retains the semantic row/cell identities and only updates changed text. A missing view clears it, and replaced/reordered rows, replaced/reordered cells, or corrupted row-header scope cause reconstruction.

Verification performed in an isolated V8 JavaScript executor: fetched the exact parent modules and existing comparison/hangar test bodies, adapted their ESM imports/exports for the executor, and supplied strict equality/deep equality, match, and truth assertions plus the tests' DOM doubles. Executed all 13 test groups against both parent and candidate. Parent: 11/13 (the two added regression groups fail); candidate: 13/13. On unchanged seven-row comparison refresh, parent allocated another 28 elements, wrote 21 text values and detached the table once; candidate allocated zero, wrote zero and retained all rows. A two-score change wrote exactly two cells. Candidate also handled filtered selection, invalid external row/cell structure and scope, clearing and remount. Existing all-33-by-33 fleet pair and embedded-cave checks remained green.

Reproduce on a native checkout:
```sh
node --test the-don-tests/mobility-hangar.test.mjs the-don-tests/mobility-comparison.test.mjs
```

Limitations: native Node command, full build/CI, actual browser rendering, WebGL recovery, controls on physical devices, complete campaign/map boot, movement, navigation and asset checks were **not** executed because the isolated workspace connection failed. DOM allocation counts are test double counts, not device frame timings. This is reserve-only and not a release certification. Review/integrate with the current THE DON production foundation in a separate verified candidate; never merge or deploy this branch automatically.
