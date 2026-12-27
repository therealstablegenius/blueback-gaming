"""Loopback-only regression for the existing navigation hold, input and preview paths.
No synthetic game state; controller input is synthetic and not hardware certification.
"""
import json
import os
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

URL = os.getenv('THE_DON_BASE_URL', 'http://127.0.0.1:8784/the-don/index.html')
assert urlsplit(URL).hostname in ('127.0.0.1', 'localhost', '::1'), 'Use an isolated local build'
CASES = (
    ('keyboard', 'don', 'iris', 1, {'viewport': {'width': 1366, 'height': 768}}),
    ('touch', 'ally', 'lifeline', 1, {'viewport': {'width': 390, 'height': 844}, 'is_mobile': True, 'has_touch': True}),
    ('gamepad', 'ally', 'iris', 2, {'viewport': {'width': 1366, 'height': 768}}),
)
with sync_playwright() as p:
    for control, role, item, episode, options in CASES:
        browser = p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_EXECUTABLE']} if 'CHROMIUM_EXECUTABLE' in os.environ else {}),
                                   headless=True, args=['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        ctx = browser.new_context(**options)
        if control == 'gamepad':
            ctx.add_init_script("""window.testPad={connected:true,index:0,id:'Synthetic standard pad',mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:16},()=>({pressed:false,value:0}))};Object.defineProperty(navigator,'getGamepads',{value:()=>[window.testPad]});""")
        page = ctx.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(URL, wait_until='domcontentloaded')
        page.wait_for_function("document.body.dataset.ready==='true'", timeout=45000)

        def press(selector):
            node = page.locator(selector)
            node.tap() if control == 'touch' else node.click()

        press('#play-'+role)
        press('#choose')
        assert page.locator('#episode-grid button').count() == 9
        press(f'#episode-grid button:nth-child({episode})')
        page.locator('#utility-select').select_option(item)
        press('#utility-preview')
        preview = page.locator('#asset-preview')
        page.wait_for_function("id=>document.getElementById('asset-preview').dataset.modelId===id", arg=item)
        high = int(preview.get_attribute('data-triangles'))
        press('#preview-quality')
        low = int(preview.get_attribute('data-triangles'))
        assert (high, low) == ((432, 120) if item == 'iris' else (428, 140))
        press('#preview-close')
        assert page.locator('#preview-canvas canvas').count() == 0
        press('#launch')
        page.wait_for_function("TheDon.snapshot().screen==='playing'")
        action = page.locator('#utility-action')
        assert action.inner_text() == ('Guide objective · V' if item == 'iris' else 'Guide evacuation · V')
        assert action.get_attribute('aria-disabled') == 'false'
        if control == 'gamepad':
            page.evaluate("testPad.buttons[2]={pressed:true,value:1}")
        elif control == 'touch':
            press('#utility-action')
        else:
            page.keyboard.press('v')
        page.wait_for_function("TheDon.snapshot().utility.charges===2", timeout=10000)
        if control == 'gamepad':
            page.evaluate("testPad.buttons[2]={pressed:false,value:0}")
        expected = 'relay' if episode == 2 else 'contact' if item == 'iris' else 'gate'
        snapshot = page.evaluate('TheDon.snapshot().utility')
        assert snapshot['navigation']['kind'] == expected
        assert snapshot['navigation']['label'] in page.locator('#utility-guide').inner_text()
        assert action.get_attribute('aria-disabled') == 'true'
        press('#pause')
        frozen = page.evaluate('TheDon.snapshot().utility')
        page.wait_for_timeout(400)
        assert page.evaluate('TheDon.snapshot().utility') == frozen
        assert not errors, errors
        print(json.dumps({'input':control,'role':role,'item':item,'episode':episode,'navigation':snapshot['navigation'],
                          'triangles':[high,low],'paused':True,'errors':errors}), flush=True)
        ctx.close()
        browser.close()
