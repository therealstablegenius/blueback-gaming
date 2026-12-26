#!/usr/bin/env python3
"""Check the published I-70 reference files without network access or GDAL."""

from collections import Counter
import gzip
import hashlib
import json
from pathlib import Path
import re


ROOT = Path(__file__).resolve().parents[2]
PACK = ROOT / "docs/street-atlas/us-regions/mo-i70-corridor-v1"


def sha(data):
    return hashlib.sha256(data).hexdigest()


def check():
    manifest = json.loads((PACK / "gate.json").read_bytes())
    assert manifest["status"] == "geometry-ready-reference"
    assert sha((ROOT / manifest["routePath"]).read_bytes()) == manifest["routeSHA256"]
    counts = manifest["counts"]
    assert all(counts[key] == 0 for key in ("playableIdentitiesAdded", "runtimeMapped", "gameplayVerified"))
    classes = Counter()
    source_ids = set()
    records = set()
    shapes = set()
    filenames = set()
    for chunk in manifest["chunks"]:
        filename = chunk["file"]
        assert re.fullmatch(r"29\d{3}\.geojson\.gz", filename)
        assert filename == f'{chunk["countyFips"]}.geojson.gz' and filename not in filenames
        filenames.add(filename)
        packed = (PACK / filename).read_bytes()
        assert 0 < chunk["bytes"] == len(packed) < 512_000
        assert sha(packed) == chunk["sha256"]
        raw = gzip.decompress(packed)
        assert sha(raw) == chunk["geojsonSha256"]
        data = json.loads(raw)
        assert data["type"] == "FeatureCollection" and "crs" not in data
        assert len(data["features"]) == chunk["parts"] > 0
        for feature in data["features"]:
            props = feature["properties"]
            geo = feature["geometry"]
            assert feature["type"] == "Feature" and geo["type"] == "LineString"
            assert set(props) == {"FULLNAME", "LINEARID", "MTFCC"}
            assert props["LINEARID"].isdigit() and props["MTFCC"] in manifest["roadClasses"]
            line = tuple(map(tuple, geo["coordinates"]))
            assert len(set(line)) >= 2
            assert all(-95 < lon < -89 and 38 < lat < 40 for lon, lat in line)
            shape = min(line, line[::-1])
            identity = (props["LINEARID"], shape)
            assert identity not in records
            records.add(identity)
            shapes.add(shape)
            source_ids.add(props["LINEARID"])
            classes[props["MTFCC"]] += 1
    assert filenames == {path.name for path in PACK.glob("*.gz")}
    assert len(filenames) == counts["countyAreas"]
    assert len(records) == counts["lineParts"]
    assert len(shapes) == counts["exactDistinctShapes"]
    assert len(source_ids) == counts["distinctSourceLinearIds"]
    assert dict(classes) == counts["linePartsByMTFCC"]
    assert counts["exactShapeLengthKmIncludingParallelLines"] <= counts["sourceLineLengthKmIncludingCoincidentAliases"]
    ledger = json.loads((PACK.parent / "coverage-v2.json").read_bytes())
    entry = ledger["pilotPacks"][PACK.name]
    assert entry["manifestSHA256"] == sha((PACK / "gate.json").read_bytes())
    assert entry["status"] == manifest["status"] and entry["features"] == len(records)
    assert not entry["contributesToPlayableInventory"]
    print(f"{len(filenames)} chunks, {len(records)} unique source parts, {len(shapes)} exact shapes")


if __name__ == "__main__":
    check()
