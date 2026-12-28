"""Loopback-only check of the equipped-utility locator with actual DOM/WebGL.

Desktop uses synthetic standard controller edges; portrait uses touch emulation.
Neither is physical-device or hardware-GPU certification.
"""
import os
import json
import re

from playwright.sync_api import sync_playwright, expect
from arsenal_menu_pad_browser import BASE, INIT, focus, press, next_frames

KEY = "bb-the-don-loadout-v1"
RECORD = {"don": "harbor", "ally": "mender",
          "episodeOverrides": {"don": {"1": "trace-gloves"}, "ally": {"4": "float"}},
          "unrelated": "preserve"}


def case(browser, mobile, role, chapter, utility, domain):
    context = browser.new_context(
        viewport={"width": 390, "height": 844} if mobile else {"width": 1366, "height": 768},
        is_mobile=mobile, has_touch=mobile, device_scale_factor=1)
    page = context.new_page()
    page.add_init_script("localStorage.setItem('"+KEY+"', JSON.stringify("+json.dumps(RECORD)+"));")
    if not mobile:
        page.add_init_script("("+INIT+")()")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        page.goto(BASE, wait_until="domcontentloaded")
        page.bring_to_front()
        expect(page.locator("body")).to_have_attribute("data-ready", "true", timeout=30000)
        if not mobile:
            next_frames(page, [])
            expect(page.locator("#home .menu-pad-help")).to_contain_text("moves focus")
        def activate(root, selector):
            if mobile:
                page.locator(selector).tap()
            else:
                focus(page, root, selector)
                press(page, 0)
        activate("#home", "#play-"+role)
        activate("#home", "#choose")
        activate("#catalog", f"#episode-grid button:nth-child({chapter})")
        expect(page.locator("#utility-select")).to_have_value(utility)
        stored = page.evaluate("(key)=>localStorage.getItem(key)", KEY)
        locator = "#equipment-locate"
        expect(page.locator(locator)).to_have_accessible_name(re.compile(r"^Find equipped utility: .+ in equipment catalog$"))
        target = f'[data-asset-id="{utility}"] [data-preview="{utility}"]'
        expect(page.locator("#equipment-controls")).to_be_hidden()
        activate("#briefing", locator)
        expect(page.locator("#equipment-controls")).to_be_visible()
        expect(page.locator(target)).to_be_focused()
        expect(page.locator("#asset-preview")).to_be_hidden()
        expect(page.locator("#equipment-filter")).to_have_value("all")
        # Keep already matching facets and search exactly as chosen.
        page.locator("#equipment-filter").select_option("utility")
        page.locator("#equipment-domain").select_option(domain)
        page.locator("#equipment-search").fill(utility.replace("-", " "))
        activate("#briefing", locator)
        expect(page.locator(target)).to_be_focused()
        expect(page.locator("#equipment-filter")).to_have_value("utility")
        expect(page.locator("#equipment-domain")).to_have_value(domain)
        expect(page.locator("#equipment-search")).to_have_value(utility.replace("-", " "))
        # An empty search result cannot strand the selected utility.
        page.locator("#equipment-filter").select_option("vehicle")
        page.locator("#equipment-domain").select_option("Air")
        page.locator("#equipment-search").fill("no matching equipment")
        expect(page.locator("#equipment-catalog")).to_be_hidden()
        activate("#briefing", locator)
        expect(page.locator("#equipment-catalog")).to_be_visible()
        expect(page.locator("#equipment-filter")).to_have_value("utility")
        expect(page.locator("#equipment-domain")).to_have_value(domain)
        expect(page.locator("#equipment-search")).to_have_value("")
        expect(page.locator(target)).to_be_focused()
        # Inspect using the focused action; exactly one existing model canvas,
        # both actual LOD draws, then dismiss back to the same visible control.
        if mobile:
            page.locator(target).tap()
        else:
            press(page, 0)
        preview = page.locator("#asset-preview")
        expect(preview).to_have_attribute("data-model-id", utility)
        expect(preview).to_have_attribute("data-preview-state", "ready")
        assert page.locator("#preview-canvas canvas").count() == 1
        high = int(preview.get_attribute("data-triangles"))
        activate("#asset-preview", "#preview-quality")
        expect(preview).to_have_attribute("data-lod", "low")
        low = int(preview.get_attribute("data-triangles"))
        assert 0 < low < high
        activate("#asset-preview", "#preview-close")
        expect(preview).to_be_hidden()
        expect(page.locator(target)).to_be_focused()
        assert page.locator("#preview-canvas canvas").count() == 0
        assert page.evaluate("(key)=>localStorage.getItem(key)", KEY) == stored
        expect(page.locator("#utility-select")).to_have_value(utility)
        assert not errors, errors
        print(f"{'portrait touch' if mobile else 'desktop controller'} {role} episode {chapter}: {utility}, {high}/{low} actual detail/reduced triangles, matching/empty filters, focus return, no storage mutation or page errors", flush=True)
    finally:
        context.close()


if __name__ == "__main__":
    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path=os.environ.get("CHROMIUM_EXECUTABLE") or None,
            headless=True, args=["--no-sandbox", "--disable-dev-shm-usage",
                                 "--use-gl=angle", "--use-angle=swiftshader",
                                 "--enable-unsafe-swiftshader"])
        try:
            case(browser, False, "don", 1, "trace-gloves", "Protection")
            case(browser, True, "ally", 4, "float", "Rescue")
        finally:
            browser.close()
