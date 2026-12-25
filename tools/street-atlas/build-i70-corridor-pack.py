#!/usr/bin/env python3
"""Build road-reference chunks from cached Census ZIPs along Blueback's Missouri I-70 spine."""

import argparse
from collections import Counter
import gzip
import hashlib
import json
import math
from pathlib import Path
import re

from osgeo import gdal, ogr, osr


CENSUS_BASE = "https://www2.census.gov/geo/tiger/TIGER2026/"
COUNTY_ARCHIVE = "tl_2026_us_county.zip"
SOURCE_RELEASE = "2026-10-14"
CORRIDOR_METRES = 1000
METRIC_EPSG = 26915
ROAD_CLASSES = {
    "S1100": "limited-access primary road",
    "S1200": "secondary highway or connecting road",
    "S1400": "local road",
    "S1500": "vehicular trail, access unverified",
    "S1630": "ramp",
    "S1640": "highway service drive",
    "S1710": "pedestrian trail, access unverified",
    "S1730": "alley, access unverified",
}
I70_NAME = re.compile(r"^(?:i|interstate)(?:\s+(?:hwy|highway|route))?\s+70(?:\s+[ew])?$")


def normalize(name):
    return " ".join(re.sub(r"[^\w]+", " ", name.casefold()).split())


def projection(code):
    result = osr.SpatialReference()
    result.ImportFromEPSG(code)
    result.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
    return result


def transformed(geometry, operation):
    result = geometry.Clone()
    if result.Transform(operation):
        raise ValueError("Coordinate transform failed")
    return result


def digest(content):
    return hashlib.sha256(content).hexdigest()


def open_archive(path):
    if not path.is_file() or not 0 < path.stat().st_size <= 120_000_000:
        raise ValueError(f"Missing or oversized Census archive: {path}")
    dataset = ogr.Open("/vsizip/" + str(path.resolve()))
    if dataset is None or dataset.GetLayerCount() != 1:
        raise ValueError(f"Expected one Census shapefile in {path}")
    layer = dataset.GetLayer()
    if not layer.GetSpatialRef().IsSame(projection(4269)):
        raise ValueError(f"Expected NAD83 source coordinates in {path}")
    return dataset


def route_spine(path):
    source = path.read_bytes()
    blocks = re.findall(rb"^\s*\[(\d+\.\d+),(-\d+\.\d+),(\d+\.\d+)\],$", source, re.M)
    rows = [tuple(map(float, row)) for row in blocks]
    if len(rows) < 2 or rows[0][0] != 0 or any(
        a[0] >= b[0] for a, b in zip(rows, rows[1:])
    ) or any(not (-95 < lon < -89 and 38 < lat < 40) for _, lon, lat in rows):
        raise ValueError("Expected ordered Missouri mile, longitude and latitude samples")
    spine = ogr.Geometry(ogr.wkbLineString)
    for _, lon, lat in rows:
        spine.AddPoint_2D(lon, lat)
    return rows, spine, digest(source)


def parts(geometry):
    kind = ogr.GT_Flatten(geometry.GetGeometryType())
    if kind == ogr.wkbLineString:
        if geometry.GetPointCount() >= 2 and geometry.Length() > 0:
            yield geometry
    elif kind in {ogr.wkbMultiLineString, ogr.wkbGeometryCollection}:
        for child in geometry:
            yield from parts(child)
    elif kind not in {ogr.wkbPoint, ogr.wkbMultiPoint}:
        raise ValueError(f"Unexpected clipped road type: {geometry.GetGeometryName()}")


