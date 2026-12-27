"""Isolated Glimpse Tile integration using the actual game and original PBR model.
No camera permissions, media feeds, production requests, or injected mission state.
The standard-layout controller is emulated, not a physical controller.
"""
import json
import os
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

URL = os.getenv('THE_DON_BASE_URL', 'http://127.0.0.1:8784/the-don/index.html')
assert urlparse(URL).hostname in ('127.0.0.1', 'localhost', '::1')
CASES = (
    ('keyboard', 'don', 1, 'Survivors: 3 waiting · 0 following · 0/3 safe'),
    ('touch', 'ally', 3, 'Modules: 0/4 secured · 4 remaining'),
    ('gamepad', 'ally', 4, 'Survivors: 1 waiting · 0 following · 0/1 safe'),
    ('keyboard', 'ally', 2, 'Relay: 0/35s · Beacon 100%'),
    ('touch', 'don', 9, 'Automaton active · Integrity 100%'),
)
with sync_playwright() as p:
    for control, role, chapter, expected in CASES:
        if os.getenv('THE_DON_GLIMPSE_CHAPTER') not in (None, str(chapter)):
            continue
        browser = p.chromium.launch(
            **({'executable_path': os.environ['CHROMIUM_EXECUTABLE']} if 'CHROMIUM_EXECUTABLE' in os.environ else {}),
            headless=True, args=['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        options = {'viewport': {'width': 1366, 'height': 768}}
        if control == 'touch':
            options = {'viewport': {'width': 390, 'height': 844}, 'is_mobile': True,
                       'has_touch': True, 'device_scale_factor': 2}
        context = browser.new_context(**options)
        if control == 'gamepad':
            context.add_init_script("""window.testPad={connected:true,index:0,id:'Test standard pad',mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:16},()=>({pressed:false,value:0}))};
              Object.defineProperty(navigator,'getGamepads',{value:()=>[window.testPad]});""")
        # The virtual utility must not attempt browser camera access.
        context.add_init_script("""window.cameraRequests=0;
          if(navigator.mediaDevices)Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:()=>{window.cameraRequests++;throw Error('No camera access allowed during test')}});""")
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('response', lambda r: errors.append('HTTP '+str(r.status)+' '+r.url) if r.status >= 400 else None)
        page.goto(URL, wait_until='domcontentloaded')
        page.wait_for_function("document.body.dataset.ready==='true'", timeout=45000)

        def press(selector):
            target = page.locator(selector)
            target.tap() if control == 'touch' else target.click()

        press('#play-'+role)
        press('#choose')
        assert page.locator('#episode-grid button').count() == 9
        press(f'#episode-grid button:nth-child({chapter})')
        press('#equipment-toggle')
        page.locator('#equipment-domain').select_option('Espionage')
        page.locator('#equipment-search').fill('Glimpse')
        assert page.locator('#equipment-results').inner_text() == '1 of 58 equipment entries'
        press('[data-equip=glimpse]')
        assert page.locator('#utility-select').input_value() == 'glimpse'
        description = page.locator('#utility-description').inner_text()
        assert 'eight-second fictional scene report' in description
        assert '3 charges' in description and '12s cooldown' in description
        press('[data-preview=glimpse]')
        preview = page.locator('#asset-preview')
        page.wait_for_function("document.querySelector('#asset-preview').dataset.previewState==='ready'")
        high = int(preview.get_attribute('data-triangles'))
        press('#preview-quality')
        low = int(preview.get_attribute('data-triangles'))
        assert (high, low) == (440, 132), (high, low)
        press('#preview-close')
        assert page.locator('#preview-canvas canvas').count() == 0
        press('#equipment-toggle')
        press('#launch')
        page.wait_for_function("TheDon.snapshot().screen==='playing'")
        action = page.locator('#utility-action')
        guide = page.locator('#utility-guide')
        status = page.locator('#utility-status')
        assert action.inner_text() == 'Scene report · V'
        assert action.get_attribute('aria-label') == 'Activate Glimpse Tile fictional scene report'
        assert not guide.inner_text()

        def frames():
            page.evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')

        def activate():
            if control == 'gamepad':
                page.evaluate("testPad.buttons[2]={pressed:true,value:1}")
                frames()
                page.evaluate("testPad.buttons[2]={pressed:false,value:0}")
                frames()
            elif control == 'touch':
                rect = action.bounding_box()
                page.touchscreen.tap(rect['x']+rect['width']/2, rect['y']+rect['height']/2)
            else:
                page.keyboard.press('v')

        before = page.evaluate('TheDon.snapshot()')
        activate()
        page.wait_for_function("TheDon.snapshot().utility.charges===2")
        page.wait_for_function("(label)=>document.getElementById('utility-guide').textContent===label", arg=expected)
        after = page.evaluate('TheDon.snapshot()')
        assert after['mode'] == role and after['episode'] == chapter
        assert after['progress'] == before['progress'] and after['score'] == before['score']
        assert after['utility']['effect'] == 'survey'
        assert '2/3 charges left' in status.inner_text() and 'active' in status.inner_text()
        assert action.get_attribute('aria-disabled') == 'true'
        # On a narrow touch screen the report must remain inside the HUD.
        box = guide.bounding_box()
        hud = page.locator('.health-hud').bounding_box()
        assert box and hud and box['x'] >= hud['x'] and box['x']+box['width'] <= hud['x']+hud['width']+.5
        activate()
        assert page.evaluate("TheDon.snapshot().utility.charges") == 2
        press('#pause')
        frozen = page.evaluate('TheDon.snapshot().utility')
        frozen_report = guide.inner_text()
        page.wait_for_timeout(350)
        assert page.evaluate('TheDon.snapshot().utility') == frozen and guide.inner_text() == frozen_report
        press('#pause')
        live_contact = False
        if chapter == 1:
            # Real keyboard locomotion to an authored fictional survivor,
            # followed by the existing interact action. No state injection.
            for key, condition in (
                ('a', 'TheDon.snapshot().player.x <= -8.25'),
                ('w', 'TheDon.snapshot().player.z <= 16.8'),
            ):
                page.keyboard.down(key)
                try:
                    page.wait_for_function(condition, timeout=30000)
                finally:
                    page.keyboard.up(key)
            page.keyboard.press('e')
            page.wait_for_function("document.getElementById('utility-guide').textContent==='Survivors: 2 waiting · 1 following · 0/3 safe'")
            assert page.evaluate("TheDon.snapshot().utility.charges") == 2
            live_contact = True
        assert page.evaluate('cameraRequests') == 0
        page.reload(wait_until='domcontentloaded')
        page.wait_for_function("document.body.dataset.ready==='true'", timeout=45000)
        press('#continue')
        assert page.locator('#utility-select').input_value() == 'glimpse'
        assert not errors, errors
        print(json.dumps({'input':control,'role':role,'episode':chapter,'report':expected,
         'preview_triangles':[high,low],'charges_left':2,'pause_frozen':True,'camera_requests':0,
         'persisted':True,'live_contact':live_contact,'errors':errors}), flush=True)
        context.close()
        browser.close()
