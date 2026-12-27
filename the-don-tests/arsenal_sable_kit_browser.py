"""Loopback-only Sable Kit gameplay: existing input, simulation and preview.
No injected game state or physical hardware; requires a working Chromium.
"""
import json
import os
from playwright.sync_api import sync_playwright

URL = os.getenv('THE_DON_BASE_URL', 'http://127.0.0.1:8784/the-don/index.html')
CASES = (
    ('keyboard', 'don', {'viewport': {'width': 1366, 'height': 768}}),
    ('touch', 'ally', {'viewport': {'width': 390, 'height': 844}, 'is_mobile': True, 'has_touch': True, 'device_scale_factor': 2}),
    ('gamepad', 'ally', {'viewport': {'width': 1366, 'height': 768}}),
)
with sync_playwright() as p:
    for control, role, options in CASES:
        browser = p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_EXECUTABLE']} if 'CHROMIUM_EXECUTABLE' in os.environ else {}),
            headless=True, args=['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        ctx = browser.new_context(**options)
        if control == 'gamepad':
            ctx.add_init_script("""window.testPad={connected:true,index:0,id:'Synthetic standard pad',mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:16},()=>({pressed:false,value:0}))};Object.defineProperty(navigator,'getGamepads',{value:()=>[window.testPad]});""")
        page = ctx.new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(URL, wait_until='domcontentloaded')
        page.wait_for_function("document.body.dataset.ready==='true'", timeout=45000)
        def press(selector):
            el = page.locator(selector)
            el.tap() if control == 'touch' else el.click()
        def snap():
            return page.evaluate('TheDon.snapshot()')
        press('#play-'+role)
        press('#choose')
        assert page.locator('#episode-grid button').count() == 9
        press('#episode-grid button:nth-child(2)')
        press('#equipment-toggle')
        page.locator('#equipment-filter').select_option('chapter-utility')
        page.locator('#equipment-domain').select_option('Infantry')
        page.locator('#equipment-search').fill('Sable Kit')
        assert page.locator('#equipment-results').inner_text() == '1 of 58 equipment entries'
        press('[data-equip=sable-kit]')
        assert page.locator('#utility-select').input_value() == 'sable-kit'
        assert '18s cooldown' in page.locator('#utility-description').inner_text()
        press('[data-preview=sable-kit]')
        preview = page.locator('#asset-preview')
        page.wait_for_function("document.getElementById('asset-preview').dataset.modelId==='sable-kit'")
        high = int(preview.get_attribute('data-triangles'))
        press('#preview-quality')
        low = int(preview.get_attribute('data-triangles'))
        assert (high, low) == (404, 152)
        press('#preview-close')
        assert page.locator('#preview-canvas canvas').count() == 0
        press('#equipment-toggle')
        press('#launch')
        page.wait_for_function("TheDon.snapshot().screen==='playing'")
        action = page.locator('#utility-action')
        assert action.get_attribute('aria-disabled') == 'true'
        page.keyboard.press('v')
        assert snap()['utility']['charges'] == 2
        # Existing virtual arena movement; damage arises through the normal
        # mission clock. All methods use keyboard for movement, different
        # actual input paths for the equipment button.
        page.keyboard.down('w')
        try:
            page.wait_for_function("TheDon.snapshot().utility.repair.inRange", timeout=15000)
        finally:
            page.keyboard.up('w')
        page.wait_for_function("document.getElementById('utility-action').getAttribute('aria-disabled')==='false'", timeout=20000)
        before = snap()['utility']['repair']['integrity']
        assert 0 < before < 100
        if control == 'gamepad':
            page.evaluate("testPad.buttons[2]={pressed:true,value:1}")
        elif control == 'touch':
            press('#utility-action')
        else:
            page.keyboard.press('v')
        page.wait_for_function("TheDon.snapshot().utility.charges===1", timeout=10000)
        if control == 'gamepad':
            page.evaluate("testPad.buttons[2]={pressed:false,value:0}")
        after = snap()['utility']
        assert after['repair']['integrity'] > before
        assert 0 < after['cooldown'] <= 18
        assert action.get_attribute('aria-disabled') == 'true'
        assert 'Cooldown' in page.locator('#utility-guide').inner_text()
        page.keyboard.press('v')
        assert snap()['utility']['charges'] == 1
        press('#pause')
        frozen = snap()['utility']
        page.wait_for_timeout(400)
        assert snap()['utility'] == frozen
        page.reload(wait_until='domcontentloaded')
        page.wait_for_function("document.body.dataset.ready==='true'", timeout=45000)
        press('#continue')
        assert page.locator('#utility-select').input_value() == 'sable-kit'
        assert not errors, errors
        print(json.dumps({'input': control, 'role': role, 'episode': 2, 'preview_triangles': [high, low],
                          'integrity_before': before, 'integrity_after': after['repair']['integrity'],
                          'remaining_charges': 1, 'pause_frozen': True, 'persisted': True, 'errors': errors}), flush=True)
        ctx.close()
        browser.close()
