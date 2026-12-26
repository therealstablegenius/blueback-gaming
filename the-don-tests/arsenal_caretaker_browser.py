"""Loopback-only actual UI/input/preview regression for Caretaker.
Test-only game state setup removes synthetic enemies and repositions existing actors.
No fixture hook or game/character changes are shipped.
"""
import json
import os
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

URL = os.getenv('THE_DON_BASE_URL', 'http://127.0.0.1:8786/the-don/index.html')
assert urlparse(URL).hostname in ('localhost', '127.0.0.1', '::1')
OUT = os.getenv('THE_DON_SCREENSHOT_DIR')
CASES = (
    ('keyboard', 'don', 1, {'viewport': {'width': 1366, 'height': 768}}),
    ('touch', 'ally', 4, {'viewport': {'width': 390, 'height': 844}, 'is_mobile': True, 'has_touch': True, 'device_scale_factor': 2}),
    ('gamepad', 'ally', 9, {'viewport': {'width': 1366, 'height': 768}}),
)
FIXTURE = """
window.__careFixture=(offset)=>{
 if(screen!=='playing'||!state)throw Error('Expected running local mission');
 state.drones=[];state.shots=[];state.enemyShots=[];state.spawnCd=999;
 if(state.boss)state.boss.cool=999;
 Object.assign(state.ally,{x:state.player.x+offset,z:state.player.z,hp:100});
};
window.__careContactFixture=()=>{
 if(screen!=='playing'||!state)throw Error('Expected running local mission');
 // Advance the test clock only after actual cooldown/pause was observed.
 state.time=state.inventory.nextAt;
 const o=state.objects.find(o=>o.kind==='civilian'&&o.state==='waiting');
 if(!o)throw Error('Expected waiting civilian');
 Object.assign(o,{x:state.player.x,z:state.player.z-2});
};
window.__careActorStates=()=>state.objects.map(o=>({id:o.id,state:o.state}));
"""
with sync_playwright() as p:
    for control, role, chapter, options in CASES:
        if os.getenv('THE_DON_CARE_CASE') not in (None, control):
            continue
        browser = p.chromium.launch(**({'executable_path': os.environ['CHROMIUM_EXECUTABLE']} if 'CHROMIUM_EXECUTABLE' in os.environ else {}), headless=True,
            args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        context = browser.new_context(**options)
        if control == 'gamepad':
            context.add_init_script("""window.testPad={connected:true,index:0,id:'Test standard pad',mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:16},()=>({pressed:false,value:0}))};
                Object.defineProperty(navigator,'getGamepads',{value:()=>[window.testPad]});""")
        page=context.new_page();errors=[]
        page.on('pageerror', lambda e:errors.append(str(e)))
        def route_game(route):
            response=route.fetch();assert response.ok
            route.fulfill(response=response,body=response.text()+FIXTURE)
        page.route('**/the-don/game.js*',route_game)
        page.goto(URL,wait_until='domcontentloaded')
        page.wait_for_function("document.body.dataset.ready==='true'",timeout=45000)
        def press(selector):
            locator=page.locator(selector)
            locator.tap() if control=='touch' else locator.click()
        def activate(remaining):
            if control=='gamepad':
                page.evaluate("testPad.buttons[2]={pressed:true,value:1}")
            elif control=='touch':
                press('#utility-action')
            else:
                page.keyboard.press('v')
            page.wait_for_function("n=>TheDon.snapshot().utility.charges===n",arg=remaining,timeout=10000)
            if control=='gamepad':
                page.evaluate("testPad.buttons[2]={pressed:false,value:0}")
        press('#play-'+role);press('#choose')
        assert page.locator('#episode-grid button').count()==9
        press(f'#episode-grid button:nth-child({chapter})')
        press('#equipment-toggle')
        page.locator('#equipment-filter').select_option('utility')
        page.locator('#equipment-domain').select_option('Infantry')
        page.locator('#equipment-search').fill('caretaker')
        assert page.locator('#equipment-results').inner_text()=='1 of 58 equipment entries'
        press('[data-equip=caretaker]')
        assert page.locator('#utility-select').input_value()=='caretaker'
        assert 'one in chapters without survivors' in page.locator('#utility-description').inner_text()
        press('[data-preview=caretaker]')
        preview=page.locator('#asset-preview')
        page.wait_for_function("document.querySelector('#asset-preview').dataset.previewState==='ready'")
        high=(int(preview.get_attribute('data-triangles')),int(preview.get_attribute('data-draws')))
        if OUT:
            Path(OUT).mkdir(parents=True,exist_ok=True)
            page.screenshot(path=str(Path(OUT)/f'caretaker-preview-{control}.png'))
        press('#preview-quality')
        low=(int(preview.get_attribute('data-triangles')),int(preview.get_attribute('data-draws')))
        assert (high,low)==((300,13),(120,9)),(high,low)
        press('#preview-close');assert page.locator('#preview-canvas canvas').count()==0
        press('#equipment-toggle');press('#launch')
        page.wait_for_function("TheDon.snapshot().screen==='playing'")
        action=page.locator('#utility-action')
        assert 'Care check-in' in action.inner_text()
        page.evaluate("window.__careFixture(28)")
        page.wait_for_function("document.querySelector('#utility-action').getAttribute('aria-disabled')==='true'")
        assert 'Companion' in page.locator('#utility-guide').inner_text()
        page.keyboard.press('v')
        assert page.evaluate("TheDon.snapshot().utility.charges") == 2
        page.evaluate("window.__careFixture(2)")
        page.wait_for_function("document.querySelector('#utility-action').getAttribute('aria-disabled')==='false'")
        before=page.evaluate('TheDon.snapshot()');activate(1)
        after=page.evaluate('TheDon.snapshot()')
        assert (after['score']-before['score'],after['progress'])==(30,before['progress'])
        assert after['player']['hp']==before['player']['hp'] and after['ally']['hp']==before['ally']['hp']
        assert after['mode']==role and after['episode']==chapter
        assert after['utility']['care']['checked']==1 and after['utility']['cooldown']>0
        assert page.locator('#caption').inner_text()=='Care check-in +30 pts'
        if control=='touch':
            caption=page.locator('#caption').bounding_box();radar=page.locator('#radar').bounding_box()
            assert caption and radar and (caption['x']+caption['width']<=radar['x'] or caption['y']+caption['height']<=radar['y']),(caption,radar)
        if OUT:
            page.screenshot(path=str(Path(OUT)/f'caretaker-activation-{control}.png'))
        press('#pause');frozen=page.evaluate("TheDon.snapshot().utility.cooldown")
        page.wait_for_timeout(400)
        assert page.evaluate("TheDon.snapshot().utility.cooldown")==frozen
        press('#pause')
        if chapter in (1,4):
            page.evaluate("window.__careContactFixture()")
            page.wait_for_function("document.querySelector('#utility-guide').textContent.includes('Contact a survivor')")
            page.keyboard.press('v');assert page.evaluate("TheDon.snapshot().utility.charges")==1
            if control=='touch':
                press('#touch-interact')
            else:
                page.keyboard.press('e')
            page.wait_for_function("document.querySelector('#utility-action').getAttribute('aria-disabled')==='false'")
            states=page.evaluate('window.__careActorStates()')
            assert any(o['state']=='following' for o in states)
            activate(0)
            assert page.evaluate('TheDon.snapshot().score')==before['score']+60
            assert page.evaluate('TheDon.snapshot().progress')==before['progress']
            assert page.evaluate('window.__careActorStates()')==states
        page.wait_for_function("document.querySelector('#utility-guide').textContent.includes('Complete')")
        assert action.get_attribute('aria-disabled')=='true'
        assert page.locator('#utility-status').inner_text()=='Caretaker · 0 check-ins left'
        page.reload(wait_until='domcontentloaded')
        page.wait_for_function("document.body.dataset.ready==='true'",timeout=45000)
        press('#continue');assert page.locator('#utility-select').input_value()=='caretaker'
        assert not errors,errors
        print(json.dumps({'control':control,'role':role,'chapter':chapter,'preview':high,'reduced':low,'checkins':2 if chapter in (1,4) else 1,'optional_score':60 if chapter in (1,4) else 30,'pause_frozen':True,'persisted':True,'errors':errors}),flush=True)
        context.close();browser.close()
