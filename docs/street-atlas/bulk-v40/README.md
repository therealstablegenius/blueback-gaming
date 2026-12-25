# Bulk centerline and ribbon candidate v40 (2026-12-24 CST)

Base: 158d57112818144cc281f2eac1a25b007aabe1a9; published v39 atlas is the authoritative identity ledger. No earlier source record, game-space association, or boundary is modified.

## Evidence

- London first: dated Geofabrik Greater London OSM extract (125 MiB, SHA-256 e9750eb6b42d05d3e6ebd79e572cbf4813fede1adf73f12a57694b309f11c289); 6,004 named road features intersect the v39 play box. Exact previous source way ID, normalized name, positive-length clipped overlap, and reference within 20 m required. 603 of 625 nonbundled identities recovered, 2,589 source ways, 376 multi-way identities, largest reference-to-source line offset 8.665 m. 22 unresolved. 64 apparently new normalized names held (including potential aliases, yards, paths, stairs, restrictions); none counted. © OpenStreetMap contributors, ODbL 1.0: https://www.openstreetmap.org/copyright.
- Kansas City: six TIGER2026 county roads and two Census place archives, all eight exact v29 recorded byte sizes and SHA-256 hashes verified. 66,086 source features examined; every one of the remaining 2,411 metro identities has matched exact ID, normalized source name and positive clipped jurisdiction overlap, 4,084 source segments, 546 multi-segment identities. Largest reference-to-source line offset 0.006 m. 71 nonmatching segment spellings omitted, **not** inferred aliases. U.S. Census Bureau public-domain data: https://www.census.gov/about/policies/quality/copyright.html.
- 3,014 additional source-cached identities of the prior 3,632 identification-only backlog, 6,673 source segments; 618 remain without equivalent source geometry. **9,581 identities unchanged, 419 short of 10,000.** 5,949 already had bundled or sampled live source geometry; the additional source-only cache is a separate category, not runtime integration. 776 bundled and 792 gameplay-sampled remain unchanged.

## Outputs

The review package contains the full canonical 9,581-identity CSV, SQLite with source segments and MultiLineStrings keyed by existing identity, source ledgers and manifests, two metro catalogs and gate.json, plus 24 chunked JSON ribbon buffers. Fixed WGS84 tangent-plane anchors match the actual current game projection. No new coordinate system or physical player location.

The exporter uses independent flat segment quads (9 m illustrative widths) instead of unbounded miters or false connectivity. London exports 162 identities with 370 eligible lines; 2,219 source ways are held for class, grade, access or direction review. KC exports 2,411 identities with 4,093 clipped lines; TIGER does not establish grade or lane widths. 2,573 preview identities, 145,772 vertices and 72,886 positive-winding triangles. These are **offline preview mesh buffers, not a live road replacement**. Do not use the meshes for collision, lane guidance, or route navigation until terrain, junctions, access and actual desktop/mobile walks/drives are independently checked.

The checker verifies exact prior keys/sources, bounds, reference distances, geometry hashes, SQLite integrity, geometry/index/UV/winding/width and chunk hashes. No new identities or permissions. Runtime sample counts and geometry do not change. No deployment has taken place for this source-only candidate.

## Reproduce

Run the v39 ordinal reconciliation to generate the canonical KC CSV:
```sh
python tools/street-atlas/reconcile-kc-ordinal-aliases.py --canonical-kc CACHE/kc-canonical.csv
```
Use the archive URLs/hashes in the manifests; place the eight exact TIGER archives under CACHE as county and place-state zip names. Obtain the dated London PBF via the recorded Geofabrik URL and extract the named highway lines inside bbox with GDAL (select only source way IDs, names, timestamps, versions, highway and road restriction/grade fields). The package includes the exact OSM config and extraction command. Then:
```sh
/usr/bin/python3 tools/street-atlas/bulk-backfill-v40.py CACHE OUTPUT ldn
/usr/bin/python3 tools/street-atlas/bulk-backfill-v40.py CACHE OUTPUT kc
/usr/bin/python3 tools/street-atlas/check-bulk-backfill-v40.py OUTPUT
python tools/street-atlas/export-bulk-ribbons-v40.py OUTPUT RELEASE CACHE/kc-canonical.csv
python tools/street-atlas/check-bulk-ribbons-v40.py RELEASE
```

The compressed road-only source evidence files in `source-cache/` are a retained versioned review cache (not published game assets). Verify SHA256SUMS, decompress them to OUTPUT without discarding existing prior evidence, and copy kc-manifest.json and ldn-manifest.json into OUTPUT to replay the checker without contacting providers. The CSV/SQLite review export contains every v39 identity with prior references/mapping statuses, but full multi-line geometry fields are supplied only for this new source-backed cohort; the earlier source evidence remains in its original versioned files. The compressed London subset is provided under ODbL 1.0 with attribution above; the KC subset is public-domain U.S. Census data.
