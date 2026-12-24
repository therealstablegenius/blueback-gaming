"""Regression probe for the bundled London v4 surface approaches, local only.
Run after npm run build:casino with Playwright and Chromium installed.
No real device position, external network requests or production game actions.
"""
import json
import os
from pathlib import Path
import runpy
import subprocess
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SERVER = runpy.run_path(str(ROOT / "deploy/check-audio.py"))["SERVER"]
source = (ROOT / "axiom0-casino/floor/truth-ave-atlas.js").read_text()
batch = source.split("// v4 surface approaches, within the existing London coverage box.\n")[1].split(
    "  // v8 bounded London public surface roads.\n", 1
)[0]
ways = [json.loads(line.strip().rstrip(",")) for line in batch.splitlines() if line.strip()]
assert len({way[0] for way in ways}) == len(ways) == 64
points = []
for ident, name, coordinates in ways:
    for (x, y), (a, b) in zip(coordinates, coordinates[1:]):
        for f in (0.1, 0.3, 0.5, 0.7, 0.9):
            points.append([name, ident, x + (a-x)*f, y + (b-y)*f])
assert len(points) == 1225
junctions = [
    [-0.1128241, 51.5126298, ["LITTLE ESSEX STREET", "ESSEX STREET"]],
    [-0.1111303, 51.504274, ["EXTON STREET", "SECKER STREET"]],
    [-0.0948705, 51.5013866, ["VINE YARD", "SANCTUARY STREET"]],
]

def check(browser, origin, mobile):
    context = browser.new_context(viewport={"width": 390, "height": 844} if mobile else
                                  {"width": 1280, "height": 720}, has_touch=mobile,
                                  is_mobile=mobile, service_workers="block", reduced_motion="reduce")
    context.route("**/*", lambda r: r.continue_() if r.request.url.startswith(origin + "/") else r.abort())
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.set_default_timeout(95000)
    page.goto(origin + "/casino-floor/truth-ave.html?city=ldn&osm=0&quality=low" + ("&touch=1" if mobile else ""),
              wait_until="domcontentloaded")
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
    assert all(r["street"] == r["name"] and not r["blocked"] and r["delta"] < 1e-9 for r in result)
    for lon, lat, names in junctions:
        page.evaluate("""([lon,lat])=>{const t=TruthAve,g=t.atlas.latLonToMeters(lat,lon);t.core.setPosition(g.x,g.z)}""", [lon, lat])
        page.wait_for_function("""([lat,lon])=>document.querySelector('#hud-gps').textContent ===
          lat.toFixed(6)+'°N, '+Math.abs(lon).toFixed(6)+'°W'""", arg=[lat, lon])
        label = page.locator("#hud-street").text_content()
        assert label in names
        expected="NEAREST CROSS ST · "+next(n for n in names if n!=label)+" · 0 m"
        assert page.locator("#kc-cross").text_content() == expected, (label, expected, page.locator("#kc-cross").text_content())
    # Start exactly on the center of a long source segment, then exercise
    # the real walking and vehicle movement kernels on the same heading.
    long_way = max([(name, a, b) for _, name, pp in ways for a,b in zip(pp,pp[1:])],
                   key=lambda q: ((q[1][0]-q[2][0])*.62)**2+(q[1][1]-q[2][1])**2)
    moved = page.evaluate("""([name,a,b])=>{
      const t=TruthAve, c=t.core, v=t.vehicles, m=t.atlas;
      const A=m.latLonToMeters(a[1],a[0]), B=m.latLonToMeters(b[1],b[0]);
      const x=A.x+(B.x-A.x)*.25,z=A.z+(B.z-A.z)*.25,yaw=Math.atan2(B.x-A.x,B.z-A.z);
      c.dynamic=[];c.setPosition(x,z);c.yaw=yaw+Math.PI;
      for(let i=0;i<120;i++)c.step(1/60,{forward:1,right:0},null);
      const walked=Math.hypot(c.x-x,c.z-z), walkStreet=m.getPlayerLocationTelemetry(c.x,c.z).street;
      const car=v.add(x,z,yaw,0xff0000);v.enter(car);
      for(let i=0;i<120;i++)v.drive(1/60,{throttle:1,steer:0,handbrake:false},c.spatialIndex,[],Infinity);
      const driven=Math.hypot(car.x-x,car.z-z), driveStreet=m.getPlayerLocationTelemetry(car.x,car.z).street;
      return {name,walked,walkStreet,driven,driveStreet};
    }""", long_way)
    assert moved["walked"] > 1 and moved["driven"] > 1, moved
    assert moved["walkStreet"] == moved["driveStreet"] == moved["name"], moved
    if mobile and page.locator("#ph-menu").is_visible():
        page.tap("#ph-menu")
        page.locator("#ph-tabs").get_by_role("button", name="INFO", exact=True).tap()
    assert page.locator("#osm-credit").is_visible()
    assert not errors, errors
    print(("touch" if mobile else "desktop"), "1225/1225 GPS and street samples, zero collisions, three junctions", moved, flush=True)
    context.close()

if __name__ == "__main__":
    with subprocess.Popen(["node","--input-type=module","-e",SERVER],cwd=ROOT,stdout=subprocess.PIPE,text=True) as server:
        try:
            origin=server.stdout.readline().strip()
            assert origin.startswith("http://127.0.0.1:")
            with sync_playwright() as pw:
                browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),args=["--enable-unsafe-swiftshader"])
                for mobile in (False,True):
                    check(browser,origin,mobile)
                browser.close()
        finally:
            server.terminate()
