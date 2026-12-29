"""Isolated desktop/touch-emulated cross-tab loadout verification."""
import os
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

URL = os.getenv("THE_DON_BASE_URL", "http://127.0.0.1:8784/the-don/index.html")
assert urlparse(URL).hostname in ("127.0.0.1", "localhost", "::1")
KEY = "bb-the-don-loadout-v1"

def briefing(page, role, episode):
    page.locator("#play-" + role).click()
    page.locator("#choose").click()
    page.locator("#episode-grid button").nth(episode - 1).click()

def choices(page):
    return page.evaluate("(key) => JSON.parse(localStorage.getItem(key))", KEY)

with sync_playwright() as p:
    launch = {"executable_path": os.environ["CHROMIUM_EXECUTABLE"]} if "CHROMIUM_EXECUTABLE" in os.environ else {}
    browser = p.chromium.launch(**launch, headless=True, args=["--no-sandbox", "--disable-dev-shm-usage", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    for label, options in [
        ("desktop", {"viewport": {"width": 1366, "height": 768}}),
        ("touch", {"viewport": {"width": 390, "height": 844}, "has_touch": True, "is_mobile": True, "device_scale_factor": 2}),
    ]:
        context = browser.new_context(**options)
        a, b = context.new_page(), context.new_page()
        errors = []
        for page in (a, b):
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.goto(URL, wait_until="domcontentloaded")
            page.wait_for_function("document.body.dataset.ready==='true'", timeout=45000)
        briefing(a, "don", 9)
        briefing(b, "ally", 5)
        assert a.locator("#utility-retry-save").is_hidden()
        a.locator("#utility-select").select_option("glyph")
        b.locator("#utility-select").select_option("iris")
        assert choices(a) == choices(b) == {"don": "glyph", "ally": "iris"}
        b.locator("#brief-back").click()
        briefing(b, "don", 3)
        assert b.locator("#utility-select").input_value() == "glyph"
        b.locator("#utility-select").select_option("echo")
        assert choices(a) == {"don": "echo", "ally": "iris"}
        # An externally changed same-role choice does not silently replace the
        # utility displayed in an already-open briefing.
        assert a.locator("#utility-select").input_value() == "glyph"
        a.bring_to_front()
        a.locator("#launch").click()
        a.wait_for_function("TheDon.snapshot().screen==='playing'")
        assert a.evaluate("TheDon.snapshot().utility.id") == "glyph"
        assert a.evaluate("TheDon.snapshot().episode") == 9
        assert a.evaluate("TheDon.snapshot().mode") == "don"
        b.bring_to_front()
        # Corruption is never overwritten; role choice stays available locally
        # and can be persisted after the record is repaired.
        b.evaluate("(key) => localStorage.setItem(key, 'broken record')", KEY)
        b.locator("#utility-select").select_option("lifeline")
        assert "local saving is unavailable" in b.locator("#utility-description").inner_text()
        assert b.evaluate("(key) => localStorage.getItem(key)", KEY) == "broken record"
        retry = b.locator("#utility-retry-save")
        assert retry.is_visible()
        (retry.tap if label == "touch" else retry.click)()
        assert retry.is_visible()
        assert retry.evaluate("(el) => document.activeElement === el")
        assert b.locator("#utility-select").input_value() == "lifeline"
        assert b.evaluate("(key) => localStorage.getItem(key)", KEY) == "broken record"
        b.evaluate("(key) => localStorage.setItem(key, JSON.stringify({don:'echo',ally:'supply'}))", KEY)
        (retry.tap if label == "touch" else retry.click)()
        assert retry.is_hidden()
        assert b.locator("#utility-select").evaluate("(el) => document.activeElement === el")
        assert b.locator("#utility-select").input_value() == "lifeline"
        assert choices(b) == {"don": "lifeline", "ally": "supply"}
        assert "local saving is unavailable" not in b.locator("#utility-description").inner_text()
        assert not errors, errors
        print(label, "cross-tab choices, frozen launch, corruption and recovery verified", flush=True)
        context.close()
    browser.close()
