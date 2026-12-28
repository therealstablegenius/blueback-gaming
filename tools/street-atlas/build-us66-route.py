#!/usr/bin/env python3
"""Build the Route 66 centerlines for the KC-3D living map (Howard, 2026-12-28:
"Create a Route 66 end to end driving experience leaving from Chicago leaving
from stl leaving from Kansas City") from the OpenStreetMap road network,
routed by the public OSRM demo service — the same frozen-module shape as
i55/i35/i44-route.js ([miles, lon, lat] every quarter mile + a SOURCE record).

Three geometries:
  US66_ROUTE       Chicago -> Santa Monica, end to end. The drivable modern
                   shadow of the Mother Road: I-55 (Chicago-St. Louis), I-44
                   (St. Louis-Oklahoma City), I-40 (Oklahoma City-Barstow),
                   I-15/I-10 into Los Angeles and surface streets to the pier.
                   Where the historic alignment leaves the interstate (the
                   Kansas segment), the shadow stays on the interstate and
                   the segment is carried separately, named as what it is.
  US66_KS_SEGMENT  Joplin -> Galena -> Baxter Springs -> Miami: the 13-mile
                   Kansas crossing of the historic alignment itself, routed
                   on the surface roads that carry it (KS-66 / US-69A).
  US66_JOIN_ROUTE  Kansas City -> Joplin on I-49/US-71. Kansas City is NOT a
                   Route 66 town; this is the joiner — KC joins the Mother
                   Road at Joplin, and the module says so in its SOURCE.

Legs are fetched between consecutive named waypoints and joined before
resampling, so per-leg joins are exact and the total is the sum of the road.
Town mileages are projected from each town's public coordinates onto the
nearest route sample.
"""

from __future__ import annotations

import json
import math
import pathlib
import urllib.request

OSRM = "https://router.project-osrm.org/route/v1/driving/"
STEP_MI = 0.25
OUT = pathlib.Path(__file__).resolve().parents[2] / "axiom0-casino" / "floor"
RETRIEVED = "2026-12-28"

# (lon, lat) in driving order
MAIN_WAYPOINTS = [
    (-87.6298, 41.8781),    # Chicago, the Loop — the eastern terminus
    (-88.0817, 41.5249),    # Joliet, IL
    (-89.6501, 39.7817),    # Springfield, IL
    (-90.1994, 38.6332),    # St. Louis, MO
    (-93.2923, 37.2090),    # Springfield, MO
    (-94.5133, 37.0842),    # Joplin, MO
    (-95.9923, 36.1540),    # Tulsa, OK
    (-97.5164, 35.4676),    # Oklahoma City, OK
    (-101.8313, 35.1989),   # Amarillo, TX
    (-103.7278, 35.1717),   # Tucumcari, NM
    (-106.6504, 35.0844),   # Albuquerque, NM
    (-108.7426, 35.5285),   # Gallup, NM
    (-111.6513, 35.1982),   # Flagstaff, AZ
    (-114.0719, 35.0222),   # Kingman, AZ
    (-117.0228, 34.8958),   # Barstow, CA
    (-117.2898, 34.1083),   # San Bernardino, CA
    (-118.4957, 34.0100),   # Santa Monica, CA — the pier, end of the trail
]
KS_WAYPOINTS = [
    (-94.5133, 37.0842),    # Joplin, MO
    (-94.6395, 37.0757),    # Galena, KS
    (-94.7356, 37.0236),    # Baxter Springs, KS
    (-94.8773, 36.8745),    # Miami, OK (rejoins the I-44 shadow's country)
]
JOIN_WAYPOINTS = [
    (-94.5786, 39.0997),    # Kansas City, MO — City Hall
    (-94.5133, 37.0842),    # Joplin, MO — where KC joins Route 66
]

