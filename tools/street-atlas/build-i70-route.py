#!/usr/bin/env python3
"""Build the offline I-70 centerline used by the game from MoDOT's public GIS.

The source exposes separate measured eastbound and westbound travelways.  This
script samples both at the same normalized Missouri mile, averages the two
carriageways into a road centerline, and writes a deterministic ES module.  It
does not read a player's location or contact a browser.
"""

from __future__ import annotations

import argparse
import bisect
import json
import pathlib
import urllib.parse
import urllib.request

SERVICE = "https://mapping.modot.org/arcgis/rest/services/BaseMap/RoadsDynamic/MapServer/1/query"
LAYER = "https://mapping.modot.org/arcgis/rest/services/BaseMap/RoadsDynamic/MapServer/1"
GAME_MILES = 250.06
STEP = 0.25


def download() -> dict:
    query = urllib.parse.urlencode(
        {
            "where": "NAME='70'",
            "outFields": "OBJECTID,NAME,FULL_NAME,DIRECTION,HIGHMEASURE,TRAVELWAY_ID",
            "returnGeometry": "true",
            "returnM": "true",
            "outSR": "4326",
            "f": "json",
        }
    )
    with urllib.request.urlopen(f"{SERVICE}?{query}", timeout=60) as response:
        return json.load(response)


def measured_path(feature: dict) -> list[list[float]]:
    paths = feature["geometry"]["paths"]
    if len(paths) != 1 or any(len(point) < 3 for point in paths[0]):
        raise ValueError("MoDOT I-70 geometry must be one M-enabled path")
    points = [[float(p[0]), float(p[1]), float(p[2])] for p in paths[0]]
    if any(points[i][2] > points[i + 1][2] for i in range(len(points) - 1)):
        raise ValueError("MoDOT I-70 measures are not monotonic")
    return points


# Hand-written tail of the module: map coordinates, and the eased road the game draws.
DRAWN_ROAD = r"""/** Where a mile really is, in game metres: east is +x and north is -z (y up), so right of the direction of travel is the real right-hand side. */
export function mapPointAtMile(mile, scale = 55) { const p = routeAtMile(mile); return { ...p, x: (p.lon - ORIGIN[1]) * LON_MI * scale, z: (ORIGIN[2] - p.lat) * LAT_MI * scale }; }

/* The DRAWN road. At 55 m to the mile the real bends are tighter than the road is wide, so its inside lanes would fold over
 * each other. Turning sharper than MIN_RADIUS is passed on evenly to the road just before and after it: the same turn, centred
 * on the same place, over a longer stretch. Every quarter mile keeps its drawn length, so miles, exits and speeds are untouched.
 * The GPS reads routeAtMile, never this. */
export const MIN_RADIUS = 28; // metres at 55 to the mile; the back of the guardrail is 22.4 from the centreline
const DRAWN = 55, CELLS = 16, STEP = DRAWN / 4 / CELLS, SOFT = 3; // 16 cells to each quarter-mile sample; the ends of a bend ease over 7 cells
const drawn = (() => {
  const v = I70_ROUTE.map((r) => mapPointAtMile(r[0], DRAWN)), n = LAST * CELLS, dir = [], len = [];
  for (let i = 0; i < LAST; i++) { const dx = v[i + 1].x - v[i].x, dz = v[i + 1].z - v[i].z; dir.push(Math.atan2(dz, dx)); len.push(Math.hypot(dx, dz) / ((v[i + 1].mile - v[i].mile) * DRAWN) * STEP); }
  const step = (i) => len[Math.max(0, Math.min(LAST - 1, Math.floor(i / CELLS)))], turn = new Float64Array(n + 1), cap = turn.map((_, i) => Math.min(step(i - SOFT - 1), step(i + SOFT)) / MIN_RADIUS);
  for (let i = 1; i < LAST; i++) { const d = dir[i] - dir[i - 1]; turn[i * CELLS] = Math.atan2(Math.sin(d), Math.cos(d)); }
  const over = (i) => Math.abs(turn[i]) - cap[i] > 1e-7;
  for (let again = true; again;) { // each bend is worked in its own window, which grows only as far as the turn has to spread
    again = false;
    for (let i = 1; i < n; i++) if (over(i)) {
      again = true;
      for (let lo = i, hi = i, busy = true; busy;) { busy = false; for (let j = lo; j <= hi; j++) if (over(j)) { const e = turn[j] - Math.sign(turn[j]) * cap[j]; turn[j] -= e; turn[j - 1] += e / 2; turn[j + 1] += e / 2; busy = true; if (j === lo && lo > 1) lo--; if (j === hi && hi < n - 1) hi++; } }
    }
  }
  const x = new Float64Array(n + 1), z = new Float64Array(n + 1), h = new Float64Array(n + 1); let head = dir[0];
  for (let i = 0; i <= n; i++) {
    let t = 0; for (let j = -SOFT; j <= SOFT; j++) t += turn[i + j] ?? 0; t /= 2 * SOFT + 1; h[i] = head + t / 2; head += t;
    if (i < n) { x[i + 1] = x[i] + Math.cos(head) * step(i); z[i + 1] = z[i] + Math.sin(head) * step(i); }
  }
  return { x, z, h, n, before: len[0] / STEP, after: len[LAST - 1] / STEP };
})();
function drawnAt(mile) {
  const { x, z, h, n, before, after } = drawn, u = mile * DRAWN / STEP, i = Math.max(0, Math.min(n - 1, Math.floor(u))), f = u - i;
  if (u < 0) return { x: x[0] + Math.cos(h[0]) * u * STEP * before, z: z[0] + Math.sin(h[0]) * u * STEP * before, h: h[0] };
  if (u > n) { const m = (u - n) * STEP * after; return { x: x[n] + Math.cos(h[n]) * m, z: z[n] + Math.sin(h[n]) * m, h: h[n] }; }
  return { x: x[i] + (x[i + 1] - x[i]) * f, z: z[i] + (z[i + 1] - z[i]) * f, h: h[i] + (h[i + 1] - h[i]) * f };
}
/** The road as drawn. lat and lon stay the real MoDOT ones for that mile. */
export function gamePointAtMile(mile, scale = 55) { const p = drawnAt(mile), k = scale / DRAWN; return { ...routeAtMile(mile), x: p.x * k, z: p.z * k }; }
export function gameTangentAtMile(mile) { const { h } = drawnAt(mile); return { x: Math.cos(h), z: Math.sin(h) }; }
"""


