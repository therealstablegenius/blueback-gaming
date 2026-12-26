"""Local WebGL regression with deterministic game-state setup.

The Playwright route adds a test-only actor fixture to the served game.js;
no fixture hook is shipped. Equipment selection, activation, simulation,
rendering and input handling are unmodified. No live site may be used.
"""
import json
import os
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

URL = os.getenv('THE_DON_BASE_URL', 'http://127.0.0.1:8784/the-don/index.html')
assert urlparse(URL).hostname in ('localhost', '127.0.0.1', '::1'), 'Run this fixture only on loopback'
OUT = os.getenv('THE_DON_SCREENSHOT_DIR')
CASES = (
    ('keyboard', 'don', 1, {'viewport': {'width': 1366, 'height': 768}}),
    ('touch', 'ally', 5, {'viewport': {'width': 390, 'height': 844}, 'is_mobile': True, 'has_touch': True, 'device_scale_factor': 2}),
    ('gamepad', 'ally', 9, {'viewport': {'width': 1366, 'height': 768}}),
)
# Set only the fictional actor state needed for a repeatable downed-companion
# scenario, outside the ordinary recovery radius. The actual utility must
# perform the recovery via the ordinary keyboard, touch or gamepad handler.
FIXTURE = """
window.__medslingFixture=(offset)=>{
  if(screen!=='playing'||!state)throw Error('Expected a running local mission');
  state.drones=[];state.shots=[];state.enemyShots=[];state.spawnCd=999;
  if(state.boss)state.boss.cool=999;
  Object.assign(state.ally,{x:state.player.x+offset,z:state.player.z,hp:0});
};
"""

with sync_playwright() as p:
    browser = p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_EXECUTABLE']} if 'CHROMIUM_EXECUTABLE' in os.environ else {}), headless=True,
        args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for control, role, chapter, options in CASES:
        context = browser.new_context(**options)
        if control == 'gamepad':
            context.add_init_script("""window.testPad={connected:true,index:0,id:'Test standard pad',mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:16},()=>({pressed:false,value:0}))};
                Object.defineProperty(navigator,'getGamepads',{value:()=>[window.testPad]});""")
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        def route_game(route):
            response = route.fetch()
            assert response.ok
            route.fulfill(response=response, body=response.text()+FIXTURE)
        page.route('**/the-don/game.js*', route_game)
        page.goto(URL, wait_until='domcontentloaded')
        page.wait_for_function("document.body.dataset.ready==='true'", timeout=45000)
        def press(selector):
            locator = page.locator(selector)
            locator.tap() if control == 'touch' else locator.click()
        press('#play-'+role); press('#choose')
        assert page.locator('#episode-grid button').count() == 9
        press(f'#episode-grid button:nth-child({chapter})')
        press('#equipment-toggle')
        page.locator('#equipment-filter').select_option('utility')
        page.locator('#equipment-domain').select_option('Rescue')
        page.locator('#equipment-search').fill('medsling')
        assert page.locator('#equipment-results').inner_text() == '1 of 58 equipment entries'
        press('[data-equip=medsling]')
        assert page.locator('#utility-select').input_value() == 'medsling'
        assert '2 charges' in page.locator('#utility-description').inner_text()
        press('[data-preview=medsling]')
        preview = page.locator('#asset-preview')
        page.wait_for_function("document.querySelector('#asset-preview').dataset.previewState==='ready'")
        high = int(preview.get_attribute('data-triangles'))
        if OUT:
            Path(OUT).mkdir(parents=True, exist_ok=True)
            page.screenshot(path=str(Path(OUT)/f'medsling-inspect-{control}.png'))
        press('#preview-quality')
        low = int(preview.get_attribute('data-triangles'))
        assert (high,low) == (200,116)
        press('#preview-close')
        assert page.locator('#preview-canvas canvas').count() == 0
        press('#equipment-toggle'); press('#launch')
        page.wait_for_function("TheDon.snapshot().screen==='playing'")
        action = page.locator('#utility-action')
        assert 'Recover companion' in action.inner_text()
        assert action.get_attribute('aria-disabled') == 'true'
        page.keyboard.press('v')
        assert page.evaluate("TheDon.snapshot().utility.charges") == 2
        page.evaluate("window.__medslingFixture(6)")
        page.wait_for_function("document.querySelector('#utility-guide').textContent.includes('Companion down')")
        assert action.get_attribute('aria-disabled') == 'true'
        page.keyboard.press('v')
        assert page.evaluate("TheDon.snapshot().utility.charges") == 2
        page.evaluate("window.__medslingFixture(4)")
        page.wait_for_function("document.querySelector('#utility-action').getAttribute('aria-disabled')==='false'")
        assert 'MedSling ready' in page.locator('#utility-guide').inner_text()
        before = page.evaluate('TheDon.snapshot()')
        if control == 'gamepad':
            page.evaluate("testPad.buttons[2]={pressed:true,value:1}")
        elif control == 'touch':
            press('#utility-action')
        else:
            page.keyboard.press('v')
        page.wait_for_function("TheDon.snapshot().utility.charges===1", timeout=5000)
        after = page.evaluate('TheDon.snapshot()')
        if control == 'gamepad':
            page.evaluate("testPad.buttons[2]={pressed:false,value:0}")
        assert after['ally']['hp'] == 20, (before,after)
        assert after['player']['hp'] == before['player']['hp']
        assert after['progress'] == before['progress'] and after['score'] == before['score']
        assert after['mode'] == role and after['episode'] == chapter
        assert after['utility']['cooldown'] > 0
        assert page.locator('#caption').inner_text() == 'Companion +20 HP'
        if control == 'touch':
            # The compact recovery message must not sit under the minimap.
            caption = page.locator('#caption').bounding_box()
            radar = page.locator('#radar').bounding_box()
            assert caption and radar and (caption['x']+caption['width'] <= radar['x'] or caption['y']+caption['height'] <= radar['y']), (caption,radar)
        if OUT:
            page.screenshot(path=str(Path(OUT)/f'medsling-activation-{control}.png'))
        page.keyboard.press('v')
        assert page.evaluate("TheDon.snapshot().utility.charges") == 1
        press('#pause')
        frozen = page.evaluate('TheDon.snapshot().utility.cooldown')
        page.wait_for_timeout(300)
        assert page.evaluate('TheDon.snapshot().utility.cooldown') == frozen
        page.reload(wait_until='domcontentloaded')
        page.wait_for_function("document.body.dataset.ready==='true'", timeout=45000)
        press('#continue')
        assert page.locator('#utility-select').input_value() == 'medsling'
        assert not errors, errors
        print(json.dumps({'input':control,'role':role,'episode':chapter,'preview_triangles':[high,low],'recovered_game_health':20,
           'charge_remaining':1,'outside_range_rejected':True,'pause_frozen':True,'persisted':True,'errors':errors}),flush=True)
        context.close()
    browser.close()
