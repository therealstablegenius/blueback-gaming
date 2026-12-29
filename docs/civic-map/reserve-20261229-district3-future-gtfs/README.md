# District 3 — future static RideKC transit reference (2026-12-29)
**Reserve offline GIS only. No live integration, menu change, geometry change, deployment, or route claim.**

Source: Kansas City Area Transportation Authority, [RideKC static GTFS](https://ridekc.org/static-gtfs), accessed 2026-12-29. [RideKC open data terms](https://ridekc.org/open-data/): free use, as-is, no guarantees; attribution retained. Feed version Jan2027_20261221. SHA-256 4420dd93cec3ecc63f1604f435472b584df084f02a346c54ca48946ebd604299; 1,654,576 bytes. WGS84 EPSG:4326 points; America/Chicago schedule; dates 2027-01-03 through 2027-04-03 only. This feed is already published but **is not the active schedule on 2026-12-29**. Do not present as live availability, routes, arrival estimates, accessibility guarantees, or validated game navigation. No private or player locations.

Official District 3 polygon and 58 prior tour stops from the existing reserve audit #607; polygon hash recorded in summary. Intersected source stop coordinates with that polygon (not a change to playable boundaries). 2,249 source stops; 31 routes; 3,920 trips; 169,275 stop-time rows, 3 calendar services. 687 district stop IDs and 18 distinct route IDs with scheduled boarding/alighting references. Independent raw-feed join and spatial predicate reconciliation passed for all 687, direct WGS84 nearest point comparison for all 58 prior map stops (same geodesic library, independently reversed endpoints): 16 within 100 m, 36 within 250 m, 54 within 500 m. Direct distances are not accessible/validated walking paths. Source wheelchair labels copied, not verified. No geometry-ready road/route graph claimed. New actual integration = zero civic resources, zero stops. Raw ZIP included in Library package to reproduce.

From this directory:
```sh
python derive.py gtfs.zip .
python validate.py gtfs.zip .
```
Python dependencies: shapely, pyproj. Review future feed validity before any activation. Existing KC map stability stop governs every runtime release. No paid API, personal data, or live network/provider operation.

Full offline package (raw feed, 687 source geometry points, source polygon, prior stops, replay and evidence): https://chatgpt.com/library?file_id=libfile_fde3_f-1e6c83e55ed481918a99cd36a0f5b576_5b02d22908b48191bfdd13f99fffdb44&account_id=personal . Repository subset intentionally excludes bulk source ZIP and geometry; use the archive for replay. SHA256SUMS covers the archived originals.
