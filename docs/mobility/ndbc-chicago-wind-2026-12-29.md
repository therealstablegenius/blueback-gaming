# Chicago harbor fixed-station wind: reserve qualification
**2026-12-29, 11:02 CST observation review; 11:06 CST local tests.** Scope: offline transport/weather qualification only, not a game or production change. Parent main `a17914d6b1c4fc7dc78e980da99390e6ba3d6b2b`. MAP STABILITY STOP controls this work.

## Source register
| Field | Evidence / decision |
|---|---|
| Source | NOAA NDBC CHII2 Harrison-Dever Crib; fixed public shoreline point, no player or vessel tracking |
| Documentation | [Station](https://www.ndbc.noaa.gov/station_page.php?station=chii2), [native measurement definitions](https://www.ndbc.noaa.gov/faq/measdes.shtml), [real-time access guide](https://www.ndbc.noaa.gov/faq/rt_data_access.shtml) |
| Acquisition | [5-day text](https://www.ndbc.noaa.gov/data/5day2/CHII2_5day.txt) candidate; [45-day text](https://www.ndbc.noaa.gov/data/realtime2/CHII2.txt) manual qualification only; exact URLs required. No automatic fallback or polling implemented. |
| Type/coverage | Observed local wind from one stationary anemometer, not forecast, marine surface wind field, waves, route, flight, navigation or a simulated weather state. Direction true degrees, speed and gust m/s, timestamp UTC, missing MM. Height 25.9 m above site elevation; no extrapolation to 10 m or deck. NOAA GLERL station metadata; do not generalize to all Lake Michigan. |
| Rights | [NOAA library copyright guidance](https://library.noaa.gov/blogs/news-research-highlights/question-of-the-quarter-noaacopyright): generally US federal public domain with attribution; third-party credits must be checked. Confirm this station dataset's credits and redistribution eligibility before any public display, no endorsement. |
| Cost/auth | Public text accessed without key or purchase; no new cost. No provider account, API key, or terms acceptance. |
| Refresh / limits | Visible 45-day records spaced ten minutes. Proposed at most one shared upstream fetch per 10 minutes (conditional if supported), subject to provider limits, no retries on rate limit. Actual rate policy, CORS, stable availability, header/cache behaviour and SLA unverified. No production request, secret, or browser polling. |
| Evidence | Search intermediary open of 45-day text displayed most recent row 2026-12-29 14:00 UTC, previous 13:50 UTC. At 17:02 UTC the latest visible original observation was 182 minutes old. Wave fields MM. Search intermediary 5-day copy crawled earlier and latest visible Dec 25 19:20 UTC. These do **not** prove direct origin freshness/outage or live availability. Direct documentation reopen also returned inaccessible through the tool; station and units are based on indexed official descriptions. |
| Current classification | Discovered, local synthetic parser tested; actual direct source, display approval, cache, UI, map integration and live eligibility unverified. The observed excerpt is expired under review policy; never use it as current weather. |

## Bounded implementation / baseline vs result
No existing Chicago CHII2 adapter identified among the main/PR checks; #308 offshore Gulf wind, #540 Calumet water level, #408 ice, #289 Gulf currents remain independent. New pure module under experiments/mobility only. Baseline: no qualification of this fixed station. Result: whitelists exact two URLs; exact schema/units; finite strict UTC and no future, duplicate conflict, bounded bytes/rows; newest original timestamp only; no missing-value reconstruction. Thresholds (local screening assumptions, not NOAA QC): <=30 min fresh review; >30 to 90 min delayed review with no values; >90 min unavailable. Only freshest valid direction/speed are passed to offline review; missing gust stays null, invalid gust rejected. Explicit no gameplay or public display eligibility, waves null. Direction and magnitude bounds are local classroom guards, not official QC. No cache writer, fetch or game import. No raw source archive or personal data.

## Tests / reproduction
From repository root, Node v24.24.0:
```sh
node --check experiments/mobility/ndbc-chicago-wind-qualification.mjs
node --test experiments/mobility/ndbc-chicago-wind-qualification.test.mjs
TZ=America/Chicago node --test experiments/mobility/ndbc-chicago-wind-qualification.test.mjs
```
Local 12/12 passing in each timezone run. Synthetic values and generated 6480-row manual envelope, not a hardware/throughput or real weather validation. Timestamp-age reproduction uses only the visible original timestamp with synthetic wind; no data values from the provider retained. Bounded test checks stale reuse, malformed headers/rows, UTC calendar, duplicate conflicts, invalid/missing observations, provenance, byte/row limits and never-live flags. CI is PR-only/read-only, no network feed requests.

## Activation / stability hold
Main unchanged at inspection. All 25 workflow definitions at parent reviewed; existing production push lanes match main or specific other branches, not this reserve branch; no matching deployment PR workflow. Independent scheduled deployment hazards tracked #309/#314; not invoked or modified. Incident #347 remains unclosed as a release gate: last reported production Worker 5cabc03b-24da-45be-8c13-daee7dd51c0f, Cloudflare run 52565477580 and Azure run 52565477857 (636/646 passed, 7 failed, 3 skipped; browser 0/5 per incident evidence). Not a known-good recovery artifact. This pass did not reproduce a playable map failure; read-only site/API retrieval tool inaccessible, not a confirmed HTTP result. No production writes or release. No bundler/build wiring, screenshots, device test, WebGL/context recovery or gameplay regression claimed. Before any future runtime work: confirm direct fresh source and rights; implement shared bounded retry/cache and independent offline fallback; complete full build, map boot/movement/navigation/assets/context recovery on both desktop/mobile-emulated browser, reduced motion, graphics/interactions and explicit Howard approval of affected map release. Keep new data inactive. No map boundaries, saves, geometry or mission changes.

Aircraft and rail activation tracked separately #271/#286/#291; no provider calls, secret changes or feed changes in this experiment. 
