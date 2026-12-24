# Sources

## NASA POWER sample

`samples/nasa-power-kansas-city-20251101.json` is the response as received. Its URL, retrieval time, units and SHA-256 are in `samples/nasa-power-kansas-city-20251101.source.json`.

- Request: https://power.larc.nasa.gov/api/temporal/hourly/point?parameters=T2M,WS10M,WD10M,PRECTOTCORR,ALLSKY_SFC_SW_DWN,RH2M,PS&community=RE&longitude=-94.5786&latitude=39.0997&start=20251101&end=20251101&format=JSON&time-standard=UTC
- Retrieved: 2026-12-24 02:06:59 UTC (December 23, 9:06 PM Eastern). HTTP 200, API v2.10.6.
- Units: temperature C, wind speed m/s, wind direction degrees, precipitation mm/hour, sunlight Wh/m^2, humidity %, pressure kPa.

The data was obtained from National Aeronautics and Space Administration (NASA) Langley Research Center's Prediction Of Worldwide Energy Resources (POWER) project funded through the NASA Earth Science Division. The data was obtained from the POWER Project's Hourly 2.10.6 version on 2026/12/24.

These are model and satellite estimates for a grid cell, not readings from a Kansas City weather station.

| Fact used | Page |
| --- | --- |
| Hourly API, parameters, UTC or local solar time (the default is local solar time, so requests set UTC) | https://power.larc.nasa.gov/docs/services/api/temporal/hourly/ |
| Missing values are -999 | https://power.larc.nasa.gov/docs/services/api/ |
| A time stamp marks the start of its hour | https://power.larc.nasa.gov/docs/faqs/other/ |
| Reference wording | https://power.larc.nasa.gov/docs/referencing/ |
| Meteorology comes from MERRA-2 and GEOS-IT | https://power.larc.nasa.gov/docs/methodology/data/sources_meteorology/ |
| CC BY 4.0 licence | https://power.larc.nasa.gov/llms.txt |

## Coordinates and sun

| Fact used | Page |
| --- | --- |
| WGS84 constants | https://epsg.io/7030-ellipsoid |
| GEOID18 at 39.1068, -94.5558: -32.535 m | https://geodesy.noaa.gov/api/geoid/ght?lat=39.1068&lon=-94.5558 |
| Solar position equations | https://gml.noaa.gov/grad/solcalc/calcdetails.html |
| Sun times for November 1, 2025 used in SUN-01 | https://aa.usno.navy.mil/api/rstt/oneday?date=2025-11-01&coords=39.0997,-94.5786&tz=0 |
| Terrain tile sources; no vertical datum stated | https://github.com/tilezen/joerd/blob/master/docs/data-sources.md and https://github.com/tilezen/joerd/issues/197 |

## Not real data

`examples/synthetic-streets.mjs` is made up for the demo.
