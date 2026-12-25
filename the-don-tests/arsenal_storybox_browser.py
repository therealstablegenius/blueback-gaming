"""Storybox integration against the isolated game fixture. Desktop, emulated
touch and synthetic controller; no injected mission state or physical device."""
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
        def snapshot():
            return page.evaluate('TheDon.snapshot()')
        press('#play-'+role); press('#choose')
        assert page.locator('#episode-grid button').count() == 9
        press('#episode-grid button:nth-child(3)'); press('#equipment-toggle')
        page.locator('#equipment-filter').select_option('utility')
        page.locator('#equipment-domain').select_option('Communications')
        page.locator('#equipment-search').fill('Storybox')
        assert page.locator('#equipment-results').inner_text() == '1 of 58 equipment entries'
        press('[data-equip=storybox]')
        assert page.locator('#utility-select').input_value() == 'storybox'
        assert '2 charges' in page.locator('#utility-description').inner_text()
        assert '8s recharge' in page.locator('#utility-description').inner_text()
        press('[data-preview=storybox]')
        preview = page.locator('#asset-preview')
        assert preview.get_attribute('data-model-id') == 'storybox'
        assert preview.get_attribute('data-preview-state') == 'ready'
        high = int(preview.get_attribute('data-triangles'))
        press('#preview-turn'); press('#preview-quality')
        low = int(preview.get_attribute('data-triangles'))
        assert (high, low) == (452, 188)
        press('#preview-close')
        assert page.locator('#preview-canvas canvas').count() == 0
        press('#equipment-toggle'); press('#launch')
        page.wait_for_function("TheDon.snapshot().screen==='playing'")
        action = page.locator('#utility-action')
        assert action.get_attribute('aria-disabled') == 'true'
        assert 'Awaiting: First module secured' in page.locator('#utility-guide').inner_text()
        page.keyboard.press('v')
        assert snapshot()['utility']['charges'] == 2
        # Move only through the fictional arena to the first generated module.
        page.keyboard.down('w')
        page.wait_for_function("TheDon.snapshot().player.z<=15.5", timeout=15000)
        page.keyboard.up('w')
        page.keyboard.down('a')
        page.wait_for_function("TheDon.snapshot().player.x<=-8", timeout=15000)
        page.keyboard.up('a')
        press('#touch-interact') if control == 'touch' else page.keyboard.press('e')
        page.wait_for_function("TheDon.snapshot().utility.archive.ready", timeout=10000)
        before = snapshot()
        if control == 'gamepad':
            page.evaluate("testPad.buttons[2]={pressed:true,value:1}")
        elif control == 'touch':
            press('#utility-action')
        else:
            page.keyboard.press('v')
        page.wait_for_function("TheDon.snapshot().utility.charges===1", timeout=10000)
        if control == 'gamepad':
            page.evaluate("testPad.buttons[2]={pressed:false,value:0}")
        after = snapshot()
        assert after['progress'] == before['progress']
        assert after['utility']['archive']['entries'][0]['id'] == 'evidence-found'
        assert 'Recorded: First module secured' in page.locator('#utility-guide').inner_text()
        assert action.get_attribute('aria-disabled') == 'true'
        page.keyboard.press('v')
        assert snapshot()['utility']['charges'] == 1
        press('#pause')
        frozen = snapshot()['utility']
        page.wait_for_timeout(400)
        assert snapshot()['utility'] == frozen
        page.reload(wait_until='domcontentloaded')
        page.wait_for_function("document.body.dataset.ready==='true'", timeout=45000)
        press('#continue')
        assert page.locator('#utility-select').input_value() == 'storybox'
        assert not errors, errors
        print(json.dumps({'input': control, 'role': role, 'episode': 3, 'preview_triangles': [high, low], 'recorded': 'evidence-found', 'unearned_rejected': True, 'remaining_charges': 1, 'pause_frozen': True, 'persisted': True, 'errors': errors}), flush=True)
        context.close()
        browser.close()
