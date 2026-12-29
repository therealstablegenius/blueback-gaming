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
LOBBY_STYLES = ("/misfits-theatre.css", "/storefront.css", "/presented-by.css")

def check(browser, url, missing_styles=False, fresh=False):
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
                    elif missing_styles and request.url.split("?")[0] in {url + path for path in LOBBY_STYLES}:
                        route.fulfill(status=404, content_type="text/plain", body="Simulated old preview response")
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
            row = {"width": width, "height": height, "missing_styles": missing_styles, "fresh": fresh, "issues": []}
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
                context = browser.new_context()
                try:
                    for path in LOBBY_STYLES:
                        response = context.request.get(url + path)
                        assert response.ok and "text/css" in response.headers.get("content-type", ""), path
                finally:
                    context.close()
                all_rows = [row for missing_styles in (True, False) for fresh in (False, True)
                            for row in check(browser, url, missing_styles, fresh)]
            finally:
                browser.close()
    finally:
        server.terminate()
out = ROOT / "casino-lobby-touch-evidence"
out.mkdir(exist_ok=True)
(out / "results.json").write_text(json.dumps(all_rows, indent=2))
baseline = [r for r in all_rows if r["missing_styles"]]
fixed = [r for r in all_rows if not r["missing_styles"]]
assert any(r["issues"] and r["width"] == 821 and not r["fresh"] for r in baseline), "Baseline must reproduce at 821px"
assert not any(r["issues"] for r in fixed), "Touch targets still blocked with preview assets present"
assert all(r["layout"]["scrollWidth"] <= r["width"] + 1 for r in fixed), "Lobby still overflows the viewport"
print("LOBBY_TOUCH_SUMMARY", json.dumps({
    "rows": len(all_rows), "baseline_failures": sum(bool(r["issues"]) for r in baseline),
    "fixed_failures": sum(bool(r["issues"]) for r in fixed),
}))
