## National road assets v31 · 2026-12-26

The [asset inventory](national-road-assets-v31.json) supplements coverage v27 with four additional county packages. It indexes 25 county packages and three highway references. Keep each incremental version, including the North Carolina v2 batch in the v77 checkpoint. [State coverage](state-coverage-v31.csv) records 2,674 of 3,144 county archives. The checkpoint reports 11,911,234 distinct eligible county LINEARIDs after deduplication across states. These are reference features only. No runtime activation or playable street credit.

# Coverage v20 — Arizona, Nevada, New Mexico and South Dakota

[Coverage ledger v20](coverage-v20.json) supersedes v19; 130 of 131 county archives independently validated (Douglas County NV 32005 returned rejected HTML on repeated requests; Oklahoma 40067 previously held). 974,951 eligible distinct source LINEARIDs, 967,380 additional against all prior references, 976,606 county associations, 1,225,455 line parts, 1,005,546.894818 km summed source-association length. 9,411,236 deduplicated eligible county LINEARIDs across 2,141 distinct county archives, 37 states plus DC, 35 states plus DC complete at archive level, 24 duplicate archive associations retained without double credit. [Manifest](az-nv-nm-sd-county-roads-v1-manifest.json) · [validation](az-nv-nm-sd-county-roads-v1-validation.json) · [cross-pack validation](coverage-v20-validation.json). No playable, runtime or gameplay credit. Outer London alias-review reference and 25 Missouri I-70 centerline start references recorded separately; none activated in Genine.

---

# Coverage v19 — Florida and South Carolina county roads, London tiles and I-70 rail reference

[Coverage ledger v19](coverage-v19.json) supersedes v18 without dropping evidence. All 113 county ZIPs (67 FL, 46 SC) validated, with 923,410 eligible source LINEARIDs (FL 656,724; SC 266,686), 908,114 new versus prior reference sources, 924,393 county associations, 975,239 line parts and 603,847.9945 km summed source lengths. County-local endpoint diagnostics 1,388,391 nodes and 522,810 components are not an access-verified or merged navigation graph. Thirteen packs cover 2,011 distinct county ZIPs and 2,035 pack associations (24 identical Maryland revalidations), 33 states plus DC (32 states plus DC complete at archive level), 8,436,672 deduplicated eligible county LINEARIDs. Oklahoma 40067 remains held.

[FL/SC manifest](fl-sc-county-roads-v1-manifest.json) · [validation](fl-sc-county-roads-v1-validation.json) · [Missouri corridor public rail manifest](mo-i70-rail-v1-manifest.json) · [London outer reference tiles](../sources/london-v66-tiles-manifest.json). All new assets are reference-only, not playable or gameplay verified.

---

# Coverage v18 — Atlantic county road reference and Missouri I-70 linear water

[Coverage ledger v18](coverage-v18.json) supersedes [v17](coverage-v17.json), preserving v16 and prior records. All 54 county archives in Delaware, District of Columbia, Maine, Maryland and New Hampshire independently validated. 442,661 eligible source LINEARIDs, 220,036 not in prior reference sources, 442,875 county associations, 455,544 line parts and 265,751.751045 km summed association length. County-local endpoint diagnostics: 662,687 nodes / 247,299 components; not a merged or grade-aware navigation graph. Twelve county packs now cover 1,898 distinct county archives, 31 states plus DC (30 states plus DC complete); 1,922 archive-pack associations including 24 checksum-identical Maryland revalidations, and 7,513,312 deduplicated eligible county LINEARIDs. Oklahoma 40067 remains held. [Manifest](atlantic-five-jurisdiction-roads-v1-manifest.json) · [validation](atlantic-five-jurisdiction-roads-v1-validation.json).

Complementary I-70 hydrography: 12 official TIGER/Line 2026 linear water archives, 1,007 source IDs and 1,046 line parts. 175 planar crossings with the pinned game spine are review candidates only; not verified bridges, access, routes or terrain. [Manifest](mo-i70-linearwater-v1-manifest.json) · [validation](mo-i70-linearwater-v1-validation.json).

v17 preserved: 125 county archives in CT, MA, NJ, NY, RI, VT; 899,396 eligible source IDs, 875,287 additions versus all prior references. [Manifest](northeast-six-state-roads-v1-manifest.json) · [validation](northeast-six-state-roads-v1-validation.json). London's outer topology evidence and the shared civic statistical/urban area packages are recorded as reference-only. All new sections contribute zero playable identities, runtime-mapped geometry or gameplay-verified coverage.