def at_measure(points: list[list[float]], measure: float) -> tuple[float, float]:
    measures = [point[2] for point in points]
    index = bisect.bisect_left(measures, measure)
    if index <= 0:
        return points[0][0], points[0][1]
    if index >= len(points):
        return points[-1][0], points[-1][1]
    lon0, lat0, m0 = points[index - 1]
    lon1, lat1, m1 = points[index]
    fraction = (measure - m0) / (m1 - m0 or 1.0)
    return lon0 + (lon1 - lon0) * fraction, lat0 + (lat1 - lat0) * fraction


def render(data: dict, retrieved: str) -> str:
    features = data.get("features", [])
    by_direction = {f["attributes"]["DIRECTION"]: f for f in features}
    if set(by_direction) != {"E", "W"}:
        raise ValueError("Expected exactly MoDOT eastbound and westbound I-70 features")
    east_feature, west_feature = by_direction["E"], by_direction["W"]
    east, west = measured_path(east_feature), measured_path(west_feature)
    east_max, west_max = east[-1][2], west[-1][2]
    rows = []
    count = round(GAME_MILES / STEP)
    for i in range(count + 1):
        mile = min(GAME_MILES, i * STEP)
        e = at_measure(east, mile / GAME_MILES * east_max)
        w = at_measure(west, (GAME_MILES - mile) / GAME_MILES * west_max)
        rows.append([mile, (e[0] + w[0]) / 2, (e[1] + w[1]) / 2])
    if rows[-1][0] != GAME_MILES:
        e, w = at_measure(east, east_max), at_measure(west, 0)
        rows.append([GAME_MILES, (e[0] + w[0]) / 2, (e[1] + w[1]) / 2])

    attrs = {d: by_direction[d]["attributes"] for d in ("E", "W")}
    source = {
        "authority": "Missouri Department of Transportation",
        "layer": LAYER,
        "query": f"{SERVICE}?where=NAME%3D%2770%27",
        "retrieved": retrieved,
        "eastboundObjectId": attrs["E"]["OBJECTID"],
        "eastboundTravelwayId": attrs["E"]["TRAVELWAY_ID"],
        "eastboundHighMeasure": attrs["E"]["HIGHMEASURE"],
        "westboundObjectId": attrs["W"]["OBJECTID"],
        "westboundTravelwayId": attrs["W"]["TRAVELWAY_ID"],
        "westboundHighMeasure": attrs["W"]["HIGHMEASURE"],
        "sampleMiles": STEP,
        "method": "mean of measured eastbound and westbound travelways at normalized Missouri mile",
    }
    lines = [
        "/** Generated by tools/street-atlas/build-i70-route.py; do not hand-edit. */",
        f"export const I70_ROUTE_SOURCE = Object.freeze({json.dumps(source, separators=(',', ':'))});",
        "export const I70_ROUTE = Object.freeze([",
    ]
    lines.extend(f"  [{m:.2f},{lon:.7f},{lat:.7f}]," for m, lon, lat in rows)
    lines.extend(
        [
            "]);",
            "const LAST = I70_ROUTE.length - 1;",
            "function segment(mile) {",
            "  if (mile <= 0) return 0; if (mile >= I70_ROUTE[LAST][0]) return LAST - 1;",
            "  let lo = 0, hi = LAST; while (lo + 1 < hi) { const mid = (lo + hi) >> 1; if (I70_ROUTE[mid][0] <= mile) lo = mid; else hi = mid; } return lo;",
            "}",
            "export function routeAtMile(mile) {",
            "  const i = segment(mile), a = I70_ROUTE[i], b = I70_ROUTE[i + 1], f = (mile - a[0]) / (b[0] - a[0] || 1);",
            "  return { mile, lon: a[1] + (b[1] - a[1]) * f, lat: a[2] + (b[2] - a[2]) * f };",
            "}",
            "const ORIGIN = I70_ROUTE[0], LAT_MI = 69.0, LON_MI = 69.172 * Math.cos(ORIGIN[2] * Math.PI / 180);",
        ]
    )
    return "\n".join(lines) + "\n" + DRAWN_ROAD


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", type=pathlib.Path, help="optional cached ArcGIS JSON")
    parser.add_argument("--output", type=pathlib.Path, required=True)
    parser.add_argument("--retrieved", default="2026-12-22")
    args = parser.parse_args()
    data = json.loads(args.input.read_text()) if args.input else download()
    args.output.write_text(render(data, args.retrieved), encoding="utf-8")


if __name__ == "__main__":
    main()
