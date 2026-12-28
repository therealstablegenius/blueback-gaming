# Arsenal catalog facet-index checkpoint — 2026-12-27

**Reserve only.** No live deployment, merge, new asset import, or change to the nine-episode campaign, companion/character, narration, physics, graphics, payment or shared input files.

## Improvement
The existing 58-entry locker (33 playable vehicles, 20 playable utilities, two standard-issue assets and three inspection-only prototypes) already has canonical PBR/LOD preview paths. Search used to normalize the same item text and repeat matching for every readiness facet. The immutable catalog now indexes searchable text once; each result calculates inspection and chapter-compatibility membership once per query. Both facet counts, catalog order, effective chapter rules, and the standalone public `catalogMatches` predicate are unchanged. Model availability and chapter compatibility are intentionally recalculated each call; no stale chapter or model cache, no added assets, and no storage writes.

## Validation
- Source baseline: `the-don-arsenal` at `b6249522abf2dea824e450b42c228a8b1b76b705`; `main` and `the-don-production` inspected read-only at `507fb0c2a24df4ba570019bcded71be0b0fe339d` and `3ed555fbbce6f86fd0af8f3cc1d69c829b6eab56` respectively.
- The 245 native checks on the unchanged baseline all passed. The new matrix checks 360 combinations including all nine chapters, no chapter, three model-list profiles and twelve search/readiness/domain scenarios; a separate test mutates a caller-owned model list and returned views to check that no stale or shared state survives. 247/247 native tests passed in the isolated branch fixture (Node 24.24.0, Three.js 0.170.0 from the pinned package, no mocked geometry).
- Browser fixture uses actual source modules, the pinned Three module and the existing shared input script copied into its generated output location; headless Chromium 158.0.8127.0, SwiftShader software rendering, localhost only. Existing catalog search, loadout swap and selected Tideway handoff checks cover both roles and desktop/touch-sized views. See evidence for outcomes.
- Five paired, alternating-order Node microbenchmark samples, 16,200 facet requests each; all 54 distinct input views matched the old function exactly. Median 757.72 ms before, 153.74 ms after (~4.93x throughput in this microbenchmark, ~79.7% CPU time reduction). This is not a frame-rate, browser latency, physical-device or network benchmark.

Reproduce the optional benchmark from a normal repository checkout containing the existing generated shared Three.js module:

```sh
git show b6249522abf2dea824e450b42c228a8b1b76b705:public/the-don/arsenal.js > public/the-don/arsenal-reference.js
node the-don-tests/benchmark-arsenal-facets.mjs --historical
rm public/the-don/arsenal-reference.js
```

No fixed timing assertion is used because runtime, load and hardware vary. The regression tests use the independent original predicate and exact count/identity comparisons.

## Integration / release limitations
The branch has independent arsenal history and the current production development branch contains newer realism/character work (38 production commits behind at inspection). No rebase, merge or edit to realism code was attempted. Integration must preserve both histories and replay tests on the combined review branch; the full repository build/release matrix, physical mobile/controller and hardware GPU frame-time checks are outstanding. The existing reserve PR #266 remains a draft. Branch workflows checked: deploy triggers target main, Azure branches or other named branches; no branch push or PR trigger deploys this arsenal branch. Main's dedicated THE DON gate targets `the-don-release` only and was not triggered.

## Reproducible benchmark refresh — 2026-12-28

**Reserve-only test tooling.** The ordinary command
`node the-don-tests/benchmark-arsenal-facets.mjs`
now runs using the independent full-scan predicate reference shared with
the native tests. No temporary source or network access is necessary, provided
the existing game fixture/Three.js is available. For the actual old-versus-new
comparison, use the explicit `--historical` command above; a missing historical
file fails rather than silently switching baselines. Both modes label the
baseline in their JSON output. The temporary historical module is excluded
from this change.

Parent `b3c650c785f17d4ebcc7ce29095b86db5f64908a`.
Node 24.24.0, the same 58 original canonical equipment entries, 54
chapter/search/readiness inputs, five alternating-order pairs of 16,200
queries per sample. Exact IDs and facet counts matched on every distinct input;
all timed checksums were 178,200.

| Baseline | Baseline median | Indexed median | Ratio |
| --- | ---: | ---: | ---: |
| Actual historical module | 650.91 ms | 98.05 ms | 6.64× |
| Independent full-scan predicate | 2,686.65 ms | 90.04 ms | 29.84× |

Historical source was retrieved from
`b6249522abf2dea824e450b42c228a8b1b76b705` and verified as Git blob
`d260094bd55de5a9502c3ae45f0501b90f3cc093`. Both benchmark modes completed
successfully; the historical temporary module was removed, and requesting
historical mode without it was verified to fail. The full-scan ratio is
a correctness-reference comparison, **not** a new improvement over the
previous production implementation. No game runtime code changed in this
milestone; these timings remeasure the already implemented index.
They are Node microbenchmarks, not browser, GPU, gameplay FPS or physical
device performance. No fixed timing gate is introduced.

After extracting the existing independent test reference into the test-only
helper, both focused facet tests passed and the complete scoped native suite
remained **261/261** passing (13.79 seconds, no skips). JS syntax checks passed.
Browser launches were blocked in this run by missing Chromium executables;
integrated desktop/mobile/controller, GPU and complete release gates remain
outstanding. No character, campaign, asset, inventory, payment, main or
production modifications. Keep draft PR #266 in reserve.
