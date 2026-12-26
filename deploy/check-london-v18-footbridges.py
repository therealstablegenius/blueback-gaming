"""Local browser probe for the London v18 pedestrian bridges.

Uses public simulated WGS84 positions, blocks external requests and never
reads a player/device location. Passing does not establish field access,
surveyed width/elevation, bicycle permission or physical-device behavior.
"""
import csv
import json
import math
import os
from pathlib import Path
import runpy
import subprocess
from playwright.sync_api import sync_playwright
from browser_probe import enter_truth_preview, wait_for_probe

ROOT = Path(__file__).resolve().parents[1]
SERVER = runpy.run_path(str(ROOT / "deploy/check-audio.py"))["SERVER"]
source = (ROOT / "axiom0-casino/floor/london-crossings.js").read_text()
batch = source.split("export const sourceLondonFootbridges = [", 1)[1].split("];", 1)[0]
ways = [json.loads(line.strip().rstrip(",")) for line in batch.splitlines()
        if line.strip().startswith("[")]
assert len(ways) == 8
assert {way[1] for way in ways} == {"GOLDEN JUBILEE BRIDGES", "MILLENNIUM BRIDGE"}
assert all(way[2] == 3.2 for way in ways)

points = []
for ident, name, _width, coordinates in ways:
    for (lon_a, lat_a), (lon_b, lat_b) in zip(coordinates, coordinates[1:]):
        metres = math.hypot((lon_b-lon_a) * 111320 *
                            math.cos(math.radians((lat_a+lat_b)/2)),
                            (lat_b-lat_a) * 111320)
        if metres < 1:
            continue
        for fraction in (0.1, 0.3, 0.5, 0.7, 0.9):
            points.append([name, ident, lon_a+(lon_b-lon_a)*fraction,
                           lat_a+(lat_b-lat_a)*fraction])
assert len(points) == 70

with (ROOT / "docs/street-atlas/v24-london-junctions.csv").open() as evidence:
    approaches = list(csv.DictReader(evidence))
assert len(approaches) == 4


def check_approach_readout(page):
    for row in approaches:
        lat, lon = float(row["latitude"]), float(row["longitude"])
        names = [row["side_street"].upper(), row["through_street"].upper()]
        page.evaluate("""([lat, lon]) => {
          const { atlas, core } = TruthAve;
          const { x, z } = atlas.latLonToMeters(lat, lon);
          core.setPosition(x, z);
        }""", [lat, lon])
        expected_gps = f"{lat:.6f}°N, {-lon:.6f}°W"
        # Software-rendered CI can spend more than ten seconds between HUD frames.
        # Keep the exact street/GPS/zero-distance assertion; allow time for a fresh frame.
        try:
            wait_for_probe(page, """([names, gps]) => {
              const street = document.querySelector('#hud-street').textContent;
              const other = names.find(name => name !== street);
              return names.includes(street)
                && document.querySelector('#hud-gps').textContent === gps
                && document.querySelector('#kc-cross').textContent
                   === 'NEAREST CROSS ST · ' + other + ' · 0 m';
            }""", arg=[names, expected_gps], timeout=45_000)
        except TimeoutError as exc:
            observed = page.evaluate("""([lat, lon]) => {
              const {atlas,core} = TruthAve;
              const p = atlas.latLonToMeters(lat,lon);
              return {street:document.querySelector('#hud-street').textContent,
                gps:document.querySelector('#hud-gps').textContent,
                cross:document.querySelector('#kc-cross').textContent,
                core:{x:core.x,z:core.z},reference:p,
                referenceTelemetry:atlas.getPlayerLocationTelemetry(p.x,p.z),
                currentTelemetry:atlas.getPlayerLocationTelemetry(core.x,core.z)};
            }""", [lat, lon])
            raise AssertionError((names, expected_gps, observed)) from exc



