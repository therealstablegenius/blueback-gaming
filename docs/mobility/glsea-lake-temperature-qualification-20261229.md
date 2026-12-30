# Lake Michigan GLSEA daily temperature — reserve source qualification, 2026-12-29

**Status:** discovered; synthetic contract implemented and native-tested; no raw feed download, validated parser, provider approval, cache, live adapter, runtime integration or deployment. This isolates the experiment from all game maps and protects the 2026-12-29 map stability stop.

## Source register
| Field | Evidence / decision |
|---|---|
| Provider & product | NOAA GLERL CoastWatch Great Lakes Surface Environmental Analysis (GLSEA), daily lakewide mean for Lake Michigan only |
| Documentation | https://coastwatch.glerl.noaa.gov/satellite-data-products/great-lakes-surface-environmental-analysis-glsea/ ; https://coastwatch.glerl.noaa.gov/satellite-data-products/lake-surface-temperature/ ; https://coastwatch.glerl.noaa.gov/statistics/average-surface-water-temperature-glsea/ |
| Coverage & class | Great Lakes, daily derived satellite analysis; experiment limits scope to Lake Michigan lakewide aggregate, not a point measurement, a harbor, river, airport, forecast, or instantaneous observation |
| Data access | Official statistics page lists ACSPO GLSEA daily average text data in Celsius/Fahrenheit; linked file https://apps.glerl.noaa.gov/coastwatch/ftp/glsea/avgtemps/glsea-temps_1024_3.dat could not be retrieved in this environment. Raw schema and current value not verified. |
| Rights | NOAA generally permits reuse of US government public-domain data subject to source-specific exceptions; confirm upstream satellite/data rights, attribution and no endorsement before redistribution. https://library.noaa.gov/blogs/news-research-highlights/question-of-the-quarter-noaacopyright ; https://oceanservice.noaa.gov/about/faq.html |
| Cost / keys | Public documentation accessible without login; no purchase or key provisioned. Actual data endpoint access/cost terms/key requirements not independently confirmed. |
| Cadence | Daily analysis; no provider polling limit verified. Proposed maximum one retrieval per day in shared server cache, contingent on source rights, availability and provider guidance. No request from gameplay. |
| Timestamp / freshness | Underlying data may be temporally combined, smoothed or filled. Analysis calendar date is not sample time or publication time. Current observation freshness and publication lag unknown. |
| CORS / endpoint | Not tested; availability of raw product unknown. Prefer server-side cache only after acceptance. No browser polling. |
| Offline safety | No transport runtime imports, network requests, config, game physics or map layer modifications. All values fictional synthetic fixtures. |

## Reproducible qualification
Synthetic normalized contract (not a parser for the official format): fixed product, region, provenance, units, derived-analysis source class, max 366 date rows. Exact UTC Gregorian day strings and explicit review day, reject invalid/future/duplicate dates and malformed values. No substitution of yesterday for a missing day. The two-day review cutoff is an engineering test policy, **not NOAA freshness/SLA**. Synthetic bounded range -2 to 40 °C is a broad input sanity envelope, not a NOAA or real-operation limit. Celsius/Fahrenheit may be converted explicitly. Even an accepted result always has unknown sample age/publication time, no observed temperature, no local harbor condition, and both live/runtime eligibility false.

Baseline: no Lake Michigan GLSEA daily-temperature qualification experiment was identified in the open PR keyword search (CoastWatch, surface temperature, GLERL); existing ice, wind, water-level and wave efforts are distinct. Result: 16 native cases passed in default and America/Chicago timezone with Node v24.24.0, including boundary cases and ordering; no source payload or actual weather/temperature observations validated. Reproduce:
```sh
node --test experiments/mobility/glsea-lake-temperature-qualification.test.mjs
TZ=America/Chicago node --test experiments/mobility/glsea-lake-temperature-qualification.test.mjs
```

## Gates still blocked
Verify raw official schema, rights and attribution for upstream data, actual availability, publication/source dates and latency, CORS, max body size, shared cache and refresh limits, retry/429 behavior, revision handling, stale/offline UI and strict separation from simulated vessel dynamics. Independently characterize spatial/temporal data limitations (lakewide vs harbor). Full repository build, actual desktop and mobile-emulated map boot/controls/movement/navigation/assets/WebGL recovery, reduced motion and graphics regression remain unverified for a future runtime candidate. No map-affecting release without Howard's specific approval.
