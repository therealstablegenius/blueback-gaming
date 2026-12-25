"""Exercise Field Grid on the isolated campaign with actual in-game shield use.
Desktop keyboard, emulated touch, and synthetic standard-layout controller.
No injected simulation state, no physical device or hardware performance claim.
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
        if os.getenv('THE_DON_GRID_CASE') not in (None, control):
            continue
        browser = p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_EXECUTABLE']} if 'CHROMIUM_EXECUTABLE' in os.environ else {}), headless=True,
            args=['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        context = browser.new_context(**options)
        if control == 'gamepad':
            context.add_init_script("""window.testPad={connected:true,index:0,id:'Test standard pad',mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:16},()=>({pressed:false,value:0}))};
              Object.defineProperty(navigator,'getGamepads',{value:()=>[window.testPad]});""")
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(URL, wait_until='domcontentloaded')
        page.wait_for_function("document.body.dataset.ready==='true'", timeout=45000)
        def press(selector):
            element = page.locator(selector)
            element.tap() if control == 'touch' else element.click()
        press('#play-'+role); press('#choose')
        assert page.locator('#episode-grid button').count() == 9
        press('#episode-grid button:first-child'); press('#equipment-toggle')
        page.locator('#equipment-filter').select_option('utility')
        page.locator('#equipment-domain').select_option('Logistics')
        page.locator('#equipment-search').fill('Field Grid')
        assert page.locator('#equipment-results').inner_text() == '1 of 58 equipment entries'
        press('[data-equip=field-grid]')
        assert page.locator('#utility-select').input_value() == 'field-grid'
        assert '2 charges' in page.locator('#utility-description').inner_text()
        assert '24s recharge' in page.locator('#utility-description').inner_text()
        press('[data-preview=field-grid]')
        preview = page.locator('#asset-preview')
        assert preview.get_attribute('data-model-id') == 'field-grid'
        assert preview.get_attribute('data-preview-state') == 'ready'
        high = int(preview.get_attribute('data-triangles'))
        press('#preview-quality'); low = int(preview.get_attribute('data-triangles'))
        assert (high, low) == (348, 132)
        press('#preview-close')
        assert page.locator('#preview-canvas canvas').count() == 0
        press('#equipment-toggle'); press('#launch')
        page.wait_for_function("TheDon.snapshot().screen==='playing'")
        action = page.locator('#utility-action')
        assert action.get_attribute('aria-label') == 'Activate Field Grid emergency shield reserve'
        assert action.get_attribute('aria-disabled') == 'true'
        assert '25% shield or less' in page.locator('#utility-guide').inner_text()
        page.keyboard.press('v')
        assert page.evaluate("TheDon.snapshot().utility.charges") == 2
        # Spend only the normal in-game Aegis shield reserve. No state mutation.
        for _ in range(3):
            if control == 'touch':
                press('#touch-shield')
            else:
                page.keyboard.press('q')
        page.wait_for_function("document.getElementById('shield').value<=25")
        assert action.get_attribute('aria-disabled') == 'true'
        assert 'active field to expire' in page.locator('#utility-guide').inner_text()
        page.keyboard.press('v')
        assert page.evaluate("TheDon.snapshot().utility.charges") == 2
        page.wait_for_function("document.getElementById('utility-action').getAttribute('aria-disabled')==='false'", timeout=30000)
        assert '+55 shield points' in page.locator('#utility-guide').inner_text()
        before = page.evaluate("({shield:document.getElementById('shield').value,s: TheDon.snapshot()})")
        if control == 'gamepad':
            page.evaluate("testPad.buttons[2]={pressed:true,value:1}")
        elif control == 'touch':
            press('#utility-action')
        else:
            page.keyboard.press('v')
        page.wait_for_function("TheDon.snapshot().utility.charges===1 && document.getElementById('shield').value>=55", timeout=10000)
        if control == 'gamepad':
            page.evaluate("testPad.buttons[2]={pressed:false,value:0}")
        after = page.evaluate("({shield:document.getElementById('shield').value,s:TheDon.snapshot()})")
        # Ordinary simulation regeneration may advance while the real input
        # event and HUD update are delivered; exact gain is tested natively.
        assert after['shield'] >= before['shield'] + 54
        assert 0 < after['s']['utility']['cooldown'] <= 24
        assert after['s']['utility']['effect'] is None
        assert after['s']['episode'] == 1 and after['s']['mode'] == role
        assert after['s']['progress'] == before['s']['progress']
        page.keyboard.press('v')
        assert page.evaluate("TheDon.snapshot().utility.charges") == 1
        press('#pause')
        frozen = page.evaluate("TheDon.snapshot().utility")
        page.wait_for_timeout(400)
        assert page.evaluate("TheDon.snapshot().utility") == frozen
        page.reload(wait_until='domcontentloaded')
        page.wait_for_function("document.body.dataset.ready==='true'", timeout=45000)
        press('#continue')
        assert page.locator('#utility-select').input_value() == 'field-grid'
        assert not errors, errors
        print(json.dumps({'input':control,'role':role,'episode':1,'preview_triangles':[high,low],'shield_before':before['shield'],'shield_after':after['shield'],'full_reserve_rejected':True,'live_field_rejected':True,'remaining_charges':1,'pause_frozen':True,'persisted':True,'errors':errors}),flush=True)
        context.close()
        browser.close()
