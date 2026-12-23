"""Local-only regression probe for the London v16 public surface roads.

Run after ``npm run build:casino``. The probe uses simulated WGS84 positions,
blocks external requests, and never reads a device or player location.
"""
import json
import math
import os
from pathlib import Path
import runpy
import subprocess
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SERVER = runpy.run_path(str(ROOT / "deploy/check-audio.py"))["SERVER"]
source = (ROOT / "axiom0-casino/floor/truth-ave-atlas.js").read_text()
batch = source.split("// v16 reviewed public surface centerlines from the v15 identity batch.\n")[1].split(
    "  // v17 reviewed public London footways and cycleways from the v15 identity batch.\n", 1
)[0]
ways = [json.loads(line.strip().rstrip(",")) for line in batch.splitlines() if line.strip()]
assert len({way[0] for way in ways}) == len(ways) == 17
assert len({way[1] for way in ways}) == 9
points = []
for ident, name, coordinates in ways:
    for (x, y), (a, b) in zip(coordinates, coordinates[1:]):
        # addStreetSegment intentionally suppresses sub-metre slivers.
        metres = math.hypot((a-x) * 111320 * math.cos(math.radians((y+b)/2)),
                            (b-y) * 111320)
        if metres < 1:
            continue
        for fraction in (0.1, 0.3, 0.5, 0.7, 0.9):
            points.append([name, ident, x + (a-x)*fraction, y + (b-y)*fraction])
assert len(points) == 300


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
    (start.tap if mobile else start.click)()
    page.wait_for_function("TruthAve.state.phase==='running'")
    result = page.evaluate("""pts => {
      const t=TruthAve,a=t.atlas,c=t.core;
      return pts.map(([name,id,lon,lat])=>{
        const {x,z}=a.latLonToMeters(lat,lon), s=a.getPlayerLocationTelemetry(x,z),
          round=a.metersToLatLon(x,z), near=c.spatialIndex.queryRadius(x,z,4,[]);
        return {name,id,street:s.street,blocked:!!c._hitsHorizontal(x,z,1.8,near),
          delta:Math.hypot(round.lat-lat,round.lon-lon)};
      });
    }""", points)
    failures = [item for item in result if item["street"] != item["name"] or
                item["blocked"] or item["delta"] >= 1e-9]
    assert not failures, failures[:10]

    # Use the longest reviewed service-road segment for both kernels. This is
    # simulated local play, not evidence of public access or a field drive.
    long_way = max([(name, a, b) for _, name, coords in ways for a, b in zip(coords, coords[1:])],
                   key=lambda item: ((item[1][0]-item[2][0])*.62)**2 +
                                    (item[1][1]-item[2][1])**2)
    moved = page.evaluate("""([name,a,b])=>{
      const t=TruthAve,c=t.core,v=t.vehicles,m=t.atlas;
      const A=m.latLonToMeters(a[1],a[0]),B=m.latLonToMeters(b[1],b[0]);
      const x=A.x+(B.x-A.x)*.25,z=A.z+(B.z-A.z)*.25,yaw=Math.atan2(B.x-A.x,B.z-A.z);
      c.dynamic=[];c.setPosition(x,z);c.yaw=yaw+Math.PI;
      for(let i=0;i<120;i++)c.step(1/60,{forward:1,right:0},null);
      const walked=Math.hypot(c.x-x,c.z-z),walkStreet=m.getPlayerLocationTelemetry(c.x,c.z).street;
      const car=v.add(x,z,yaw,0xff0000);v.enter(car);
      for(let i=0;i<120;i++)v.drive(1/60,{throttle:1,steer:0,handbrake:false},c.spatialIndex,[],Infinity);
      const driven=Math.hypot(car.x-x,car.z-z),driveStreet=m.getPlayerLocationTelemetry(car.x,car.z).street;
      return {name,walked,walkStreet,driven,driveStreet};
    }""", long_way)
    assert moved["walked"] > 1 and moved["driven"] > 1, moved
    assert moved["walkStreet"] == moved["driveStreet"] == moved["name"], moved
    if mobile and page.locator("#ph-menu").is_visible():
        page.tap("#ph-menu")
        page.locator("#ph-tabs").get_by_role("button", name="INFO", exact=True).tap()
    assert page.locator("#osm-credit").is_visible()
    assert not errors, errors
    print(("touch" if mobile else "desktop"),
          f"{len(points)}/{len(points)} GPS/street samples; zero collisions", moved, flush=True)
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
