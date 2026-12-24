"""Offline desktop/mobile atlas smoke test; no production requests."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ATLAS = (ROOT / "public/nasa-maps/index.html").as_uri()
AREAS = ["ldn", "kc", "stl", "como", "jc", "i70", "anc", "cpt", "dxb", "tyo"]
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH") or None,
                                args=["--no-sandbox"])
    for width, height in [(390, 844), (1280, 800)]:
        page = browser.new_page(viewport={"width": width, "height": height})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.route("http**/*", lambda route: route.abort())
        page.goto(ATLAS)
        assert page.locator("#area").input_value() == "ldn"
        for area in AREAS:
            page.select_option("#area", area)
            for layer in ["relief", "night"]:
                page.locator(f'input[value="{layer}"]').check()
                page.wait_for_function("document.querySelector('#map').dataset.ready === 'yes'")
                assert "Local imagery ready" in page.locator("#status").inner_text()
                assert page.locator("#game").is_visible()
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
                size = page.locator("#map").evaluate("(c)=>[c.width,c.height]")
                assert size == ([1024, 512] if area == "i70" else [256, 256]), size
                if area == "i70":
                    assert "Local imagery ready" in page.locator("#status").inner_text()
        assert not errors, errors
        page.close()
        print(f"PASS {width}×{height}: 10 regions × 2 layers with outside-network blocked")
    browser.close()
