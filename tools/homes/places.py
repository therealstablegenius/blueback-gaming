"""Schools, hospitals and grocery stores around Kansas City, saved once to places.json for ingest_bundle.py to measure from.

  python tools/homes/places.py places.json

Run it a few times a year on your own computer. The live site never asks these agencies for anything.
  schools    NCES, Public School Locations 2024-25 (public domain)
  hospitals  HIFLD hospitals, served by NASA; closed ones are left out
  groceries  USDA SNAP retailers: supermarkets, super stores and grocery stores that take SNAP, so a few stores are missing
Add your own places, such as shopping centers, with a places.csv in the market drop: kind,name,lat,lng
"""
import datetime
import json
import sys
import urllib.parse
import urllib.request
from pathlib import Path

BOX = "-94.95,38.70,-94.20,39.50"  # a little wider than the map, so homes at its edge still find the closest place
SOURCES = {
    "school": ("https://nces.ed.gov/opengis/rest/services/K12_School_Locations/EDGE_GEOCODE_PUBLICSCH_2425/MapServer/0", "name", None, "NCES, 2024-25"),
    "hospital": ("https://maps.nccs.nasa.gov/mapping/rest/services/hifld_open/public_health/FeatureServer/0", "name", lambda a: str(a.get("status", "")).upper() != "CLOSED", "HIFLD"),
    "grocery": ("https://services1.arcgis.com/RLQu0rK7h4kbsBq5/arcgis/rest/services/snap_retailer_location_data/FeatureServer/0", "store_name",
                lambda a: str(a.get("store_type", "")).strip().lower() in {"supermarket", "super store", "large grocery store", "medium grocery store", "grocery store"}, "USDA SNAP retailers"),
}


def get(url):
    with urllib.request.urlopen(url, timeout=60) as r:
        return json.loads(r.read())


def tidy(name):
    s = " ".join(str(name or "").split())
    return s.title().replace("'S", "'s") if s.isupper() else s


def fetch(kind, ask=get, market="kc"):
    box = {"kc": BOX, "stl": "-90.85,38.30,-90.00,39.10"}[market]
    url, name, keep, _ = SOURCES[kind]
    out, start = [], 0
    while True:
        q = {"where": "1=1", "geometry": box, "geometryType": "esriGeometryEnvelope", "inSR": "4326", "spatialRel": "esriSpatialRelIntersects", "outSR": "4326",
             "outFields": "*", "returnGeometry": "true", "resultOffset": str(start), "resultRecordCount": "1000", "f": "json"}
        d = ask(url + "/query?" + urllib.parse.urlencode(q))
        if d.get("error") or not isinstance(d.get("features"), list):
            raise ValueError(f"{kind}: the source answered with an error: {d.get('error')}")
        for f in d["features"]:
            a, g = {k.lower(): v for k, v in f["attributes"].items()}, f.get("geometry") or {}
            if g.get("x") is None or not a.get(name) or (keep and not keep(a)):
                continue
            out.append([kind, tidy(a[name])[:80], round(g["y"], 5), round(g["x"], 5)])
        start += len(d["features"])
        if not d.get("exceededTransferLimit") or not d["features"]:
            return out


def main():
    path = Path(sys.argv[1] if len(sys.argv) > 1 else "places.json")
    places = []
    for kind in SOURCES:
        found = fetch(kind)
        if len(found) < 5:
            sys.exit(f"[stop] Only {len(found)} of {kind} came back, so nothing was saved. The source may have changed.")
        print(f"[ok] {len(found)} {kind}")
        places += found
    path.write_text(json.dumps({"made": datetime.date.today().isoformat(), "sources": {k: v[3] for k, v in SOURCES.items()}, "places": places}, separators=(",", ":")), encoding="utf-8")
    print(f"[done] {len(places)} places in {path}")


if __name__ == "__main__":
    main()
