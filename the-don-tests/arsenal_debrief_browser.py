"""Reserve-only real game result UI test. Real keyboard or touch input, no run-state injection.
The terminal loss is a genuine simulation outcome. Unit tests separately cover a completed mission.
"""
import os
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

URL = os.getenv('THE_DON_BASE_URL', 'http://127.0.0.1:8784/the-don/index.html')
assert urlparse(URL).hostname in ('127.0.0.1', 'localhost', '::1')
mobile = os.getenv('THE_DON_DEBRIEF_TOUCH') == '1'
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE','/usr/bin/chromium'),
        headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    ctx = browser.new_context(**({'viewport':{'width':390,'height':844},'is_mobile':True,'has_touch':True}
        if mobile else {'viewport':{'width':900,'height':700}}))
    page = ctx.new_page()
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('response',lambda r:errors.append('HTTP '+str(r.status)+' '+r.url) if r.status>=400 else None)
    page.goto(URL,wait_until='domcontentloaded')
    page.wait_for_function("document.body.dataset.ready==='true'",timeout=45000)
    def press(selector):
        loc=page.locator(selector)
        loc.tap() if mobile else loc.click()
    press('#play-ally' if mobile else '#play-don')
    press('#choose')
    assert page.locator('#episode-grid button').count()==9
    press('#episode-grid button:nth-child(9)')
    page.locator('#utility-select').select_option('supply')
    press('#launch')
    page.wait_for_function("TheDon.snapshot().screen==='playing'")
    if mobile:press('#utility-action')
    else:page.keyboard.press('v')
    page.wait_for_function("TheDon.snapshot().utility.charges===1")
    assert page.evaluate("TheDon.snapshot().score")>=75
    # Immediately repeat: a denied cooldown action cannot count twice.
    if mobile:
        rect=page.locator('#utility-action').bounding_box()
        page.touchscreen.tap(rect['x']+rect['width']/2,rect['y']+rect['height']/2)
    else:page.keyboard.press('v')
    assert page.evaluate("TheDon.snapshot().utility.charges")==1
    print('Utility activated: one charge spent and +75 optional points',flush=True)
    # Move from staging toward the fictional encounter; then release input and
    # allow the real scene to reach its terminal state without fighting back.
    if mobile:
        north=page.locator('[data-key=ArrowUp]')
        rect=north.bounding_box()
        # A single actual keyboard-driven movement path is used only on desktop.
        # The mobile case remains at staging, which still experiences the arena.
        assert rect and rect['width']>=32
    else:
        page.keyboard.down('w')
        try:
            page.wait_for_function("TheDon.snapshot().player.z<12 || TheDon.snapshot().screen==='result'",timeout=35000)
        finally:
            page.keyboard.up('w')
    page.wait_for_function("TheDon.snapshot().screen==='result'",timeout=220000)
    assert page.locator('#result-tag').inner_text()=='MISSION FAILED'
    assert page.locator('#result-utility').is_visible()
    assert page.locator('#result-utility-summary').inner_text()=='Supply Loom · 1/2 charges used'
    assert page.locator('#result-utility-detail').inner_text()=='Optional utility points: +75'
    box=page.locator('#result-utility').bounding_box()
    inner=page.locator('#result .panel').bounding_box()
    assert box and inner and box['x']>=inner['x'] and box['x']+box['width']<=inner['x']+inner['width']+.5
    print(('Touch/ally' if mobile else 'Keyboard/Don')+' terminal result: '+page.locator('#result-utility').inner_text().replace('\n',' | '),flush=True)
    press('#retry')
    assert not page.locator('#result-utility').is_visible()
    press('#launch')
    page.wait_for_function("TheDon.snapshot().screen==='playing' && TheDon.snapshot().utility.charges===2")
    assert not page.locator('#result-utility').is_visible()
    print('Retry: fresh 2-charge inventory, prior terminal result hidden',flush=True)
    assert not errors,errors
    browser.close()
