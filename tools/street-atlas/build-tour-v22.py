"""Build identification-only inventory from clipped map-worker and OSM API extracts."""
import argparse
from collections import defaultdict
import csv
import hashlib
import io
import json
import math
from pathlib import Path
import re
import unicodedata
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]
ATLAS = ROOT / "docs/street-atlas"
PROFILE = (ROOT / "axiom0-casino/floor/werewolf-tour.js").read_text()
STREET_CLASSES = {
    "motorway", "trunk", "primary", "secondary", "tertiary", "unclassified",
    "residential", "living_street", "pedestrian",
}
CITIES = {
    "cpt": ("Cape Town", "CAPE_TOWN"),
    "dxb": ("Dubai", "DUBAI"),
    "tyo": ("Tokyo", "TOKYO"),
}
OSM_MAP = "https://api.openstreetmap.org/api/0.6/map?bbox="
CAPE_SOURCE = "https://github.com/therealstablegenius/blueback-gaming/blob/938ee954ac3359ed226bb7d69329fe110a605996/maps/streets/af-cape-town.json"
FIELDS = ("street_key municipality street game_spaces source_id source_url source_date "
          "all_source_ids source_spellings latitude longitude game_x_m game_z_m frame "
          "mapping verification added").split()


def profile(code):
    name, constant = CITIES[code]
    source = PROFILE.split(f"const {constant} = {{", 1)[1].split("\n};", 1)[0]
    south, west, north, east = map(float, re.search(r"bbox: BOX\(([^)]+)", source)[1].split(","))
    lat, lon = map(float, re.search(r"anchor: \{ lat: ([\d.-]+), lon: ([\d.-]+)", source).groups())
    return name, (west, south, east, north), (lon, lat)


def project(lon, lat, anchor):
    lon0, lat0 = anchor
    phi = math.radians(lat0)
    e2 = 0.00669437999014
    scale = math.sqrt(1 - e2 * math.sin(phi)**2)
    return (math.radians(lon - lon0) * 6378137 / scale * math.cos(phi),
            -math.radians(lat - lat0) * 6378137 * (1 - e2) / scale**3)


def clipped_parts(line, bounds, anchor):
    west, south, east, north = bounds
    parts = []
    for (lon, lat), (end_lon, end_lat) in zip(line, line[1:]):
        dx, dy = end_lon - lon, end_lat - lat
        low, high = 0, 1
        for value, delta, minimum, maximum in ((lon, dx, west, east), (lat, dy, south, north)):
            if delta:
                enter, leave = sorted(((minimum - value) / delta, (maximum - value) / delta))
                low, high = max(low, enter), min(high, leave)
            elif not minimum < value < maximum:
                low, high = 1, 0
        if low >= high:
            continue
        start = [round(lon + dx * low, 9), round(lat + dy * low, 9)]
        end = [round(lon + dx * high, 9), round(lat + dy * high, 9)]
        if math.dist(project(*start, anchor), project(*end, anchor)) < .01:
            continue
        if parts and parts[-1][-1] == start:
            parts[-1].append(end)
        else:
            parts.append([start, end])
    return parts


def reference(parts, anchor):
    edges = [(math.dist(project(*a, anchor), project(*b, anchor)), a, b)
             for line in parts for a, b in zip(line, line[1:])]
    if sum(length for length, *_ in edges) < 1:
        return None
    length, a, b = max(edges)
    lng, lat = ((a[i] + b[i]) / 2 for i in range(2))
    return length, lng, lat


def identity(name):
    name = unicodedata.normalize("NFKC", name).casefold()
    name = re.sub(r"[.'’]", "", name)
    words = re.sub(r"[^\w]+", " ", name).split()
    suffixes = {"road": "rd", "street": "st", "avenue": "ave", "boulevard": "blvd",
                "drive": "dr", "lane": "ln", "place": "pl", "court": "ct",
                "terrace": "ter", "crescent": "cres", "square": "sq"}
    if words:
        words[-1] = suffixes.get(words[-1], words[-1])
    return "_".join(words)


def write_extract(code, ways, inputs):
    _, bounds, anchor = profile(code)
    retained = []
    for way in sorted(ways, key=lambda way: way["id"]):
        parts = clipped_parts(way["line"], bounds, anchor)
        if reference(parts, anchor):
            retained.append({**{k: v for k, v in way.items() if k != "line"}, "parts": parts})
    meta = {"bounds": bounds, "license": "ODbL 1.0", "credit": "© OpenStreetMap contributors",
            "licenseUrl": "https://www.openstreetmap.org/copyright", "inputs": inputs}
    write = json.dumps(meta, ensure_ascii=False, separators=(",", ":"))[:-1] + ',"ways":[\n'
    write += ",\n".join(json.dumps(w, ensure_ascii=False, separators=(",", ":")) for w in retained)
    (ATLAS / f"sources/{code}-v22.json").write_text(write + "\n]}\n")


