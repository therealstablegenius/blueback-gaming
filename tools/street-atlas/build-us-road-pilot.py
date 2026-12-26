"""Build a road-only WGS84 reference pack from a cached Census TIGER/Line ZIP."""
import argparse
import hashlib
import json
import math
import re
import subprocess
from pathlib import Path


def extract(archive, bounds):
    coords = [str(value) for value in bounds]
    result = subprocess.run(
        ["ogr2ogr", "-f", "GeoJSON", "/vsistdout/", "/vsizip/" + str(archive.resolve()),
         "-t_srs", "EPSG:4326", "-spat", *coords, "-spat_srs", "EPSG:4326",
         "-clipdst", *coords, "-select", "LINEARID,FULLNAME,MTFCC"],
        check=True, capture_output=True, text=True,
    )
    features = []
    for feature in json.loads(result.stdout)["features"]:
        props = feature["properties"]
        if props["MTFCC"] not in {"S1100", "S1200", "S1400"} or not (props["FULLNAME"] or "").strip():
            continue
        geometry = feature["geometry"]
        if geometry["type"] not in {"LineString", "MultiLineString"}:
            raise ValueError("Expected a line geometry after clipping")
        lines = geometry["coordinates"] if geometry["type"] == "MultiLineString" else [geometry["coordinates"]]
        west, south, east, north = bounds
        for line in lines:
            if len(set(map(tuple, line))) < 2:
                raise ValueError("Road line has no length")
            if any(not (west - 1e-9 <= lon <= east + 1e-9 and south - 1e-9 <= lat <= north + 1e-9)
                   for lon, lat in line):
                raise ValueError("Road coordinates escaped the WGS84 clip")
        features.append(feature)
    features.sort(key=lambda feature: feature["properties"]["LINEARID"])
    ids = {feature["properties"]["LINEARID"] for feature in features}
    if not ids or None in ids or len(ids) != len(features):
        raise ValueError("Expected nonempty, unique Census LINEARID values")
    return features


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("bounds", type=float, nargs=4, metavar=("WEST", "SOUTH", "EAST", "NORTH"))
    args = parser.parse_args()
    match = re.fullmatch(r"tl_2026_(\d{5})_roads\.zip", args.archive.name)
    if not match:
        parser.error("Use a named 2026 TIGER/Line county road archive")
    west, south, east, north = args.bounds
    if not (all(map(math.isfinite, args.bounds))
            and -180 <= west < east <= 180 and -90 <= south < north <= 90
            and east - west <= .25 and north - south <= .25):
        parser.error("Use a non-wrapping WGS84 rectangle at most 0.25 degrees per side")
    if args.archive.stat().st_size > 50 * 1024 * 1024:
        parser.error("County archive exceeds the pilot input budget (50 MiB)")
    features = extract(args.archive, args.bounds)
    payload = {
        "type": "FeatureCollection",
        "source": "https://www2.census.gov/geo/tiger/TIGER2026/ROADS/" + args.archive.name,
        "sourceRelease": "2026-10-14",
        "sourceSha256": hashlib.sha256(args.archive.read_bytes()).hexdigest(),
        "countyFips": match[1],
        "license": "U.S. government public domain",
        "bbox": args.bounds,
        "features": features,
    }
    args.output.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main()