def check(browser, origin, mobile):
    context = browser.new_context(
        viewport={"width": 390, "height": 844} if mobile else {"width": 1280, "height": 720},
        has_touch=mobile, is_mobile=mobile, service_workers="block", reduced_motion="reduce")
    context.route("**/*", lambda route: route.continue_()
                  if route.request.url.startswith(origin + "/") else route.abort())
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(95000)
    page.goto(origin + "/casino-floor/truth-ave.html?city=ldn&osm=0&quality=low" +
              ("&touch=1" if mobile else ""), wait_until="domcontentloaded")
    start = page.locator("#btn-start:enabled")
    start.wait_for()
    page.evaluate("TruthAve.renderer.setPixelRatio(.3);TruthAve.renderer.setSize(innerWidth,innerHeight)")
    enter_truth_preview(page, start, mobile)
    result = page.evaluate("""pts => pts.map(([name,id,lon,lat]) => {
      const t=TruthAve,a=t.atlas,c=t.core,{x,z}=a.latLonToMeters(lat,lon),
        location=a.getPlayerLocationTelemetry(x,z),near=c.spatialIndex.queryRadius(x,z,4,[]),
        round=a.metersToLatLon(x,z);
      const road=a.roadSegments.find(r=>r.streetName===name && r.sourceBridge && r.width===3.2);
      return {name,id,street:location.street,blocked:!!c._hitsHorizontal(x,z,1.8,near),
        delta:Math.hypot(round.lat-lat,round.lon-lon),road:!!road};
    })""", points)
    failures = [item for item in result if item["street"] != item["name"] or
                item["blocked"] or item["delta"] >= 1e-9 or not item["road"]]
    assert not failures, failures[:10]

    longest = {}
    for way in ways:
        for segment in zip(way[3], way[3][1:]):
            length = math.hypot(segment[1][0]-segment[0][0], segment[1][1]-segment[0][1])
            if way[1] not in longest or length > longest[way[1]][0]:
                longest[way[1]] = (length, segment)
    movements = page.evaluate("""entries => entries.map(([name,[a,b]]) => {
      const t=TruthAve,c=t.core,m=t.atlas,A=m.latLonToMeters(a[1],a[0]),B=m.latLonToMeters(b[1],b[0]);
      const x=A.x+(B.x-A.x)*.2,z=A.z+(B.z-A.z)*.2,yaw=Math.atan2(B.x-A.x,B.z-A.z);
      c.dynamic=[];c.setPosition(x,z);c.yaw=yaw+Math.PI;
      for(let i=0;i<150;i++)c.step(1/60,{forward:1,right:0},null);
      return {name,moved:Math.hypot(c.x-x,c.z-z),street:m.getPlayerLocationTelemetry(c.x,c.z).street};
    })""", [[name, pair[1]] for name, pair in longest.items()])
    assert all(item["moved"] > 1 and item["street"] == item["name"] for item in movements), movements
    check_approach_readout(page)
    assert page.evaluate("""()=>{
      const a=TruthAve.atlas;
      return !a.bridgeDecks.some(d=>d.name==='MILLENNIUM BRIDGE · FOOT ONLY') &&
        ['GOLDEN JUBILEE BRIDGES','MILLENNIUM BRIDGE'].every(name=>
          a.bridgeDecks.some(d=>d.source&&d.name===name));
    }""")
    if mobile and page.locator("#ph-menu").is_visible():
        page.tap("#ph-menu")
        page.locator("#ph-tabs").get_by_role("button", name="INFO", exact=True).tap()
    assert page.locator("#osm-credit").is_visible()
    assert not errors, errors
    print(("touch" if mobile else "desktop"),
          f"{len(points)}/{len(points)} bridge samples; zero collisions;"
          f" {len(approaches)}/{len(approaches)} approach HUD/GPS junctions", movements, flush=True)
    context.close()


if __name__ == "__main__":
    with subprocess.Popen(["node", "--input-type=module", "-e", SERVER], cwd=ROOT,
                          stdout=subprocess.PIPE, text=True) as server:
        try:
            origin = server.stdout.readline().strip()
            assert origin.startswith("http://127.0.0.1:")
            with sync_playwright() as playwright:
                browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                                                     args=["--enable-unsafe-swiftshader"])
                for mobile in (False, True):
                    check(browser, origin, mobile)
                browser.close()
        finally:
            server.terminate()