---

# Coverage v16 — Michigan and North Dakota county road references

[Coverage ledger v16](coverage-v16.json) supersedes v15. All 83 Michigan and 53 North Dakota archives independently validated (136 total). 505,292 eligible source LINEARIDs; 498,258 additional versus all older reference packs, 509,037 county associations, 644,678 source line parts and 560,607.570036 km summed association length. County-local endpoint diagnostics: 807,290 nodes / 257,354 components; not a routable graph. Ten packs now cover 1,743 county archives, 22 states (21 complete), with 6,384,837 deduplicated eligible county LINEARIDs. Jefferson County, Oklahoma (FIPS 40067) remains held; no new named playable identity. [Manifest](mi-nd-county-roads-v1-manifest.json) · [validation](mi-nd-county-roads-v1-validation.json). KC v63 replay adds no national road integration or new playable identities; its existing identity geometry crosswalk is separate.

---

# Coverage v14 — Alabama and Mississippi county road references

[Coverage ledger v14](coverage-v14.json) supersedes v13, preserving earlier evidence. All 67 Alabama and 82 Mississippi county TIGER/Line 2026 All Roads archives acquired and independently validated. 611,466 observed distinct source LINEARIDs, 553,775 eligible geometry IDs (AL 312,384; MS 241,425; 34 shared), 542,356 new vs all prior reference IDs, 555,054 county associations, 611,353 line parts, 460,115.524895 km summed source association length. 859,047 exact endpoint nodes and 314,018 components summed by county, not a merged navigation graph. Eight county packs now cover 1,448 archives across 18 states (17 complete at source archive level), 5,337,659 deduplicated eligible county LINEARIDs. Oklahoma Jefferson County 40067 remains held. No new playable identities, runtime or gameplay verification. [Manifest](al-ms-county-roads-v1-manifest.json) · [validation](al-ms-county-roads-v1-validation.json).

---

# Coverage v13 — Kentucky and Tennessee county road references

[Coverage ledger v13](coverage-v13.json) supersedes v12, preserving prior evidence. All 120 Kentucky and 95 Tennessee county TIGER/Line 2026 All Roads archives verified. Oklahoma Jefferson County 40067 retry again failed and remains held. The indexed archive date is 2026-10-06, not a field survey date. 601,028 observed distinct source LINEARIDs, 545,498 eligible geometry IDs (KY 235,565, TN 309,999, 66 shared), 523,201 additional over all prior reference IDs, 547,064 county associations, 601,767 line parts and 451,223.04542 km summed source association length. 868,046 exact endpoint nodes and 337,447 endpoint components summed by county, not a merged navigation graph. Independent checksum, WGS84, length, association and topology diagnostics passed. The seven county reference packs now cover 1,299 archives across 16 states (15 complete at source archive level), with 4,783,953 distinct eligible county source LINEARIDs; these are not unique streets and add no playable identities. [Manifest](ky-tn-county-roads-v1-manifest.json) · [validation](ky-tn-county-roads-v1-validation.json).

---

# Coverage v12 — Arkansas/Oklahoma county roads and national civic school districts

[Coverage ledger v12](coverage-v12.json) supersedes v11 without deleting source evidence. 151 additional official 2026 TIGER/Line All Roads county archives validated (Arkansas 75; Oklahoma 76). Oklahoma Jefferson County 40067 held after two rejected responses. 624,506 distinct eligible source LINEARIDs, 612,379 incremental vs previous reference memberships; 628,371 county associations, 825,221 line parts, 598,058.364057 summed county association km. 1,084 county-equivalent archives across 14 states cumulatively (13 complete at source archive level, all 10 I-70 states). [Manifest](ar-ok-county-roads-v1-manifest.json) · [validation](ar-ok-county-roads-v1-validation.json). Reference-only WGS84 geometry, no confirmed route, spawn, access, grade, lane or game activation.

Shared civic reference: 13,310 valid generalized 2025 Census school district polygons from three national cartographic archives. All 50 states, DC and five territories. See [manifest](../../civic-map/sources/civic-school-boundaries-v1-manifest.json). Statistical boundaries, not precise legal school attendance areas, and no new civic runtime resources. Both packs are stored separately; archive identifiers and SHA-256 checksums in the ledger. Neither adds playable street identity credit.

