"""Read-only cross-tab vehicle record refresh with real local storage and WebGL.
Run against a local THE_DON_BASE_URL pointing to index.html (or mobility.html).
"""
import os
from urllib.parse import urljoin, urlparse
from playwright.sync_api import sync_playwright, expect

BASE = os.environ.get("THE_DON_BASE_URL", "http://127.0.0.1:8766/the-don/index.html")
assert urlparse(BASE).hostname in ("localhost", "127.0.0.1", "::1"), "Local fixture only"
KEY = "bb-the-don-living-garden-v1"


def exercise(browser, mobile):
    context = browser.new_context(viewport={"width": 390 if mobile else 1280, "height": 844 if mobile else 900},
                                  is_mobile=mobile, has_touch=mobile, device_scale_factor=1)
    peer = context.new_page()
    peer.goto(urljoin(BASE, "README.md"))
    def publish(data):
        peer.evaluate("([key,data]) => localStorage.setItem(key, JSON.stringify(data))", [KEY, data])
    publish({"courses": {"zephyr": 0}})
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.add_init_script("""
    window.recordEvents=0;window.recordWrites=0;
    window.addEventListener('storage',()=>window.recordEvents++);
    const original=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){
      if(key==='bb-the-don-living-garden-v1')window.recordWrites++;
      return original.call(this,key,value);
    };
    """)
    role, chapter = ("ally", 9) if mobile else ("don", 5)
    page.goto(urljoin(BASE, f"mobility.html?vehicle=zephyr&role={role}&episode={chapter}"))
    page.wait_for_selector("body[data-ready=true]")
    page.bring_to_front()
    def update(data):
        events=page.evaluate("window.recordEvents")
        publish(data)
        page.wait_for_function("(previous)=>window.recordEvents>previous", arg=events)
    def click(selector):
        locator=page.locator(selector)
        if mobile:
            locator.tap()
        else:
            locator.click()
    click("#fleet-pin")
    click('[data-craft="cairn"]')
    page.locator("#fleet-order").select_option("untried")
    cairn=page.locator('[data-craft="cairn"]')
    cairn.focus()
    page.evaluate("window.originalCairn=document.activeElement")
    update({"courses":{"zephyr":0},"meals":4})
    assert page.evaluate("window.originalCairn.isConnected && window.originalCairn===document.activeElement"), "unrelated progress rebuilt the list"
    update({"courses":{"zephyr":5,"cairn":3},"support":{"cairn":2}})
    expect(page.locator("#selected-record")).to_contain_text("3/5 rings · 2/5 support")
    expect(cairn).to_be_focused()
    expect(page.locator("#comparison-reference")).to_contain_text("Zephyr")
    expect(page.locator("#comparison-selected")).to_contain_text("Cairn")
    expect(page.locator("#fleet-order")).to_have_value("untried")
    assert page.locator("canvas").count()==0
    click("#inspect-vehicle")
    panel=page.locator("#vehicle-inspection")
    expect(panel).to_have_attribute("data-model-id","cairn")
    click("#vehicle-preview-turn")
    click("#vehicle-preview-quality")
    page.evaluate("window.retainedCanvas=document.querySelector('#vehicle-preview-canvas canvas')")
    rotation=panel.get_attribute("data-rotation")
    lod=panel.get_attribute("data-lod")
    triangles=panel.get_attribute("data-triangles")
    assert int(triangles)>0 and lod=="low"
    update({"courses":{"zephyr":5,"cairn":4},"support":{"cairn":2}})
    expect(page.locator("#selected-record")).to_contain_text("4/5 rings")
    assert page.evaluate("window.retainedCanvas===document.querySelector('#vehicle-preview-canvas canvas')"), "record only changed: do not replace WebGL canvas"
    expect(panel).to_have_attribute("data-rotation",rotation)
    expect(panel).to_have_attribute("data-lod",lod)
    expect(panel).to_have_attribute("data-triangles",triangles)
    assert page.locator("canvas").count()==1
    click("#vehicle-preview-close")
    assert page.locator("canvas").count()==0
    page.locator("#fleet-progress").select_option("rings")
    expect(cairn).to_be_visible()
    cairn.focus()
    update({"courses":{"zephyr":5,"cairn":5},"support":{"cairn":5}})
    expect(page.locator("#fleet-count")).to_have_text("0 craft")
    expect(page.locator("#fleet-progress")).to_be_focused()
    expect(page.locator("#start")).to_be_disabled()
    expect(page.locator("#comparison-reference")).to_contain_text("Zephyr")
    update({"courses":{"zephyr":0,"cairn":3},"support":{"cairn":0}})
    expect(page.locator("#fleet-count")).to_have_text("2 craft")
    # The empty-string value is corrupt, rather than an absent Garden record.
    events=page.evaluate("window.recordEvents")
    peer.evaluate("(key)=>localStorage.setItem(key,'')",KEY)
    page.wait_for_function("(previous)=>window.recordEvents>previous",arg=events)
    expect(page.locator("#fleet-retry-records")).to_be_visible()
    expect(page.locator("#fleet-count")).to_have_text("2 craft")
    assert peer.evaluate("(key)=>localStorage.getItem(key)",KEY)==""
    # A deliberate delete is different from malformed content.
    events=page.evaluate("window.recordEvents")
    peer.evaluate("(key)=>localStorage.removeItem(key)",KEY)
    page.wait_for_function("(previous)=>window.recordEvents>previous",arg=events)
    expect(page.locator("#fleet-count")).to_have_text("0 craft")
    expect(page.locator("#fleet-retry-records")).to_be_hidden()
    expect(page.locator("#episode")).to_have_value(str(chapter))
    expect(page.locator("#role")).to_have_value(role)
    expect(page.locator("#fleet-order")).to_have_value("untried")
    expect(page.locator("#fleet-progress")).to_have_value("rings")
    assert page.evaluate("window.recordWrites")==0
    assert page.evaluate("window.TheDonMobility.snapshot()") is None
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert not errors, errors
    print(f"{'touch' if mobile else 'desktop'} {role} ep{chapter}: cross-tab records, focus, filters, corrupt/delete, no writes, retained WebGL ({triangles} triangles), no page errors")
    context.close()


if __name__=="__main__":
    with sync_playwright() as p:
        opts={"headless":True,"args":["--no-sandbox","--enable-unsafe-swiftshader","--use-angle=swiftshader","--disable-dev-shm-usage"]}
        if os.environ.get("CHROMIUM_EXECUTABLE"):
            opts["executable_path"]=os.environ["CHROMIUM_EXECUTABLE"]
        browser=p.chromium.launch(**opts)
        print(browser.version)
        for mobile in (False,True):
            exercise(browser,mobile)
        browser.close()
