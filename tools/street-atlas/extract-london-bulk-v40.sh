#!/bin/sh
set -eu
# Run in the cache containing the downloaded london.pbf and supplied osmconf.ini.
ogr2ogr -f GeoJSON london-roads.geojson london.pbf lines --config OSM_CONFIG_FILE osmconf.ini -spat -0.1300 51.4985 -0.0725 51.5145 -where "highway IS NOT NULL AND name IS NOT NULL" -select "osm_id,osm_version,osm_timestamp,name,highway,bridge,layer,tunnel,covered,oneway,access,motor_vehicle,vehicle,junction,foot,bicycle,service,width,surface,lanes,area,indoor,ford" -lco COORDINATE_PRECISION=7