---

# Indiana and Ohio county road reference v1

All 180 official 2026 Census All Roads archives validated: 718,556 unique eligible source LINEARIDs, 701,185 additional vs prior national primary/secondary and Missouri, Kansas, Illinois and I-70 corridor reference IDs. 723,968 county associations, 1,143,855 line parts and 612,337.293319 km summed clipped length. Counts are not street names or unique route length. Endpoint-only diagnostics are not a routed network; direction, grades, lanes, access and spawn suitability remain unverified. No activation or new playable identities. [Coverage v9](coverage-v9.json) · [manifest](in-oh-county-roads-v1-manifest.json) · [independent validation](in-oh-county-roads-v1-validation.json). The saved package includes the per-county geometry, exact membership, directory timestamps and reproducible bounded-download/build/validation scripts.

# Kansas and Illinois county road reference v1

All 207 Census 2026 All Roads county archives (105 KS and 102 IL) have validated WGS84 reference geometry: 649,281 unique eligible LINEARIDs, of which 636,068 are additional vs the prior national highway/primary, Missouri county and I-70 corridor geometry membership. 655,838 county associations, 1,041,979 parts and 718,596.487417 km summed association length. These are source feature IDs, not distinct playable street names. See [coverage v8](coverage-v8.json), [manifest](ks-il-county-roads-v1-manifest.json), [validation](ks-il-county-roads-v1-validation.json). All 50 states and DC retain the separate highway reference coverage. No activated playable map, road direction, grade, access, routing or spawn certification. The saved archive contains on-demand county chunks and replay scripts. The shared package is not a civic runtime resource.

# Missouri county road reference v1

All 115 Missouri county-equivalent 2026 TIGER/Line All Roads archives were acquired with CRC and SHA-256 provenance. 432,499 geometry-ready source LINEARIDs after explicit class exclusions, 415,558 additional vs the prior Missouri state highway and I-70 corridor packs, 435,577 county associations and 586,879 line parts. 3,078 IDs overlap multiple counties. [Coverage v7](coverage-v7.json) · [manifest](mo-county-roads-v1-manifest.json) · [validation](mo-county-roads-v1-validation.json). Data is county-chunked, WGS84, reference-only, with no game activation or confirmed legal public access. Endpoint diagnostic is not a navigable graph. Source files, replay scripts and checksums are in the saved package; county data excludes private-service and unsupported classes.

# National primary and secondary highways v3

