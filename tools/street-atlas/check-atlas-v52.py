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
runpy.run_path(str(Path(__file__).with_name("check-atlas-v51.py")))

review = json.loads((ATLAS / "sources/london-v52-road-review-2026-12-25.json").read_text())
pack_file = ATLAS / "london-v52-integrated.json"
pack = json.loads(pack_file.read_bytes())
gate = json.loads((ATLAS / "london-v52-gate.json").read_text())
retained = [way for way in review["ways"] if not way["hold"]]

assert gate["centerlinePackSha256"] == hashlib.sha256(pack_file.read_bytes()).hexdigest()
assert gate["newIdentities"] == 0 and gate["newlyMapped"] == 0 and gate["existingIdentitiesExtended"] == 49
assert gate["sourceWays"] == len(retained) == len(pack["ways"])
assert sorted({way["street"] for way in retained}) == pack["names"]
assert set(gate["heldWays"]) == {str(way["source_id"]) for way in review["ways"] if way["hold"]}
assert hashlib.sha256((ROOT / gate["cityProfile"]).read_bytes()).hexdigest() == gate["cityProfileSha256"]
assert gate["playableBboxWgs84"] == review["play_box"]
with (ATLAS / "ldn.csv").open(newline="") as inventory:
    affected = {row["street_key"] for row in csv.DictReader(inventory) if "v52" in row["mapping"]}
assert affected == {way["street_key"] for way in retained}

runtime = (ROOT / "axiom0-casino/floor/truth-ave-atlas.js").read_text()
literal = re.search(r"const londonV52Ways = \[\n(.*?)\n\];", runtime, re.S)[1]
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
    assert layout["preexistingCheckpoints"] == {"total": 205, "exact": 205, "blocked": 0, "roundtripFailures": 0}

print(f"v52: {len(retained)} verified partial London source ways; {gate['existingIdentitiesExtended']} existing identities extended")
