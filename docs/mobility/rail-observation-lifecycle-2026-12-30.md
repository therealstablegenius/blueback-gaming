# Reserve: existing KC rail observation lifecycle — 2026-12-30 (CST)

**Map expansion pause and release freeze:** no new maps, roads, coverage, assets, geographic layers, acquisition, upstream data calls, or production changes. All existing assets/saves/geometry retained. This is a minimal repair of the current client's transient rail buffer, not an activation, expansion, or release. No feed credentials, provider consent, or full-map release gate established.

## Observed baseline and coordination

- Checked main `fefa5cf867fc1cba7c933ef12eba965977b8c9f6`, tree `59a1277e361ff44f6fe9a4d2e0e2a79a85862f2a`; live build.json reported that commit, built 2026-12-30T12:18:11.744Z.
- Read-only live endpoint checks: KC aircraft NOT_CONFIGURED, zero tracks; KC passenger rail NOT_CONFIGURED, zero tracks. Existing KC 3D browser session displayed simulation-ready controls; fresh complete map boot, map movement, navigation, asset recovery, context recovery, and other world availability were not independently established. Public web retrieval of other world routes was inaccessible, not proof of outage.
- Older successful Worker and Azure workflows 52737555831 and 52737555834 used an earlier head, not proof of the reviewed release gates for current main. Map-worker workflow observed disabled manually. No production action.
- #271 source activation remains blocked; #291 is a separate rail server-cache correction; #666 is a separate aircraft-clock client correction. This change touches neither server adapter, aircraft, shared map shell, nor new geographic assets. Preserve these owners' independent reserves.
- Current rail view blob before change: `af45e3afe0715f07d67e35c5b739724c9dcd0fea`.

## Reproduction and minimal repair

The existing client removes its mesh when the original observation timestamp becomes invalid after a clock adjustment or expiry, but retains that track in the in-memory buffer. When the clock catches up (or moves back within the age window), the removed marker reappears without any new eligible response. The last observation can also disappear while the feed still reports AVAILABLE. Reproduced for observed rail and GTFS_SIM, which remain separately labeled.

Remove only time-invalid buffered samples (nonfinite timestamp, more than 30 s old, or more than 2 s ahead of the current clock). If the previous AVAILABLE buffer was nonempty and all samples are evicted, transition to existing STALE state. A fresh empty response is still AVAILABLE; a valid track with temporarily unavailable terrain is not evicted. Existing time limits, ingress source eligibility, polling, geometry, ground checks, original time semantics, and labels are not widened or changed. No changes to upstream access, map data, scenes, saves, physical location collection, or weather. The temporary local-clock polling deadline may still delay future polls after a time reset; that problem was not solved here. No speculative shared clock changes.

## Verification

Local disposable parent subset used exact checked Git blobs; candidate differs in the rail view plus independent tests/evidence. Minimal disposable ES-module scaffold used to run Node; generated/pinned Three.js 0.170.0 module from existing build inputs used for actual geometry; neither scaffold nor generated library is committed. Fixtures are fictional literal data, no real operational positions. Logs in [evidence](evidence/rail-observation-lifecycle-20261230/).

| Case | Exact parent | Candidate |
|---|---|---|
| Existing air/rail native tests | 11/11 | 11/11 |
| Targeted lifecycle native tests | 3/7 (4 failures) | 7/7 |
| Combined native tests | 14/18 | 18/18 |
| Separately overlaid #291 server correction | Not evaluated | 26/26 compatibility only |

The independent #291 compatibility exercise used separate exact source/test snapshots, not bundled in this candidate. Tests include expiry boundaries, rollback and clock catch-up, mixed valid/invalid samples, empty and inactive feeds, simulated mode labels, disable/late response, temporary terrain failure; geometry disposal seven geometries and seven materials exactly once on removal. Syntax check passed.

Paired Playwright Chromium 158.0.8127.0/headless SwiftShader **software WebGL 2** on loopback, desktop 1280×800 and touch-emulated 390×844 (DPR 1; reduced motion enabled for touch profile). Original rail mesh renders seven draw calls fresh on both. For both profiles:

| Render test | Parent | Candidate |
|---|---:|---:|
| Fresh marker count / draw calls | 1 / 7 | 1 / 7 |
| Clock rolls back beyond tolerance | 0 / 0, AVAILABLE | 0 / 0, STALE |
| Clock catches up without response | 1 / 7 | 0 / 0 |
| New eligible fixture response | 1 / 7 | 1 / 7 |
| Expired marker reappears after clock readjustment | 1 | 0 |
| GTFS_SIM resurrection after catch-up | 1 | 0 |
| Page errors / non-loopback requests | 0 / 0 | 0 / 0 |

Four fixture ingress calls per initial paired lifecycle sequence; no extra calls at clock catch-up. Screenshots capture paired rollback/catch-up rail model state, not a full-map or hardware benchmark. Full paired JSON and screenshots are included. These checks do not establish real-device performance, full-map boot, interaction, navigation, streaming, context loss/recovery, actual provider delivery, or full repository production build. No release authorization implied.

Reproduce from candidate checkout with current generated Three.js module available, a separate exact parent checkout, Node and Playwright-compatible Chromium installed:

```sh
BB_TEST_ROOT=../parent node --test experiments/mobility/test-rail-observation-lifecycle.mjs
node --check axiom0-casino/floor/kc-rail-view.js
node --test test-kc-rail.mjs test-kmkc-air.mjs experiments/mobility/test-rail-observation-lifecycle.mjs
BB_RAIL_PARENT=../parent CHROMIUM_EXECUTABLE=/path/to/chromium python experiments/mobility/check-rail-observation-lifecycle-browser.py
```

The parent targeted test intentionally exits nonzero. The evidence records actual local results; reruns can differ in times/environment.

## Existing source qualification (read-only)

- [FlyKC flight information](https://flykc.com/flight-information): checked current public schedule; two due commercial passenger services independently corroborated by dated FlightStats schedules. Scheduled data only; no position or identity retained.
- [adsb.lol open data API](https://www.adsb.lol/docs/open-data/api): published ODbL 1.0, keyless 500 requests/day/IP and HTTP 429 Retry-After. Blueback's tighter single-worker 2/hour, 48/day still applies. Existing #271 sole-poller HOLD: complete quota ledger and rights/privacy/altitude acceptance not established. **0 direct ADS-B calls, 0 eligible observations, 0 published tracks**. No unfiltered lookup or retained raw identities, positions, trajectories. CORS/upstream freshness/availability not established this pass. FlightAware remains off.
- [GTFS Realtime reference](https://gtfs.org/documentation/realtime/reference/) and [best practices](https://gtfs.org/documentation/realtime/realtime-best-practices/): original observation timestamp remains essential; reference is not provider access or redistribution consent. Swiftly/KC Streetcar access, license, keys, quotas, CORS, freshness remain unverified. **0 provider calls**; existing rail activation not configured.
- Both existing provider inquiry messages remain drafts; targeted sent/inbound searches returned no matching messages. No send, key change, account agreement, costs or external request. Do not duplicate or send without the stipulated specific approval.

Next: retain this in reserve; review with rail/server stability owners. Check full candidate build and independent complete desktop/mobile map gates before requesting any specific production authorization. Maintain the expansion pause even in offline branches.
