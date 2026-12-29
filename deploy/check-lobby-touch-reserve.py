"""Paired live-layout-equivalent checks with disposable loopback Chromium."""
import importlib.util
import json
import subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright, TimeoutError

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("audio_check", ROOT / "deploy/check-audio.py")
audio = importlib.util.module_from_spec(spec)
spec.loader.exec_module(audio)

SIZES = [(320, 640), (821, 600), (844, 390), (960, 540),
         (1101, 768), (1180, 768), (1280, 800)]
SELECTORS = (
    "#lobby-sound", "#lobby-host", "#signin",
    '.club-nav nav a[href="/mandingo-wave-radio"]',
)
# Candidate is injected into the disposable page for a paired browser test only.
# Keep the three buttons in separate tracks at widths where the full row has room.
GRID = """
@media (min-width: 561px) and (max-width: 1100px) {
  .club-nav {
    display: grid;
    grid-template-columns: minmax(min-content, 1fr) repeat(3, max-content);
  }
  .club-nav nav { grid-column: 1 / -1; }
}
"""

def check(browser, url, candidate=False, fresh=False):
    rows = []
    page = None
    try:
        for width, height in SIZES:
            if page is None or fresh:
                if page is not None:
                    page.context.close()
                page = browser.new_page(viewport={"width": width if fresh else 390, "height": height if fresh else 844},
                                        has_touch=True, is_mobile=True, service_workers="block",
                                        reduced_motion="reduce")
                def serve(route):
                    request = route.request
                    if request.method != "GET" or not request.url.startswith(url + "/"):
                        route.abort()
                    elif candidate and request.url.split("?")[0] == url + "/lobby.css":
                        response = route.fetch()
                        route.fulfill(response=response, body=response.text() + GRID)
                    else:
                        route.continue_()

                page.route("**/*", serve)
                page.add_init_script("""
                    if (window.top === window && location.protocol === 'http:') {
                        localStorage.setItem('blueback-intro', '1');
                    }
                """)
                page.goto(url + "/")
            page.set_viewport_size({"width": width, "height": height})
            row = {"width": width, "height": height, "candidate": candidate, "fresh": fresh, "issues": []}
            row["layout"] = page.evaluate("""selectors => {
                const item = selector => {
                    const el = document.querySelector(selector), r = el.getBoundingClientRect();
                    return [r.left, r.top, r.right, r.bottom].map(x => Math.round(x * 10) / 10);
                };
                const visual = visualViewport;
                return {width:innerWidth, height:innerHeight, deviceScale:devicePixelRatio,
                    scroll:[scrollX,scrollY], scrollWidth:document.documentElement.scrollWidth,
                    visual:[visual.width,visual.height,visual.scale,visual.offsetLeft,visual.offsetTop],
                    documentWidth:document.documentElement.clientWidth,
                    offenders:[...document.body.querySelectorAll('*')].map(el => {
                        const r=el.getBoundingClientRect(), css=getComputedStyle(el);
                        return {tag:el.tagName,id:el.id,cls:el.getAttribute('class'),right:Math.round(r.right),width:Math.round(r.width),p:css.position,sw:el.scrollWidth};
                    }).filter(x=>x.width>0&&x.right>document.documentElement.clientWidth+10)
                        .sort((a,b)=>b.right-a.right).slice(0,8),
                    logo:item('.club-logo'), controls:Object.fromEntries(selectors.map(s => [s,item(s)]))};
            }""", SELECTORS)
            for selector in SELECTORS:
                try:
                    page.locator(selector).tap(trial=True, timeout=1400)
                except TimeoutError as exc:
                    row["issues"].append({"selector": selector, "detail": str(exc).splitlines()[-7:]})
            rows.append(row)
            print("LOBBY_TOUCH", json.dumps(row), flush=True)
    finally:
        if page is not None:
            page.context.close()
    return rows

with subprocess.Popen(["node", "--input-type=module", "-e", audio.SERVER], cwd=ROOT,
                      stdout=subprocess.PIPE, text=True) as server:
    try:
        url = server.stdout.readline().strip()
        assert url.startswith("http://127.0.0.1:")
        with sync_playwright() as pw:
            browser = pw.chromium.launch()
            try:
                all_rows = [row for candidate in (False, True) for fresh in (False, True)
                            for row in check(browser, url, candidate, fresh)]
            finally:
                browser.close()
    finally:
        server.terminate()
out = ROOT / "casino-lobby-touch-evidence"
out.mkdir(exist_ok=True)
(out / "results.json").write_text(json.dumps(all_rows, indent=2))
print("LOBBY_TOUCH_SUMMARY", json.dumps({
    "rows": len(all_rows), "baseline_failures": sum(bool(r["issues"]) for r in all_rows if not r["candidate"]),
    "candidate_failures": sum(bool(r["issues"]) for r in all_rows if r["candidate"]),
}))
