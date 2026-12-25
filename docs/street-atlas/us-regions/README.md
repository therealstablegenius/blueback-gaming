# United States 3D GIS coverage ledger

The first [coverage ledger](coverage-v1.json) indexes all 50 states and Washington, DC using the Census Bureau's 2026 TIGER/Line state file. It links existing atlas regions in Alaska, Kansas and Missouri. Coverage for those states is limited to the listed local regions. The Kansas City metro spans two states, so use the parent atlas for its deduplicated counts.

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
