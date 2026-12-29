"""Verify real cabinet machine switches on an isolated loopback demo, never production."""
from pathlib import Path
import importlib.util
import os
import subprocess
from playwright.sync_api import expect, sync_playwright

spec = importlib.util.spec_from_file_location("audio_check", Path(__file__).with_name("check-audio.py"))
audio_check = importlib.util.module_from_spec(spec)
spec.loader.exec_module(audio_check)
ROOT = Path(__file__).resolve().parents[1]


def check(browser, origin):
    if not origin.startswith("http://127.0.0.1:"):
        raise RuntimeError("Local preview required")
    for viewport, mobile in [({"width":1280,"height":800},False),({"width":390,"height":844},True)]:
        page = browser.new_page(viewport=viewport, has_touch=mobile, is_mobile=mobile,
                                service_workers="block", reduced_motion="reduce")
        page.set_default_timeout(15000)
        page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(origin + "/") else r.abort())
        page.add_init_script("""localStorage.setItem('blueback-sound-v1','on');
             localStorage.setItem('blueback-host-v1','on');
             localStorage.setItem('bb-sexchun8-v1',JSON.stringify({on:false}));""")
        clips = {origin + "/voice/" + n + ".mp3" for n in ("win","push","partial","loss")}
        outcomes = []
        page.on("request", lambda r: outcomes.append(r.url) if r.url in clips else None)
        try:
            page.goto(origin + "/cabinet?mode=classic", wait_until="domcontentloaded")
            switch = page.get_by_label("Switch machine")
            spin = page.locator("#spin-button")
            for old, new in [("classic","single"),("single","five"),("five","royale"),("royale","classic")]:
                expect(switch).to_have_value(old)
                expect(spin).to_be_enabled()
                with page.expect_request(lambda r: r.url in clips):
                    (spin.tap if mobile else spin.click)()
                expect(page.locator("#proof-status")).to_contain_text("Verified")
                expect(switch).to_be_enabled()
                switch.select_option(new)
                expect(page.locator("#receipt-kind")).to_have_text("No spin recorded")
                expect(page.locator("#proof-data")).to_have_text("No spin recorded for this selection.")
                outcomes.clear()
                for selector in ("#voice","#cab-host"):
                    control=page.locator(selector)
                    (control.tap if mobile else control.click)()
                    expect(control).to_have_attribute("aria-pressed","false")
                    (control.tap if mobile else control.click)()
                    expect(control).to_have_attribute("aria-pressed","true")
                page.wait_for_timeout(350)
                if outcomes:
                    raise RuntimeError(f"Stale result narration {old} -> {new}: {outcomes}")
                print(f"{viewport}: {old} -> {new} verified local result, cleared receipt and no replay")
        finally:
            page.close()


if __name__ == "__main__":
    if not (ROOT / "dist-casino/build.json").exists():
        raise SystemExit("Run npm run build:casino first")
    with subprocess.Popen(["node","--input-type=module","-e",audio_check.SERVER], cwd=ROOT,
                          stdout=subprocess.PIPE,text=True) as server:
        try:
            origin=server.stdout.readline().strip()
            with sync_playwright() as pw:
                browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
                try:
                    check(browser,origin)
                finally:
                    browser.close()
        finally:
            server.terminate()