# (name, state, lat, lon) in westbound order on the main line
MAIN_TOWNS = [
    ("Chicago", "IL", 41.8781, -87.6298),
    ("Joliet", "IL", 41.5249, -88.0817),
    ("Springfield", "IL", 39.7817, -89.6501),
    ("St. Louis", "MO", 38.6332, -90.1994),
    ("Springfield", "MO", 37.2090, -93.2923),
    ("Joplin", "MO", 37.0842, -94.5133),
    ("Miami", "OK", 36.8745, -94.8773),
    ("Tulsa", "OK", 36.1540, -95.9923),
    ("Oklahoma City", "OK", 35.4676, -97.5164),
    ("Amarillo", "TX", 35.1989, -101.8313),
    ("Adrian", "TX", 35.2739, -102.6646),
    ("Tucumcari", "NM", 35.1717, -103.7278),
    ("Santa Rosa", "NM", 35.1033, -104.6820),
    ("Albuquerque", "NM", 35.0844, -106.6504),
    ("Gallup", "NM", 35.5285, -108.7426),
    ("Holbrook", "AZ", 34.9023, -110.1665),
    ("Winslow", "AZ", 35.0242, -110.6974),
    ("Flagstaff", "AZ", 35.1982, -111.6513),
    ("Seligman", "AZ", 35.3256, -112.8744),
    ("Kingman", "AZ", 35.0222, -114.0719),
    ("Needles", "CA", 34.8483, -114.6144),
    ("Barstow", "CA", 34.8958, -117.0228),
    ("San Bernardino", "CA", 34.1083, -117.2898),
    ("Santa Monica", "CA", 34.0100, -118.4957),
]
KS_TOWNS = [
    ("Joplin", "MO", 37.0842, -94.5133),
    ("Galena", "KS", 37.0757, -94.6395),
    ("Baxter Springs", "KS", 37.0236, -94.7356),
    ("Miami", "OK", 36.8745, -94.8773),
]
JOIN_TOWNS = [
    ("Kansas City", "MO", 39.0997, -94.5786),
    ("Joplin", "MO", 37.0842, -94.5133),
]


def fetch_leg(a, b):
    url = f"{OSRM}{a[0]},{a[1]};{b[0]},{b[1]}?overview=full&geometries=geojson&steps=false"
    with urllib.request.urlopen(url, timeout=120) as response:
        data = json.load(response)
    if data.get("code") != "Ok":
        raise ValueError(f"OSRM refused a leg: {data.get('code')}")
    return data["routes"][0]["geometry"]["coordinates"]


def fetch(waypoints):
    pts = []
    for a, b in zip(waypoints, waypoints[1:]):
        leg = fetch_leg(a, b)
        pts.extend(leg if not pts else leg[1:])
    return pts


def hav_mi(a, b):
    (lo1, la1), (lo2, la2) = a, b
    p1, p2 = math.radians(la1), math.radians(la2)
    dp = math.radians(la2 - la1)
    dl = math.radians(lo2 - lo1)
    h = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 3958.8 * 2 * math.asin(math.sqrt(h))


def resample(points):
    """[miles, lon, lat] every STEP_MI along the geometry, ends included."""
    out = [[0.0, points[0][0], points[0][1]]]
    acc = 0.0
    next_mark = STEP_MI
    for i in range(1, len(points)):
        a, b = points[i - 1], points[i]
        seg = hav_mi(a, b)
        while acc + seg >= next_mark:
            t = (next_mark - acc) / seg if seg else 0.0
            lon = a[0] + (b[0] - a[0]) * t
            lat = a[1] + (b[1] - a[1]) * t
            out.append([round(next_mark, 2), lon, lat])
            next_mark += STEP_MI
        acc += seg
    total = round(acc, 2)
    if out[-1][0] != total:
        out.append([total, points[-1][0], points[-1][1]])
    return out, total


def town_miles(rows, towns):
    """Each town's mileage = the miles of the sample nearest its coordinates."""
    out = []
    for name, st, lat, lon in towns:
        best = min(rows, key=lambda r: hav_mi((r[1], r[2]), (lon, lat)))
        out.append({"name": name, "state": st, "lat": lat, "lon": lon, "miles": best[0]})
    out.sort(key=lambda t: t["miles"])
    return out


