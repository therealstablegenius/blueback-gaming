"""Verify Relay Crown using the isolated game and real UI handlers; no state injection.
Keyboard movement separates the actors; activation uses keyboard, emulated touch
or a synthetic standard-layout gamepad. No physical-device or hardware-FPS claim.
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
        if os.getenv('THE_DON_RELAY_CASE') not in (None, control):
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
        page.locator('#equipment-domain').select_option('Communications')
        page.locator('#equipment-search').fill('Relay Crown')
        assert page.locator('#equipment-results').inner_text() == '1 of 58 equipment entries'
        press('[data-equip=relay-tower]')
        assert page.locator('#utility-select').input_value() == 'relay-tower'
        assert '3 charges' in page.locator('#utility-description').inner_text()
        press('[data-preview=relay-tower]')
        preview = page.locator('#asset-preview')
        assert preview.get_attribute('data-model-id') == 'relay-tower'
        assert preview.get_attribute('data-preview-state') == 'ready'
        high = int(preview.get_attribute('data-triangles'))
        press('#preview-quality'); low = int(preview.get_attribute('data-triangles'))
        assert (high, low) == (420, 240)
        press('#preview-close')
        assert page.locator('#preview-canvas canvas').count() == 0
        press('#equipment-toggle'); press('#launch')
        page.wait_for_function("TheDon.snapshot().screen==='playing'")
        action = page.locator('#utility-action')
        assert action.get_attribute('aria-label') == 'Activate Relay Crown companion guide'
        # Allow the living companion to settle close to the player. No
        # useful signal means no charge should be spent.
        page.wait_for_function("document.querySelector('#utility-action').getAttribute('aria-disabled')==='true'", timeout=15000)
        assert 'already nearby' in page.locator('#utility-guide').inner_text()
        page.keyboard.press('v')
        assert page.evaluate("TheDon.snapshot().utility.charges") == 3
        # Separate naturally in the game, without changing position/health.
        page.keyboard.down('ArrowUp')
        page.wait_for_function("document.querySelector('#utility-action').getAttribute('aria-disabled')==='false' && TheDon.snapshot().screen==='playing'", timeout=30000)
        before = page.evaluate("TheDon.snapshot()")
        if control == 'gamepad':
            page.evaluate("testPad.buttons[2]={pressed:true,value:1}")
        elif control == 'touch':
            press('#utility-action')
        else:
            page.keyboard.press('v')
        page.wait_for_function("TheDon.snapshot().utility.charges===2", timeout=10000)
        page.keyboard.up('ArrowUp')
        if control == 'gamepad':
            page.evaluate("testPad.buttons[2]={pressed:false,value:0}")
        after = page.evaluate("TheDon.snapshot()")
        assert after['utility']['effect'] == 'rendezvous'
        assert 0 < after['utility']['effectRemaining'] <= 10
        assert 0 < after['utility']['cooldown'] <= 14
        assert after['episode'] == 1 and after['mode'] == role
        assert after['progress'] == before['progress']
        assert 'Companion' in page.locator('#utility-guide').inner_text()
        page.keyboard.press('v')
        assert page.evaluate("TheDon.snapshot().utility.charges") == 2
        press('#pause')
        frozen = page.evaluate("TheDon.snapshot().utility")
        page.wait_for_timeout(300)
        assert page.evaluate("TheDon.snapshot().utility") == frozen
        page.reload(wait_until='domcontentloaded')
        page.wait_for_function("document.body.dataset.ready==='true'", timeout=45000)
        press('#continue')
        assert page.locator('#utility-select').input_value() == 'relay-tower'
        assert not errors, errors
        print(json.dumps({'input':control,'role':role,'episode':1,'preview_triangles':[high,low],'nearby_rejected':True,'guide_active':True,'remaining_charges':2,'pause_frozen':True,'persisted':True,'errors':errors}),flush=True)
        context.close()
        browser.close()
