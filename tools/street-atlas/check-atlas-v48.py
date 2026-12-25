"""Verify the bounded London geometry batch and the first U.S. road pilot."""
import csv
import hashlib
import json
import re
import runpy
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ATLAS = ROOT / "docs/street-atlas"

# Replay the previous release's identity, alias and overlap reconciliation.
runpy.run_path(str(Path(__file__).with_name("check-atlas-v47.py")))

review = json.loads((ATLAS / "sources/london-v48-road-review-2026-12-25.json").read_text())
pack_file = ATLAS / "london-v48-integrated.json"
pack = json.loads(pack_file.read_bytes())
gate = json.loads((ATLAS / "london-v48-gate.json").read_text())
retained = [way for way in review["ways"] if not way["hold"]]

assert gate["centerlinePackSha256"] == hashlib.sha256(pack_file.read_bytes()).hexdigest()
assert gate["newIdentities"] == gate["newlyMapped"] == 0
assert gate["sourceWays"] == len(retained) == len(pack["ways"])
assert sorted({way["street"] for way in retained}) == pack["names"]
assert set(gate["heldWays"]) == {str(way["source_id"]) for way in review["ways"] if way["hold"]}
assert hashlib.sha256((ROOT / gate["cityProfile"]).read_bytes()).hexdigest() == gate["cityProfileSha256"]
assert gate["playableBboxWgs84"] == review["play_box"]
with (ATLAS / "ldn.csv").open(newline="") as inventory:
    affected = {row["street_key"] for row in csv.DictReader(inventory) if "v48" in row["mapping"]}
assert affected == {way["street_key"] for way in retained}

runtime = (ROOT / "axiom0-casino/floor/truth-ave-atlas.js").read_text()
literal = re.search(r"const londonV48Ways = \[\n(.*?)\n\];", runtime, re.S)[1]
assert [json.loads(line.strip().removesuffix(",")) for line in literal.splitlines()] == pack["ways"]
west, south, east, north = review["play_box"]
for (osm_id, name, line, width), way in zip(pack["ways"], retained, strict=True):
    assert [osm_id, name, line, width] == [way["source_id"], way["street"].upper(), way["geometry"], way["width"]]
    assert all(west < lon < east and south < lat < north for lon, lat in line)
assert set(gate["layouts"]) == {"desktop", "touch"}
for layout in gate["layouts"].values():
    checks = layout["sourceCheckpoints"]
    assert checks["total"] == checks["exact"] == gate["baselineCheckpoints"]["total"]
    assert checks["blocked"] == checks["roundtripFailures"] == 0

region_dir = ATLAS / "us-regions"
coverage = json.loads((region_dir / "coverage-v1.json").read_text())
states = coverage["states"]
assert len(states) == len({state["fips"] for state in states.values()}) == 51
assert states["DC"]["fips"] == "11"
assert {abbr for abbr, state in states.items() if state["liveAtlasRegions"]} == {"AK", "KS", "MO"}

for key, metadata in coverage["pilotPacks"].items():
    assert key in states[metadata["state"]]["pilotPacks"]
    pilot_file = region_dir / metadata["geometryFile"]
    assert hashlib.sha256(pilot_file.read_bytes()).hexdigest() == metadata["geometrySha256"]
    pilot = json.loads(pilot_file.read_bytes())
    assert pilot["sourceSha256"] == metadata["sourceSha256"]
    assert pilot["source"] == metadata["sourceUrl"]
    assert pilot["bbox"] == metadata["bbox"] and metadata["crs"] == "EPSG:4326"
    assert not metadata["contributesToPlayableInventory"]
    assert metadata["runtimeMapped"] == metadata["gameplayVerified"] == 0
    features = pilot["features"]
    assert metadata["features"] == len(features) == len({f["properties"]["LINEARID"] for f in features})
    west, south, east, north = pilot["bbox"]
    for feature in features:
        geometry = feature["geometry"]
        lines = [geometry["coordinates"]] if geometry["type"] == "LineString" else geometry["coordinates"]
        assert geometry["type"] in {"LineString", "MultiLineString"}
        for line in lines:
            assert len(set(map(tuple, line))) >= 2
            assert all(west - 1e-9 <= lon <= east + 1e-9 and south - 1e-9 <= lat <= north + 1e-9 for lon, lat in line)
print(f"v48: {len(retained)} London source ways and {len(states)} U.S. jurisdictions indexed")
