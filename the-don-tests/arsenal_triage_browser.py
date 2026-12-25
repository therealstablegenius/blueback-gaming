"""Exercise the promoted Triage Arc through real local WebGL and existing input paths.
Touch and gamepad are emulated; hit points and mission state come from normal play.
"""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

URL = os.getenv('THE_DON_BASE_URL', 'http://127.0.0.1:8784/the-don/index.html')
OUT = os.getenv('THE_DON_SCREENSHOT_DIR')
CASES = (
    ('keyboard', 'don', {'viewport': {'width': 1366, 'height': 768}}),
    ('touch', 'ally', {'viewport': {'width': 390, 'height': 844}, 'is_mobile': True, 'has_touch': True, 'device_scale_factor': 2}),
    ('gamepad', 'ally', {'viewport': {'width': 1366, 'height': 768}}),
)

with sync_playwright() as p:
    for control, role, options in CASES:
        if os.getenv('THE_DON_TRIAGE_CASE') not in (None, control):
            continue
        browser = p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_EXECUTABLE']} if 'CHROMIUM_EXECUTABLE' in os.environ else {}), headless=True,
            args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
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
            locator = page.locator(selector)
            locator.tap() if control == 'touch' else locator.click()
        press('#play-'+role)
        press('#choose')
        assert page.locator('#episode-grid button').count() == 9
        # Episode 1's normal synthetic encounters supply health loss naturally.
        press('#episode-grid button:first-child')
        press('#equipment-toggle')
        page.locator('#equipment-filter').select_option('utility')
        page.locator('#equipment-domain').select_option('Medical')
        page.locator('#equipment-search').fill('triage')
        assert page.locator('#equipment-results').inner_text() == '1 of 58 equipment entries'
        press('[data-equip=triage]')
        assert page.locator('#utility-select').input_value() == 'triage'
        assert '2 charges' in page.locator('#utility-description').inner_text()
        assert '24s recharge' in page.locator('#utility-description').inner_text()
        press('[data-preview=triage]')
        preview = page.locator('#asset-preview')
        assert preview.get_attribute('data-model-id') == 'triage'
        assert preview.get_attribute('data-preview-state') == 'ready'
        high = int(preview.get_attribute('data-triangles'))
        press('#preview-quality')
        low = int(preview.get_attribute('data-triangles'))
        assert (high, low) == (368, 104)
        press('#preview-close')
        assert page.locator('#preview-canvas canvas').count() == 0
        press('#equipment-toggle')
        press('#launch')
        page.wait_for_function("TheDon.snapshot().screen==='playing'")
        action = page.locator('#utility-action')
        # No injured actors, no charge consumed. Use keyboard even for the
        # mobile case to verify the shared gate without force-clicking a disabled button.
        assert action.get_attribute('aria-disabled') == 'true'
        page.keyboard.press('v')
        assert page.evaluate("TheDon.snapshot().utility.charges") == 2
        page.wait_for_function("document.querySelector('#utility-action').getAttribute('aria-disabled')==='false' && TheDon.snapshot().screen==='playing'", timeout=90000)
        assert 'Triage ready' in page.locator('#utility-guide').inner_text()
        before = page.evaluate("TheDon.snapshot()")
        if control == 'gamepad':
            page.evaluate("testPad.buttons[2]={pressed:true,value:1}")
        elif control == 'touch':
            press('#utility-action')
        else:
            page.keyboard.press('v')
        page.wait_for_function("TheDon.snapshot().utility.charges===1", timeout=5000)
        after = page.evaluate("TheDon.snapshot()")
        if control == 'gamepad':
            page.evaluate("testPad.buttons[2]={pressed:false,value:0}")
        recovered = after['player']['hp']+after['ally']['hp']-before['player']['hp']-before['ally']['hp']
        assert recovered > 0, (before, after)
        assert recovered <= 32.000001
        assert after['utility']['cooldown'] > 0
        assert after['mode'] == role and after['episode'] == 1
        assert after['progress'] == before['progress']
        page.keyboard.press('v')
        assert page.evaluate("TheDon.snapshot().utility.charges") == 1
        press('#pause')
        frozen = page.evaluate("TheDon.snapshot().utility.cooldown")
        page.wait_for_timeout(300)
        assert page.evaluate("TheDon.snapshot().utility.cooldown") == frozen
        if OUT:
            Path(OUT).mkdir(parents=True, exist_ok=True)
            page.screenshot(path=str(Path(OUT)/f'triage-{control}.png'))
        page.reload(wait_until='domcontentloaded')
        page.wait_for_function("document.body.dataset.ready==='true'", timeout=45000)
        press('#continue')
        assert page.locator('#utility-select').input_value() == 'triage'
        assert not errors, errors
        print(json.dumps({'input':control,'role':role,'episode':1,'preview_triangles':[high,low],'health_recovered':round(recovered,2),'charge_remaining':1,'pause_frozen':True,'persisted':True,'errors':errors}),flush=True)
        context.close()
        browser.close()
