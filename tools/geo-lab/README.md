# Blueback Earth Geo Lab · 26 December 2026

Open Blueback-Earth-Geo-Lab.html locally. The 40 activities are small demonstrations. The four Missouri windows use TIGER/Line 2026 source features. Common vertices and approximate local metric transforms support the simulated paths. No road access, connectivity, lane, grade, parcel or emergency validation. No new playable inventory credit.

## Asset register

Use pack/assets.json for GLB checksums, counts and bounds. Coordinates are meters, X east, Y up, Z south. Airport origins and AEQD definitions are in MCI.json and MKC.json. JSON runway endpoint tuples are east, north and elevation in meters. Each terrain tile spans 6.4 km square, with 10, 40 and 160 m sample spacing. Airport elevations use reported feet converted to meters. Terrain heights use the USGS DEM. Treat their alignment as approximate. Runway planes interpolate between ends and can intersect terrain. No collision certification. The preview emphasizes runway overlays. Class B sectors use MSL meters and 5 m simplification. Area A is held for surface coverage. Unplaced generic props and glyphs were constructed locally. No real-world prop placement implied.

Public reference sources retrieved 26 December 2026

- FAA NASR https://www.faa.gov/air_traffic/flight_info/aeronav/aero_data/NASR_Subscription/2026-12-24
- https://nfdc.faa.gov/webContent/28DaySub/extra/24_Dec_2026_CSV.zip saved input /tmp/faa.zip
- https://nfdc.faa.gov/webContent/28DaySub/2026-12-24/class_airspace_shape_files.zip saved input /tmp/class.zip
- https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/13/TIFF/current/n40w095/USGS_13_n40w095.tif saved input /tmp/kc.tif
- https://cdn.proj.org/us_noaa_g2018u0.tif NOAA GEOID18 SHA256 fa9a407ac7ee3f5a3694008e4bcd09ce9cc250452f0c3b11700a4960340abce2. The MCI example uses a nearest geoid offset of -32.4635 m at the anchor for approximate NAVD88 alignment. No complete epoch or WGS84 to NAD83 realization transform. No generic MSL or AGL conversion.
- https://nasstatus.faa.gov/api/airport-status-information read only. No scheduled services.
- https://data.kcmo.org/api/views/dmnp-9ajg KCPD public domain 2025. pack/reports.json stores exact query and cell counts. Each cell counts distinct report numbers with reported locations in that cell. Do not sum as unique city totals. KC grid origin -94.5,39.1 with approximate east/north factors 86600 and 111132 m/degree. Two display meters per report. Threshold 20. No safety inference.
- https://cde.ucr.cjis.gov/LATEST/summarized/state/MO/violent-crime?from=01-2025&to=12-2025 statewide FBI series independent of KC report counts.
- U.S. Census Bureau https://www2.census.gov/geo/tiger/TIGER2026/ROADS/ with URLs and SHA256 in roads.json.
- No live feeds or commercial map services are required. No official endorsement. Simulation only.

## Optional loopback service

In world use Node 24, npm install, bash prepare.sh and a Python 3.12 virtual environment with pip install -r requirements.txt. From world run node testdb.mjs for a fresh in-memory PGlite PostGIS instance. After ready, in a separate shell there run

    DATABASE_URL=postgresql://postgres@127.0.0.1:55439/postgres python -m uvicorn broker:app --host 127.0.0.1 --port 18579

Open http://127.0.0.1:18579/preview/ . Empty is expected until synthetic samples arrive. Use only disposable local databases. The SQL schema is a fresh install. No authenticated production interface. The fixture uses experimental single-connection multiplexing. Do not expose it. Run python check.py and with Playwright installed run CHROME=/path/to/chromium python browser.py against the fresh fixture. Run node test.mjs for interpolation. Tests write synthetic rows. Stop both services after testing.

Subscribe with the full returned scope, max_seq and cursor_ts as since_ts. max_seq controls replay. Repeat the same query on reconnect and retain the original snapshot body for 304 responses. A truncated snapshot needs a narrower scope. Each batch has rows with individual H3 IDs, plus ID tombstones. Resnapshot on scope changes, gaps or overflow. The change log is unpruned and serialized, intended for short disposable tests. Before production add retention and reset handling, authorization, strict source time and coordinate validation, ingestion consent checks and load testing. No persistent capture of players.

## Rebuilding assets

Input archives are external. Run airports.py and terrain.py with the listed temporary inputs, then meshes.py, counts.py, props.py and validate.py. Dependencies include GDAL, NumPy, trimesh, shapely and mapbox-earcut. Run from this directory with pack present. The optional road extractor expects the Blueback repository layout and local source ZIP directory. Build.py uses the repository national asset and state ledgers. The delivered HTML needs no rebuild.
