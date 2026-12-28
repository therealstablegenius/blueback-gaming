"""Run beside assembled harbor-base/ and harbor-reserve/ school previews."""
import json
import os
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright

output = Path(os.getenv("HARBOR_EVIDENCE", "harbor-evidence"))
output.mkdir(exist_ok=True)
server = ThreadingHTTPServer(("127.0.0.1", 0), SimpleHTTPRequestHandler)
threading.Thread(target=server.serve_forever, daemon=True).start()
home = f"http://127.0.0.1:{server.server_port}"

def sample_timing(page):
    return page.evaluate("""() => new Promise(resolve => {
      let previous;
      const samples=[];
      let warmup = 12;
      function take(now) {
        if (warmup-- > 0) return requestAnimationFrame(take);
        if(previous !== undefined) samples.push(now-previous);
        previous=now;
        if(samples.length<60) return requestAnimationFrame(take);
        samples.sort((a,b)=>a-b);
        resolve([.5,.95,.99].map(q=>+samples[Math.ceil(samples.length*q)-1].toFixed(1)));
      }
      requestAnimationFrame(take);
    })""")

results = []
with sync_playwright() as driver:
    browser = driver.chromium.launch(
        executable_path=os.getenv("CHROMIUM_EXECUTABLE") or None, headless=True,
        args=["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader",
              "--enable-unsafe-swiftshader", "--disable-dev-shm-usage"],
    )
    for mobile in (False, True):
        profile = "mobile-reduced-motion" if mobile else "desktop"
        viewport = {"width": 390, "height": 844} if mobile else {"width": 1280, "height": 800}
        context = browser.new_context(
            viewport=viewport, device_scale_factor=1, has_touch=mobile, is_mobile=mobile,
            reduced_motion="reduce" if mobile else "no-preference", accept_downloads=True,
        )
        page = context.new_page()
        errors = []
        external = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("request", lambda request: external.append(request.url) if not request.url.startswith(home) else None)
        timings = {}
        contacts = {}
        for variant in ("harbor-base", "harbor-reserve"):
            page.goto(f"{home}/{variant}/dist-school-preview/casino-floor/practice3d.html?lab=tugboat")
            page.wait_for_function("document.querySelector('#graphics').textContent === '3D workspace ready'")
            timings[variant] = sample_timing(page)

            def act(direction, count=1):
                button = page.locator(f'[data-move="{direction}"]')
                for _ in range(count):
                    if mobile:
                        button.tap()
                    else:
                        button.press("Enter")

            act("right", 13)
            act("north", 4)
            contacts[variant] = int(page.locator("#contacts").inner_text())
            assert contacts[variant] == (1 if variant == "harbor-reserve" else 0), contacts
            if variant == "harbor-reserve":
                assert "Hull clearance blocked by Buoy" in page.locator("#feedback").inner_text()
            page.locator("#focus").click()
            page.evaluate("scrollTo(0,0)")
            page.screenshot(path=output / f"{profile}-{variant}.jpg", quality=82)
            page.locator("#reset").click()
            assert page.locator("#contacts").inner_text() == "0"
            assert page.locator("#count").inner_text() == "0 / 3"
            if variant == "harbor-base":
                continue
            for leg, commands in enumerate((
                (("north", 13), ("right", 6)),
                (("north", 9), ("right", 16)),
                (("right", 6), ("north", 9)),
            ), start=1):
                for direction, count in commands:
                    act(direction, count)
                if leg == 3 and page.locator("#view").get_attribute("data-berth") is not None:
                    act("leftTurn", 10)
                page.locator("#action").click()
                assert page.locator("#count").inner_text() == f"{leg} / 3", page.locator("#feedback").inner_text()
            with page.expect_download() as download_event:
                page.locator("#export").click()
            log = json.loads(Path(download_event.value.path()).read_text())
            assert log["trainingOnly"] and log["run"]["completed"] and log["run"]["collisions"] == 0
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
        renderer = page.locator("#view").evaluate("""canvas => {
            const gl=canvas.getContext('webgl2');
            return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
        }""")
        assert not errors and not external, (errors, external)
        entry = {"profile": profile, "browser": browser.version, "viewport": viewport, "dpr": 1,
                 "renderer": renderer, "samples": 60, "idleRafMsP50P95P99": timings,
                 "bowContactCount": contacts, "checkpoints": 3, "routeContacts": 0,
                 "localJsonExport": True, "pageErrors": errors, "externalRequests": external}
        results.append(entry)
        print(entry, flush=True)
        context.close()
    browser.close()
(output / "browser-results.json").write_text(json.dumps(results, indent=2) + "\n")