def emit(fname, exports):
    lines = ["/** Generated by tools/street-atlas/build-us66-route.py; do not hand-edit. */"]
    for name, value in exports:
        if name.endswith("_SOURCE"):
            lines.append(f"export const {name} = Object.freeze({json.dumps(value)});")
        elif name.endswith("_TOWNS") or name.endswith("_SEGMENT_TOWNS"):
            rows = ",\n".join("  " + json.dumps(t) for t in value)
            lines.append(f"export const {name} = Object.freeze([\n{rows},\n]);")
        else:
            lines.append(f"export const {name} = Object.freeze([")
            lines += [f"  [{m:.2f},{lon:.7f},{lat:.7f}]," for m, lon, lat in value]
            lines.append("]);")
    (OUT / fname).write_text("\n".join(lines) + "\n")


def main():
    geo = fetch(MAIN_WAYPOINTS)
    rows, total = resample(geo)
    towns = town_miles(rows, MAIN_TOWNS)
    ks_geo = fetch(KS_WAYPOINTS)
    ks_rows, ks_total = resample(ks_geo)
    ks_towns = town_miles(ks_rows, KS_TOWNS)
    source = {
        "authority": "OpenStreetMap contributors, routed by OSRM (public demo service)",
        "layer": "https://router.project-osrm.org/route/v1/driving/",
        "road": "US Route 66, Chicago to Santa Monica — the drivable modern shadow: I-55, I-44, I-40, I-15/I-10 and Los Angeles surface streets to the Santa Monica Pier",
        "waypoints": [list(w) for w in MAIN_WAYPOINTS],
        "retrieved": RETRIEVED,
        "sampleMiles": STEP_MI,
        "method": "routed leg by leg through the named waypoints, legs joined, resampled evenly by haversine distance; town mileages projected onto the nearest sample",
        "totalMiles": total,
        "historicNote": "The historic alignment and the modern shadow part company in places. The Kansas segment (Joplin-Galena-Baxter Springs-Miami) is carried separately as US66_KS_SEGMENT, routed on the surface roads of the alignment itself. Kansas City is not a Route 66 town: US66_JOIN_ROUTE is the I-49 joiner to Joplin.",
    }
    ks_source = {
        "authority": "OpenStreetMap contributors, routed by OSRM (public demo service)",
        "layer": "https://router.project-osrm.org/route/v1/driving/",
        "road": "US Route 66 Kansas segment, Joplin to Miami via Galena and Baxter Springs (KS-66 / US-69A surface alignment)",
        "waypoints": [list(w) for w in KS_WAYPOINTS],
        "retrieved": RETRIEVED,
        "sampleMiles": STEP_MI,
        "totalMiles": ks_total,
    }
    emit("us66-route.js", [
        ("US66_ROUTE_SOURCE", source),
        ("US66_ROUTE", rows),
        ("US66_TOWNS", towns),
        ("US66_KS_SOURCE", ks_source),
        ("US66_KS_SEGMENT", ks_rows),
        ("US66_KS_TOWNS", ks_towns),
    ])
    print(f"us66-route.js: Chicago -> Santa Monica {total} mi, {len(rows)} samples; "
          f"KS segment {ks_total} mi, {len(ks_rows)} samples")

    join_geo = fetch(JOIN_WAYPOINTS)
    join_rows, join_total = resample(join_geo)
    join_source = {
        "authority": "OpenStreetMap contributors, routed by OSRM (public demo service)",
        "layer": "https://router.project-osrm.org/route/v1/driving/",
        "road": "Kansas City to Joplin, I-49/US-71 — the joiner: Kansas City is not a Route 66 town; the Mother Road is joined at Joplin",
        "waypoints": [list(w) for w in JOIN_WAYPOINTS],
        "retrieved": RETRIEVED,
        "sampleMiles": STEP_MI,
        "totalMiles": join_total,
    }
    emit("us66-join-route.js", [
        ("US66_JOIN_SOURCE", join_source),
        ("US66_JOIN_ROUTE", join_rows),
        ("US66_JOIN_TOWNS", town_miles(join_rows, JOIN_TOWNS)),
    ])
    print(f"us66-join-route.js: Kansas City -> Joplin {join_total} mi, {len(join_rows)} samples")


if __name__ == "__main__":
    main()