All 50 states and DC now have geometry-ready reference chunks from the [2026 TIGER/Line PRISECROADS bulk directory](https://www2.census.gov/geo/tiger/TIGER2026/PRISECROADS/). See [coverage v6](coverage-v6.json), [manifest](us-state-highways-v3-manifest.json), [validation](us-state-highways-v3-validation.json). This is reference geometry only; no in-game activation or navigable routes. All 262,814 source IDs are separate from playable identities. The archive checksum and Library file ID are in the ledger. Reproduce using the v3 builder and validator in tools/street-atlas.

# United States 3D GIS coverage ledger

The [current coverage ledger](coverage-v5.json), building on [v4](coverage-v4.json), [v2](coverage-v2.json) and [v1](coverage-v1.json), indexes all 50 states and Washington, DC using the Census Bureau's 2026 TIGER/Line state file. It links existing atlas regions in Alaska, Kansas and Missouri. Coverage for those states is limited to the listed local regions. The Kansas City metro spans two states, so use the parent atlas for its deduplicated counts.

The [Lawrence pilot](ks-lawrence-road-pilot-v1.geojson) contains 94 named TIGER/Line road features clipped to a 0.021° × 0.022° rectangle in Douglas County, Kansas. Its source is EPSG:4269 and the output is WGS84 in GeoJSON longitude/latitude order. The pilot keeps original Census feature IDs, classes and names so later verification can group or disambiguate them without losing source evidence. It is a reference pack with zero runtime-mapped or gameplay-verified features. It contributes zero identities to the playable atlas.

The initial terrain reference is the USGS 3DEP 1/3 arc-second DEM. Select and verify the header and vertical datum of each actual tile before layering elevations. Alaska needs a separate product check where that DEM lacks coverage. No terrain tiles, building models, lanes, connectivity or road elevations have been generated for the pilot. [Census release](https://www.census.gov/geographies/mapping-files/time-series/geo/tiger-line-file.html) · [Census terms](https://www.census.gov/about/policies/open-gov/open-data.html) · [USGS 3DEP terrain catalog](https://data.usgs.gov/datacatalog/data/USGS%3A3a81321b-c153-416f-98b7-cc8e5f0e17c3)

To audit the jurisdiction index from the hashed state ZIP, extract its identifiers with GDAL. Exclude AS, GU, MP, PR and VI for the 50-state-plus-DC scope.

```sh
ogr2ogr -f CSV /vsistdout/ /vsizip/"$(realpath tl_2026_us_state.zip)" -select STATEFP,STUSPS,NAME
```

To reproduce the clipped centerlines with GDAL 3.10.3 using the local county ZIP and the hash in the ledger:

```sh
python tools/street-atlas/build-us-road-pilot.py tl_2026_20045_roads.zip /tmp/lawrence-roads.geojson -95.245 38.958 -95.224 38.980
cmp /tmp/lawrence-roads.geojson docs/street-atlas/us-regions/ks-lawrence-road-pilot-v1.geojson
```


## Missouri I-70 corridor reference pack

The [v1 manifest](mo-i70-corridor-v1/gate.json) indexes 12 compressed county chunks from the Census Bureau’s 2026 TIGER/Line All Roads shapefiles. Blueback clipped eligible source classes to a 1 km buffer on either side of the existing MoDOT-based Kansas City–St. Louis game route, miles 0–250.06. The chunks use WGS84 longitude/latitude. The clip and offsets use NAD83 / UTM zone 15N. Intersection with the Census county boundaries selected the 12 Missouri county-equivalent areas. Coverage excludes Kansas and Illinois.

The chunks retain 11,213 Census LINEARIDs in 11,272 clipped line parts, including 782 ramp parts and 59 highway service-drive parts. The compiler removed 12 identical same-ID duplicates and retains source name aliases. The 10,464 exact coordinate shapes total 5,161.932 km, including parallel carriageways and partially overlapping records. The endpoint-only diagnostic finds 15,927 nodes and 5,902 components. It does not split mid-line junctions, merge nearby endpoints, or infer grade, one-way travel, turn permission or public access. Source class alone does not establish access.

The Dec. 25 MoDOT query returned travelway 19 eastbound and 3506 westbound. Rebuilding with these paths reproduced the current game module byte-for-byte. The Census comparison found a like-named I-70 mainline within 25 m of 976 of 1,002 game GPS samples and within 50 m of 1,001. The 69.03 m outlier at game mile 238.75 is near the I-170 interchange. Its nearer records are I-170 (14.94 m, Census LINEARID 1107277040270) and an unnamed ramp (18.19 m, 1105072857663). Neither qualified as an I-70 match. The nearest eligible I-70 line was 1105072881513. This location is held for grade, direction and lane review. The comparison measures an averaged GPS spine against either Census carriageway. [MoDOT route layer](https://mapping.modot.org/arcgis/rest/services/BaseMap/RoadsDynamic/MapServer/1)

Blueback does not load these chunks during gameplay. They add zero playable identities, runtime-mapped streets or gameplay-verified coverage. The road geometry provides a reference for I-70 and Genine. Bridge decks, tunnels, turns, spawn suitability, terrain and other layers still require source evidence and local simulation.

Processed from Census TIGER/Line data. Archive URLs, release date, license, SHA-256 hashes and per-county IDs appear in the manifest. The reproducible build uses a bounded local cache for the 12 road archives and the national county ZIP (about 100 MiB together). The output excludes original ZIPs and address ranges. GDAL 3.10.3 reproduced the 12 gzip chunks and manifest byte-for-byte in the same environment. The checker verifies both compressed and decoded contents, count integrity, and route and ledger references.

```sh
/usr/bin/python3 tools/street-atlas/build-i70-corridor-pack.py /path/to/census-cache axiom0-casino/floor/i70-route.js /tmp/mo-i70-corridor-v1-replay
diff -rq docs/street-atlas/us-regions/mo-i70-corridor-v1 /tmp/mo-i70-corridor-v1-replay
python tools/street-atlas/check-i70-corridor-pack.py
```

## Missouri I-70 bare-earth terrain reference

The [v1 terrain gate](mo-i70-terrain-v1/gate.json) indexes 19 independent gzip chunks along existing game miles 0–250.06. The 40 m NAD83 / UTM zone 15N grid contains 503,898 valid cell centers in the 1 km-per-side buffer, with elevations from 72.1 m to 323.4 m. Outside-mask cells use a no-data sentinel. The independently compressed grids total 706,628 bytes. The compiler stores signed, little-endian 16-bit decimetres, in north-to-south rows with west-to-east columns. Quantization contributes at most 0.05 m relative to the downloaded raster sample. The 40 m grid spacing and encoding precision are separate from the source's vertical accuracy.

The U.S. Geological Survey's [3DEP Bare Earth DEM Dynamic service](https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer?f=pjson) reported publication through Dec. 21, 2026. Blueback fetched 19 bounded Float32 exports on Dec. 25, limiting the downloader to two concurrent requests and at most 2.5 MB per tile. Each export has a source URL and SHA-256. The reprojected exports specify the horizontal CRS. Their vertical datum remains unestablished. The published assets sample bare earth. A source-specific vertical datum and verified road-deck elevations are required before setting bridge heights, vehicle contact surfaces or Genine spawn poses. [USGS terms and attribution guidance](https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits)

The offline validator regenerates the corridor mask and checks each payload, grid origin and source URL. It confirms a valid terrain cell at all 1,002 existing game-spine checkpoints. For a byte-for-byte replay use the cached exports and service metadata identified in the manifest. Re-downloading later can return newer inputs from this dynamic service. GDAL 3.10.3 and the same gzip implementation reproduce the current pack.

```sh
/usr/bin/python3 tools/street-atlas/build-i70-terrain-pack.py /path/to/pinned-cache axiom0-casino/floor/i70-route.js /tmp/i70-terrain-replay --retrieved 2026-12-25
diff -rq docs/street-atlas/us-regions/mo-i70-terrain-v1 /tmp/i70-terrain-replay
/usr/bin/python3 tools/street-atlas/check-i70-terrain-pack.py
```

### Direction and grade follow-up

At game mile 238.75, separately length-normalized MoDOT eastbound and westbound checkpoints were 153.13 m apart. Their nearest like-named Census I-70 centerlines were 1.42 m and 0.19 m away, respectively. The existing averaged game marker measured 69.03 m from the nearest eligible line. The separate checkpoints corroborate direction-specific source geometry in this area. Their spacing reflects independent distance normalization and can include along-road displacement. The interchange remains held for a direction-aware route, grade, lane and collision check. [Five-checkpoint evidence](mo-i70-i170-direction-check-2026-12-25.json)

### National source acquisition

The cached 2026 Census Primary Roads archive contains 17,678 source features, including 5,645 interstate-coded features. The ledger records its extent, source URL, release, bytes and hash. These are source feature counts. The archive remains source-cached pending regional clipping, topology and runtime verification. [2026 TIGER/Line source release](https://www.census.gov/geographies/mapping-files/time-series/geo/tiger-line-file.html)


## Missouri I-70 areal hydrography reference

The [v1 water reference manifest](mo-i70-hydrography-v1-manifest.json) records 12 official TIGER/Line 2026 AREAWATER county archives and clipped geometry in the existing 1 km corridor from Kansas City to St Louis. All requested archives passed ZIP integrity and the GDAL replay matched the original chunks byte-for-byte. There are 926 source HYDROID IDs, 936 polygon parts and 15 distinct nonempty source name labels. The area sum is 9.789 km² (not union area). November/seasonal water levels, every waterbody, linear streams, road-deck elevation, navigation and bridge clearance are not verified. NAD83 source, NAD83 UTM Zone 15N clipping, WGS84 GeoJSON output. No live runtime mapped geometry, verified spawns or playable street identities are added. The separate source/cache ZIP is retained in the private Library, referenced in [coverage-v4](coverage-v4.json). Credit U.S. Census Bureau, TIGER/Line 2026. Source-specific terms are in the manifest.

## Ten I-70 states primary/secondary highway geometry reference (v2)

The [2026 TIGER/Line manifest](ten-i70-states-highways-v2-manifest.json) covers ten I-70 states (UT, CO, KS, MO, IL, IN, OH, WV, PA and MD), 64,074 distinct Census LINEARIDs, including 59,585 IDs not present in the previous national primary-roads archive. There are 64,110 state associations, 65,324 line parts and 369,933.677 km summed clipped source geometry, not unique network length. Missouri: 5,990 feature associations, 5,490 IDs additional to the national primary layer, 6,047 line parts. This is reference geometry for the states, not validated full I-70 route topology, lane direction, grade, legal access, safe spawn or activated gameplay. No playable street count changes. The per-state geometry was validated in full and reproduced byte-for-byte from the 10 pinned archives and existing national state/road source ZIPs; the 42 MiB reference archive is kept separately in Howard’s saved files (Library ID in coverage-v5). Reproduce using tools/street-atlas/build-i70-states-highways-v2.py and check-i70-states-highways-v2.py.

## Remaining five I-70 states county road geometry reference (v1)

All 239 official 2026 TIGER/Line All Roads county archives across Colorado, Utah, Pennsylvania, West Virginia and Maryland acquired and clipped by matching official county boundaries. NAD83 input, WGS84 longitude/latitude output; source release October 14, 2026, source archive dates and SHA-256 retained. 1,602,216 unique observed source IDs, 1,483,939 eligible source LINEARIDs with validated reference geometry (1,455,950 additional vs prior highway, national primary, Missouri, Kansas/Illinois, Indiana/Ohio and Missouri I-70 corridor references); 1,486,639 county associations, 1,611,863 line parts, 1,136,867.309851 km summed association length. All 239 chunks independently validated. 2,116,755 exact endpoint nodes and 719,051 components summed by county, not a turn-restricted or grade-aware navigation graph. State unique geometry counts: CO 271,672, UT 265,938, PA 501,189, WV 231,652, MD 213,549 (61 cross-state source IDs; not five independent counts).

Together with prior 502 county chunks, all 741 county-equivalent archives in the ten I-70 states have validated offline road reference packages. Not proof of complete road network coverage, current legal access, direction, interchange, road deck, route/spawn or gameplay. Zero playable identities or runtime mapped/verified geometry. Credit U.S. Census Bureau TIGER/Line. [Coverage v10](coverage-v10.json) · [manifest](i70-other-states-county-roads-v1-manifest.json) · [validation](i70-other-states-county-roads-v1-validation.json). The 294,592,578-byte separately saved archive has reproducible per-county gzip GeoJSONL chunks, source membership, scripts, terms, directory snapshot, state counts and checksums. No personal addresses or player GPS.

## Wisconsin and Minnesota county reference (v1; coverage v15)
All 159 TIGER2026 All Roads county archives acquired, CRC checked, clipped and independently validated: 640,347 observed distinct source IDs; 542,319 eligible geometry LINEARIDs (531,280 additional vs all earlier references); 547,387 county associations and 786,311 line parts. Minnesota 293,450, Wisconsin 248,888; 19 shared. 630,745.618543 km summed association length, 899,983 exact endpoint nodes and 296,764 components summed county-by-county; not connected routing, grade, directional or access validation. Cumulative nine county packs: 5,879,640 unique eligible source IDs, 1,607 archives, 20 states with references (19 complete, Oklahoma FIPS 40067 remains held). No new playable IDs or runtime geometry. U.S. Census Bureau TIGER/Line, source release 2026-10-14, NAD83 input, WGS84 output, terms and checksums in manifests. The separate saved package contains per-county gzip GeoJSONL, source membership, pinned provenance and replay/validation scripts. [Coverage v15](coverage-v15.json) · [manifest](wi-mn-county-roads-v1-manifest.json) · [validation](wi-mn-county-roads-v1-validation.json). The civic statistical area package is also referenced here; it is not a road source.

## National rail reference v96 — 2026-12-27
[Manifest](rail-reference-v96-manifest.json), [validation](rail-reference-v96-validation.json), [state coverage](rail-state-coverage-v96.csv), [saved package receipt](rail-reference-v96-library.json). 111,781 unique Census source rail IDs, all 50 states/DC plus Puerto Rico, 2,875,338 vertices in 23 bounded offline chunks. 3,147 Missouri-associated IDs; 193 I-70 reference-band overlaps carried forward. Reference only; not live operations, map activation, access, crossings or road identities.
