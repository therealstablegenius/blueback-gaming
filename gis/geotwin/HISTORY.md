# GeoTwin historical-style aggregates — synthetic selector pilot (HOLD)

Tracks #232 / #228 and held draft #262, December 28, 2026. This is the fifth capability's **limited offline development slice**. It has no actual data intake, historic geographic coordinates, map animation, live feed, real emergency/incident details, persons, operational network details, or release integration. It uses original fictional park area in three fixed fictional districts (toy grid-square units; not physical square metres). It is not KC data and is neither an assessment of real park provision nor a planning recommendation.

## Scope and contract

- Select two distinct ordered years and show every annual slot between them (2000–2025 inclusive, maximum twelve slots; fixed original fixture horizon and review-as-of date 2026-12-28). Only explicit observations for an exact December 31 snapshot may occupy a slot; its fixture release date must be a real calendar date, no earlier than the snapshot and no later than the fixed review date.
- Only the fixed original synthetic-history authority, named metric/unit, coarse fictional geography, fixture-only license marker and explicit suppression/missing reporting policy are admitted. No official/static, actual historical, scenario simulation, live sensor or transport data is accepted. Revisions are limited to two named fictional release/boundary revisions for comparison testing. No actual license approval is inferred from this marker.
- Three known toy area IDs, integer values between 0 and 1000 toy units² per cell. Exact key sets, duplicate rejection and input bounds. A reported zero is genuine; an omitted cell becomes unavailable; unavailable and withheld rows must be null. Output includes only counts of cell states, dates/fixture version metadata and complete regional totals, never source rows or geometry.
- A whole-year gap remains missing, with no invented date, interpolation or nearest-year substitution. Any incomplete endpoint holds absolute and percentage delta, and no incomplete snapshot emits a subtotal. Endpoint versions must match; mismatched boundary or release revisions hold comparison. Missing intermediate years do not prevent comparing two explicitly complete, compatible endpoints, but remain visibly missing. A legitimate zero baseline permits an absolute difference but not a percent change.
- Every output is labeled synthetic; positional accuracy is not applicable and playable area is not mapped/verified. All changes compared are non-operational arithmetic. No real-world authority, individual observations, boundary harmonization, privacy proof on actual data, browser slider, charts, GIS geometry, source licensing or official park-area estimates are implemented.

## Reproduction

```sh
node --test gis/geotwin/history-compare.test.mjs
```

Pure synchronous functions have no network, package or filesystem dependency. Dec 28 workspace connection failed (Noise handshake), so the exact authored JS functions and identical test callbacks ran in a direct V8 assertion harness: 20/20 cases passed, including 200 seeded pair calculations. Not native Node, npm build, graphics/device or full integration evidence. Existing dedicated PR-only read-only CI also requests the new Node test, with prior tests retained. Verify exact-head CI separately before giving native-test credit.

Example selection:

| Fixture year | Reported / expected cells | Withheld | Regional total |
|---|---:|---:|---:|
| 2022 | 3/3 | 0 | 60 toy units² |
| 2023 | 2/3 | 1 | unknown |
| 2024 | 0/3 (missing snapshot) | 0 | unknown |
| 2025 | 3/3 | 0 | 100 toy units² |

Complete compatible 2022 and 2025 endpoints: +40 toy units², +66.67%; not a measured historical change. No partial sum for 2023, no 2024 interpolation. Two of four synthetic snapshots complete; no public geographic coverage metric established.

## Next authorized evidence and measurable experiment

Actual historical imports remain held. Before selecting any real coarse non-sensitive land-cover/parks aggregate, identify the exact publisher's dated snapshots and distribution terms, acquisition and version dates, reviewed field allowlist, geography/denominator and any boundary revisions, units, suppression and missing rules, independently validate aggregate sums and confirm that use/release is licensed. Do not join individual property records or derive suppressed counts. A true historical-data layer requires explicit source admission, risk review and different authority labeling from this fixture; real emergency history belongs to #240/#388, live feeds and mobility to #233 and their own source registers. No actual source data or external retrieval this pass; earlier building/parcel source rights and local accuracy remain unresolved. See README.md and PARCEL-ZONING.md.

Proposed no-purchase demo experiment: five research/education reviewers each complete four predeclared comparison tasks (20 task attempts), including incomplete endpoint, changed boundary and zero baseline. Target >=18/20 correct status readings and zero misleading unknown-as-zero interpretations, record consented aggregate results only. No actual reviewers or results yet. Timebox 2 hours at an assumed $40/hour internal opportunity cost = $80 illustrative, not spent or measured. At the roadmap's illustrative $2,500/month institutional license price, even one future pilot conversion would imply $2,500 gross/month; $80 is 3.2% of that hypothetical month's gross, not ROI or prediction. Actual leads, pilot conversions, coverage, MAU, revenue and cost remain unknown. $1M/month gross is aspirational; no operational safety promises or payment activation.

## Hold / coordination

Dec 28 pinned main bfa0afd296bf096283c035fe30b95962c09b7421, prior draft c50ea87f21f95824bc80be74ba511396190aa0f4 (+2/-174). Reviewed current KC map imports, tile encoder and selected fixture source. Related street, mobility, EMS replay, life/economy, Semi-Souls, source-feed and map-inventory work remains independent. No paths outside gis/geotwin and its existing read-only PR test. Reviewed all 24 main and 24 existing branch workflows; no deployment push trigger matches geotwin/kc-building-evidence (main, azure-**, voices and the-don-release are separate), only the matching isolated PR test is relevant. This is not authorization for any future branch or workflow change. Main Worker run 52384497256 succeeded, Azure run 52384497219 failed Test and skipped deployment; no outage assertion. Earlier #225 failure acknowledged; its later merged metadata does not qualify this draft, #227 development-only. Current-base full test/build, graphics, visual, device, actual-source gates and explicit owner approval are required before any production change. No force push, main push, direct uploads, purchases, data access or deployment.
