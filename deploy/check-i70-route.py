"""Local browser regression for the source-aligned I-70 route.

Uses only the built loopback demo and public MoDOT-derived checkpoints.  It
does not read device/player GPS, production state, or external services.
"""

import csv
import os
from pathlib import Path
import runpy
import subprocess
import time
from playwright.sync_api import sync_playwright
from browser_probe import wait_for_probe

ROOT = Path(__file__).resolve().parents[1]
SERVER = runpy.run_path(str(ROOT / "deploy/check-audio.py"))["SERVER"]
CHECKPOINTS = [
    {key: float(value) if key != "source" else value for key, value in row.items()}
    for row in csv.DictReader(open(ROOT / "docs/street-atlas/v13-route-checkpoints.csv"))
]


def check(browser, origin, mobile):
    context = browser.new_context(
        viewport={"width": 390, "height": 844} if mobile else {"width": 1280, "height": 720},
        has_touch=mobile,
        is_mobile=mobile,
        service_workers="block",
        reduced_motion="reduce",
    )
    context.route("**/*", lambda route: route.continue_() if route.request.url.startswith(origin + "/") else route.abort())
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(90000)
    page.goto(origin + "/casino-floor/i70.html?night=0&quality=low" + ("&touch=1" if mobile else ""), wait_until="load")
    wait_for_probe(page, "window.I70 && I70.gfx.tier === 'low'")
    result = page.evaluate(
        """points => points.map(p => {
          const gps=I70.gpsAtMile(p.mile), q=I70.pos(p.mile*I70.S,0), t=I70.frame(p.mile*I70.S).t;
          return {...p,gotLon:gps.lon,gotLat:gps.lat,gotX:q.x,gotZ:q.z,tangent:Math.hypot(t.x,t.z)};
        })""",
        CHECKPOINTS,
    )
    for row in result:
        assert abs(row["gotLon"] - row["longitude"]) < 0.00000011, row
        assert abs(row["gotLat"] - row["latitude"]) < 0.00000011, row
        assert abs(row["gotX"] - row["game_x_m"]) < 0.0011, row
        assert abs(row["gotZ"] - row["game_z_m"]) < 0.0011, row
        assert abs(row["tangent"] - 1) < 1e-12, row

    action = page.locator("[data-mode=open]")
    (action.tap if mobile else action.click)()
    vehicle = page.locator("[data-veh=car]")
    (vehicle.tap if mobile else vehicle.click)()
    go = page.locator("#i70-go")
    (go.tap if mobile else go.click)()
    wait_for_probe(page, "I70.st.phase === 'drive'")
    page.evaluate("I70.st.s=126.5*I70.S")
    wait_for_probe(page, "document.querySelector('#i70-gps').textContent.includes('MoDOT 38.96911°N 92.33455°W')")
    start = page.evaluate("I70.st.s")
    if mobile:
        box = page.locator("#t-gas").bounding_box()
        page.touchscreen.tap(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
        # Tap starts the hold handler; use the control's pointer events for a sustained local drive.
        page.dispatch_event("#t-gas", "pointerdown", {"pointerId": 1, "pointerType": "touch", "isPrimary": True})
        wait_for_probe(page, "s => I70.st.s > s + 3", arg=start)
        page.dispatch_event("#t-gas", "pointerup", {"pointerId": 1, "pointerType": "touch", "isPrimary": True})
    else:
        page.keyboard.down("KeyW")
        wait_for_probe(page, "s => I70.st.s > s + 3", arg=start)
        page.keyboard.up("KeyW")
    end = page.evaluate("I70.st.s")
    assert end > start + 3
    assert not errors, errors
    print(("touch" if mobile else "desktop"), len(result), "MoDOT checkpoints, drive", round(end - start, 3), "game m")
    context.close()


def check_road_kit(browser, origin):
    context = browser.new_context(viewport={"width": 1280, "height": 720}, service_workers="block", reduced_motion="reduce")
    context.route("**/*", lambda route: route.continue_() if route.request.url.startswith(origin + "/") else route.abort())
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(120000)
    page.goto(origin + "/casino-floor/i70.html?night=0&quality=high", wait_until="load")
    deadline = time.time() + 120
    state = None
    while time.time() < deadline:
        state = page.evaluate("() => window.I70 && I70.gfx.state")
        if state == "high":
            break
        if state == "failed":
            raise AssertionError(page.evaluate("() => I70.gfx"))
        time.sleep(0.25)
    assert state == "high", state
    page.evaluate("I70.start('open','car'); I70.st.s=126.5*I70.S; I70.step(1/60)")
    page.wait_for_timeout(2500)
    info = page.evaluate("I70.kit && I70.kit.info()")
    assert info and info["chunks"] > 0 and info["railNear"] > 0, info
    assert not errors, errors
    print("desktop high kit", info)
    context.close()


if __name__ == "__main__":
    if not (ROOT / "dist-casino/build.json").exists():
        raise SystemExit("Run npm run build:casino first")
    with subprocess.Popen(["node", "--input-type=module", "-e", SERVER], cwd=ROOT, stdout=subprocess.PIPE, text=True) as server:
        try:
            origin = server.stdout.readline().strip()
            assert origin.startswith("http://127.0.0.1:")
            with sync_playwright() as playwright:
                browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--enable-unsafe-swiftshader"])
                for mobile in (False, True):
                    check(browser, origin, mobile)
                check_road_kit(browser, origin)
                browser.close()
        finally:
            server.terminate()