def osm_ways(files):
    ways, inputs = {}, []
    for path in files:
        data = path.read_bytes()
        root = ET.fromstring(data)
        box = root.find("bounds").attrib
        url = OSM_MAP + ",".join(box[key] for key in ("minlon", "minlat", "maxlon", "maxlat"))
        inputs.append({"url": url, "retrieved": "2026-12-23", "sha256": hashlib.sha256(data).hexdigest()})
        nodes = {node.get("id"): [float(node.get("lon")), float(node.get("lat"))]
                 for node in root.iterfind("node")}
        for way in root.iterfind("way"):
            tags = {t.get("k"): t.get("v") for t in way.iterfind("tag")}
            if tags.get("highway") not in STREET_CLASSES or not tags.get("name"):
                continue
            if tags.get("area") == "yes" or tags.get("indoor") == "yes" or tags.get("access") in {"no", "private", "customers"}:
                continue
            ident = way.get("id")
            refs = [node.get("ref") for node in way.iterfind("nd")]
            if any(ref not in nodes for ref in refs):
                continue
            if ident in ways and ways[ident]["version"] >= int(way.get("version")):
                continue
            ways[ident] = {"id": ident, "name": tags["name"], "kind": tags["highway"],
                           "url": f"https://www.openstreetmap.org/way/{ident}",
                           "date": way.get("timestamp"), "version": int(way.get("version")),
                           "tags": {k: tags[k] for k in ("name:en", "alt_name", "oneway", "ref",
                                                        "bridge", "tunnel", "layer", "covered") if k in tags},
                           "line": [nodes[ref] for ref in refs]}
    return ways.values(), inputs


def cape_ways(path):
    data = path.read_bytes()
    city = json.loads(data)
    assert city["id"] == "af-cape-town" and "ODbL 1.0" in city["license"]
    inputs = [{"url": CAPE_SOURCE, "retrieved": city["fetched"], "sha256": hashlib.sha256(data).hexdigest()}]
    return [{**w, "id": str(w["id"]), "url": CAPE_SOURCE, "date": city["fetched"]}
            for w in city["ways"] if w["kind"] in STREET_CLASSES], inputs


def inventory(code):
    city, bounds, anchor = profile(code)
    layer = json.loads((ATLAS / f"sources/{code}-v22.json").read_text())
    assert tuple(layer["bounds"]) == bounds and layer["license"] == "ODbL 1.0"
    groups = defaultdict(list)
    # The upper and lower Dubai roads use D71. Keep the upper deck as evidence
    # under the same identity but never infer a junction from their proximity.
    aliases = {"Heerengracht Boulevard": "Heerengracht", "Heerengracht Street": "Heerengracht",
               "شارع المركز المالي - المستوى العلوي": "شارع المركز المالي",
               "22b شارع": "شارع 22ب", "35b شارع": "شارع 35b",
               "47 Street": "شارع 47", "8 Street": "8 شارع", "8c Street": "8c شارع",
               "شارع الدرر": "شارع الدرار", "طريق السطوة": "شارع السطوة",
               "公園通り(勤労福祉会館前)": "公園通り",
               "オルガン坂(勤労福祉会館前)": "オルガン坂",
               "道玄坂(道玄坂上)": "道玄坂",
               "青山通り(金王坂)": "青山通り",
               "代々木公園通り;五輪橋": "代々木公園通り"}
    ids = set()
    for way in layer["ways"]:
        assert way["id"] not in ids, way["id"]
        ids.add(way["id"])
        for part in way["parts"]:
            assert all(bounds[0] - 1e-9 <= x <= bounds[2] + 1e-9 and
                       bounds[1] - 1e-9 <= y <= bounds[3] + 1e-9 for x, y in part)
        ref = reference(way["parts"], anchor)
        assert ref
        name = aliases.get(way["name"], way["name"])
        groups[identity(name)].append((name, way, ref))
    output = io.StringIO()
    writer = csv.writer(output, lineterminator="\n")
    writer.writerow(FIELDS)
    holds = {
        "Lower Street": "Clipped geometry coincides with Cullinan Street. Separate identity pending",
        "Sachs Street": "Clipped geometry coincides with Upper Bloem Street. Separate identity pending",
    } if code == "cpt" else {}
    counted = 0
    for key, ways in sorted(groups.items()):
        name, way, (_, lon, lat) = max(ways, key=lambda w: (
            w[0] == w[1]["name"], w[1]["id"].isdigit(), w[2], w[1]["id"]
        ))
        x, z = project(lon, lat, anchor)
        spellings = set()
        for _, record, _ in ways:
            spellings.add(record["name"])
            for alias in (record.get("en"), record.get("tags", {}).get("name:en"), record.get("tags", {}).get("alt_name")):
                if alias:
                    spellings.add(alias)
        hold = holds.get(name)
        counted += not hold
        writer.writerow([f"{code}-{key}", city, name, f"Kansas City Werewolf in {city}", way["id"],
                         way["url"], way["date"], "|".join(w["id"] for _, w, _ in ways),
                         "|".join(sorted(spellings)), f"{lat:.7f}", f"{lon:.7f}", f"{x:.2f}", f"{z:.2f}",
                         code, "Identity hold" if hold else "Identified only",
                         hold or "Clipped named source centerline; rendering, access, levels and gameplay unverified",
                         "v22"])
    print(f"{city}: {counted} identities, {len(groups) - counted} held, {len(ids)} source ways")
    return output.getvalue()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--cape", type=Path)
    parser.add_argument("--cape-osm", nargs="+", type=Path)
    parser.add_argument("--dubai", nargs="+", type=Path)
    parser.add_argument("--tokyo", nargs="+", type=Path)
    options = parser.parse_args()
    sources = {"cpt": options.cape, "dxb": options.dubai, "tyo": options.tokyo}
    for code, path in sources.items():
        if path:
            ways, inputs = cape_ways(path) if code == "cpt" else osm_ways(path)
            if code == "cpt" and options.cape_osm:
                more_ways, more_inputs = osm_ways(options.cape_osm)
                by_id = {way["id"]: way for way in [*ways, *more_ways]}
                ways, inputs = by_id.values(), [*inputs, *more_inputs]
            write_extract(code, ways, inputs)
        rows = inventory(code)
        table = ATLAS / f"{code}.csv"
        if path:
            table.write_text(rows)
        else:
            assert table.read_text() == rows, table