def json_bytes(data):
    return (json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n").encode()


def county_roads(layer, scope, to_metric, to_wgs84):
    rows = []
    for feature in layer:
        code = feature["MTFCC"]
        if code not in ROAD_CLASSES:
            continue
        road = transformed(feature.GetGeometryRef(), to_metric)
        clipped = road.Intersection(scope)
        if clipped is None:
            raise ValueError("GEOS clipping failed")
        name = (feature["FULLNAME"] or "").strip()
        source_id = feature["LINEARID"]
        if not source_id:
            raise ValueError("Missing Census LINEARID")
        for line in parts(clipped):
            coords = tuple(
                (round(lon, 7), round(lat, 7))
                for lon, lat in transformed(line, to_wgs84).GetPoints()
            )
            if len(set(coords)) >= 2:
                rows.append((source_id, name, code, coords, line.Clone()))
    rows.sort(key=lambda row: row[:4])
    return rows


def endpoint_components(edges):
    parent = {}

    def root(node):
        parent.setdefault(node, node)
        while parent[node] != node:
            parent[node] = parent[parent[node]]
            node = parent[node]
        return node

    for a, b in edges:
        parent[root(a)] = root(b)
    return len(parent), len({root(node) for node in parent})


def build(cache, route, out):
    gdal.UseExceptions()
    ogr.UseExceptions()
    wgs84, native, metric = (projection(code) for code in (4326, 4269, METRIC_EPSG))
    wgs_to_metric = osr.CoordinateTransformation(wgs84, metric)
    native_to_metric = osr.CoordinateTransformation(native, metric)
    metric_to_wgs = osr.CoordinateTransformation(metric, wgs84)
    rows, spine, route_hash = route_spine(route)
    scope = transformed(spine, wgs_to_metric).Buffer(CORRIDOR_METRES)
    bounds = cache / COUNTY_ARCHIVE
    county_data = open_archive(bounds)
    counties = county_data.GetLayer()
    counties.SetAttributeFilter("STATEFP = '29'")
    counties.SetSpatialFilter(transformed(scope, osr.CoordinateTransformation(metric, native)))
    coverage = []
    for county in counties:
        county_geometry = transformed(county.GetGeometryRef(), native_to_metric)
        if county_geometry.Intersection(scope).GetArea() > 0:
            coverage.append((county["GEOID"], county["NAMELSAD"]))
    if not coverage:
        raise ValueError("No Missouri counties intersect the reference corridor")
    for fips, _ in coverage:
        if not (cache / f"tl_2026_{fips}_roads.zip").is_file():
            raise ValueError(f"Missing road archive for intersecting county {fips}")

    seen = set()
    source_ids = set()
    geometry_lengths = {}
    collected = []
    chunks = []
    classes = Counter()
    edges = []
    named_interstate = []
    length = 0.0
    duplicate_parts = 0
    for fips, name in sorted(coverage):
        archive = cache / f"tl_2026_{fips}_roads.zip"
        roads = open_archive(archive)
        layer = roads.GetLayer()
        layer.SetSpatialFilter(transformed(scope, osr.CoordinateTransformation(metric, native)))
        features = []
        for source_id, label, code, coords, raw in county_roads(layer, scope, native_to_metric, metric_to_wgs):
            shape_key = min(coords, coords[::-1])
            key = (source_id, shape_key)
            if key in seen:
                duplicate_parts += 1
                continue
            seen.add(key)
            source_ids.add(source_id)
            classes[code] += 1
            length += raw.Length()
            geometry_lengths.setdefault(shape_key, raw.Length())
            edges.append((coords[0], coords[-1]))
            if code == "S1100" and I70_NAME.fullmatch(normalize(label)):
                named_interstate.append(raw)
            features.append({
                "type": "Feature",
                "properties": {"LINEARID": source_id, "FULLNAME": label or None, "MTFCC": code},
                "geometry": {"type": "LineString", "coordinates": coords},
            })
        if not features:
            raise ValueError(f"No clipped road features in {name}")
        filename = f"{fips}.geojson.gz"
        raw = json_bytes({"type": "FeatureCollection", "features": features})
        payload = gzip.compress(raw, compresslevel=9, mtime=0)
        collected.append((filename, payload))
        chunks.append({
            "countyFips": fips, "county": name, "file": filename, "parts": len(features),
            "bytes": len(payload), "sha256": digest(payload), "geojsonSha256": digest(raw),
            "sourceId": archive.stem, "sourceURL": CENSUS_BASE + "ROADS/" + archive.name,
            "sourceSHA256": digest(archive.read_bytes()),
        })
    if not named_interstate:
        raise ValueError("No source-named Interstate 70 mainline geometry")
    offsets = []
    for mile, lon, lat in rows:
        point = ogr.Geometry(ogr.wkbPoint)
        point.AddPoint_2D(lon, lat)
        point.Transform(wgs_to_metric)
        offset = min(point.Distance(road) for road in named_interstate)
        if not math.isfinite(offset) or offset < 0:
            raise ValueError(f"Invalid I-70 map comparison at mile {mile}")
        offsets.append((offset, mile))
    nodes, components = endpoint_components(edges)
    manifest = {
        "version": 1, "region": "Missouri I-70, Kansas City to St. Louis",
        "status": "geometry-ready-reference", "sourceRelease": SOURCE_RELEASE,
        "license": "U.S. government public domain. Credit U.S. Census Bureau; processed extract.",
        "sourceTerms": "https://www2.census.gov/geo/pdfs/maps-data/data/tiger/tgrshp2026/TGRSHP2026_TechDoc_Ch1.pdf",
        "countySourceURL": CENSUS_BASE + "COUNTY/" + COUNTY_ARCHIVE,
        "countySourceSHA256": digest(bounds.read_bytes()),
        "outputCRS": "WGS84 GeoJSON longitude, latitude",
        "sourceCRS": "EPSG:4269", "clipCRS": f"EPSG:{METRIC_EPSG}",
        "bufferMetres": CORRIDOR_METRES, "routeMileRange": [rows[0][0], rows[-1][0]],
        "routePath": "axiom0-casino/floor/i70-route.js", "routeSHA256": route_hash,
        "roadClasses": ROAD_CLASSES, "chunks": chunks,
        "counts": {
            "countyAreas": len(chunks), "distinctSourceLinearIds": len(source_ids),
            "lineParts": len(edges), "duplicateSameSourcePartsRemoved": duplicate_parts,
            "linePartsByMTFCC": dict(sorted(classes.items())),
            "sourceLineLengthKmIncludingCoincidentAliases": round(length / 1000, 3),
            "exactDistinctShapes": len(geometry_lengths),
            "exactShapeLengthKmIncludingParallelLines": round(sum(geometry_lengths.values()) / 1000, 3),
            "endpointNodes": nodes, "endpointComponents": components,
            "playableIdentitiesAdded": 0, "runtimeMapped": 0, "gameplayVerified": 0,
        },
        "mainlineComparison": {
            "method": "nearest named S1100 I-70 centerline in metric space, either carriageway",
            "samples": len(rows), "namedI70LineParts": len(named_interstate),
            "within25m": sum(offset <= 25 for offset, _ in offsets),
            "within50m": sum(offset <= 50 for offset, _ in offsets),
            "maxOffsetMetres": round(max(offsets)[0], 2),
            "largestOffsets": [[round(distance, 2), mile]
                               for distance, mile in sorted(offsets, reverse=True)[:12]],
        },
    }
    out.mkdir(parents=True, exist_ok=True)
    for filename, payload in collected:
        (out / filename).write_bytes(payload)
    (out / "gate.json").write_bytes(json_bytes(manifest))
    print(json.dumps({**manifest["counts"], **manifest["mainlineComparison"]}, indent=2))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path)
    parser.add_argument("route", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    build(args.cache, args.route, args.output)
