"""Loopback-only candidate inspection with real WebGL, touch and keyboard.
Controller input is synthetic; no physical device or production requests.
"""
import os
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

URL = os.getenv('THE_DON_BASE_URL', 'http://127.0.0.1:8784/the-don/index.html')
assert urlparse(URL).hostname in ('127.0.0.1', 'localhost', '::1')
KEY = 'bb-the-don-loadout-v1'

with sync_playwright() as p:
    launch = dict(headless=True, args=['--no-sandbox', '--disable-dev-shm-usage',
        '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    if os.getenv('CHROMIUM_EXECUTABLE'):
        launch['executable_path'] = os.environ['CHROMIUM_EXECUTABLE']
    browser = p.chromium.launch(**launch)
    for role, mobile in [('don', False), ('ally', True)]:
        context = browser.new_context(viewport={'width':390 if mobile else 1050,
            'height':844 if mobile else 760}, has_touch=mobile, is_mobile=mobile)
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda err: errors.append(str(err)))
        page.goto(URL, wait_until='domcontentloaded')
        page.wait_for_function("document.body.dataset.ready==='true'", timeout=45000)

        def press(selector):
            target = page.locator(selector)
            (target.tap if mobile else target.click)()

        def stored():
            return page.evaluate('(key)=>localStorage.getItem(key)', KEY)

        press('#play-' + role)
        press('#choose')
        assert page.locator('#episode-grid button').count() == 9
        press('#episode-grid button:nth-child(2)')
        original_selection = page.locator('#utility-select').input_value()
        original_storage = stored()
        press('#utility-plan-toggle')
        press('[data-plan-edit="3"]')
        episode = page.locator('#utility-pin-episode')
        candidate = page.locator('#utility-pin-choice')
        inspect = page.locator('#utility-pin-inspect')
        panel = page.locator('#asset-preview')
        assert episode.input_value() == '3'
        assert inspect.bounding_box()['height'] >= 44
        candidate.select_option('float')
        assert page.locator('#utility-pin-save').is_disabled()
        if mobile:
            press('#utility-pin-inspect')
        else:
            page.evaluate("""() => {
              window.testPad={index:0,id:'test standard',connected:true,mapping:'standard',
                axes:[0,0,0,0],buttons:Array.from({length:16},()=>({pressed:false,value:0}))};
              Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[window.testPad]});
              window.edge=(i,on)=>{testPad.buttons[i]={pressed:on,value:+on}};
            }""")
            page.wait_for_function("document.querySelector('.menu-pad-help')?.textContent.startsWith('Controller:')")
            inspect.focus()
            page.evaluate('edge(0,true)')
        page.wait_for_function("document.querySelector('#asset-preview').dataset.previewState==='ready'")
        if not mobile:
            page.evaluate('edge(0,false)')
        assert panel.get_attribute('data-model-id') == 'float'
        assert inspect.get_attribute('aria-expanded') == 'true'
        assert page.locator('#preview-canvas canvas').count() == 1
        high = int(panel.get_attribute('data-triangles'))
        press('#preview-quality')
        assert panel.get_attribute('data-lod') == 'low'
        low = int(panel.get_attribute('data-triangles'))
        assert 0 < low < high
        press('#preview-turn')
        assert panel.get_attribute('data-rotation') == '45'
        assert stored() == original_storage
        # Explicit dismissal must return focus to the still-live candidate action.
        if not mobile:
            page.wait_for_function("document.querySelector('#asset-preview .menu-pad-help')?.textContent.startsWith('Controller:')")
            page.evaluate('edge(1,true)')
            page.wait_for_function("document.querySelector('#asset-preview').hidden")
            page.evaluate('edge(1,false)')
            assert page.evaluate("document.activeElement.id==='utility-pin-inspect'")
        else:
            press('#preview-close')
        assert not panel.is_visible() and inspect.get_attribute('aria-expanded') == 'false'
        press('#utility-pin-inspect')
        assert panel.get_attribute('data-model-id') == 'float'
        candidate.select_option('iris')
        assert not panel.is_visible() and page.locator('#preview-canvas canvas').count() == 0
        assert inspect.get_attribute('aria-expanded') == 'false'
        press('#utility-pin-inspect')
        assert panel.get_attribute('data-model-id') == 'iris'
        episode.select_option('4')
        assert not panel.is_visible() and inspect.get_attribute('aria-expanded') == 'false'
        candidate.select_option('glyph')
        press('#utility-pin-inspect')
        assert panel.get_attribute('data-model-id') == 'glyph'
        press('#utility-pin-close')
        assert not panel.is_visible() and not page.locator('#utility-plan-editor').is_visible()
        inspect.evaluate("(b)=>b.dispatchEvent(new Event('click'))")
        assert not panel.is_visible()
        assert page.locator('#utility-select').input_value() == original_selection
        assert stored() == original_storage
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert not errors, errors
        print(f'{role}: actual candidate WebGL preview ({high}/{low} triangles), rotation, dismissal, scoped focus and no storage writes passed', flush=True)
        context.close()
    browser.close()
