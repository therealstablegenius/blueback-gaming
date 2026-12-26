"""Loopback-only Float Petal UI/activation regression (requires Chromium).
The route-injected fixture only relocates fictional test actors and suppresses
synthetic encounters; it is not part of the shipped game.
"""
import json
import os
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

URL = os.getenv('THE_DON_BASE_URL', 'http://127.0.0.1:8784/the-don/index.html')
assert urlparse(URL).hostname in ('localhost', '127.0.0.1', '::1')
FIXTURE = """
window.__petalFixture=(mode)=>{
 if(screen!=='playing'||!state)throw Error('Expected running local mission');
 state.drones=[];state.shots=[];state.enemyShots=[];state.spawnCd=999;
 if(!state.objects.length)return;
 const o=state.objects[0];
 if(mode==='contact')Object.assign(o,{x:state.player.x+1,z:state.player.z});
 if(mode==='separate')Object.assign(o,{x:state.player.x+18,z:state.player.z});
 if(mode==='together')Object.assign(o,{x:state.player.x+2,z:state.player.z});
 if(mode==='recharge')state.time=state.inventory.nextAt;
};
"""
CASES = [
 ('keyboard','don',1,{'viewport':{'width':1366,'height':768}}),
 ('touch','ally',4,{'viewport':{'width':390,'height':844},'device_scale_factor':2,'has_touch':True,'is_mobile':True}),
 ('gamepad','ally',7,{'viewport':{'width':1366,'height':768}}),
 ('gated','don',2,{'viewport':{'width':1366,'height':768}}),
]
with sync_playwright() as p:
    for control, role, chapter, options in CASES:
        browser=p.chromium.launch(**({'executable_path':os.environ['CHROMIUM_EXECUTABLE']} if 'CHROMIUM_EXECUTABLE' in os.environ else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        context=browser.new_context(**options)
        if control=='gamepad':
            context.add_init_script("""window.testPad={connected:true,index:0,id:'Float Petal standard pad',mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:16},()=>({pressed:false,value:0}))};
            Object.defineProperty(navigator,'getGamepads',{value:()=>[window.testPad]});""")
        page=context.new_page();errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        def route_game(route):
            response=route.fetch();assert response.ok
            route.fulfill(response=response,body=response.text()+FIXTURE)
        page.route('**/the-don/game.js*',route_game)
        page.goto(URL,wait_until='domcontentloaded')
        page.wait_for_function("document.body.dataset.ready==='true'",timeout=45000)
        def press(selector):
            target=page.locator(selector)
            target.tap() if control=='touch' else target.click()
        press('#play-'+role);press('#choose')
        assert page.locator('#episode-grid button').count()==9
        press(f'#episode-grid button:nth-child({chapter})')
        press('#equipment-toggle')
        page.locator('#equipment-filter').select_option('utility')
        page.locator('#equipment-domain').select_option('Rescue')
        page.locator('#equipment-search').fill('Float Petal')
        assert page.locator('#equipment-results').inner_text()=='1 of 58 equipment entries'
        press('[data-equip=float]')
        assert page.locator('#utility-select').input_value()=='float'
        press('[data-preview=float]')
        preview=page.locator('#asset-preview')
        page.wait_for_function("document.querySelector('#asset-preview').dataset.previewState==='ready'")
        high=int(preview.get_attribute('data-triangles'))
        press('#preview-quality');low=int(preview.get_attribute('data-triangles'))
        assert (high,low)==(1224,320),(high,low)
        press('#preview-close');assert page.locator('#preview-canvas canvas').count()==0
        press('#equipment-toggle');press('#launch')
        page.wait_for_function("TheDon.snapshot().screen==='playing'")
        page.evaluate("__petalFixture('contact')")
        action=page.locator('#utility-action');guide=page.locator('#utility-guide')
        assert action.inner_text()=='Escort beacon · V'
        assert action.get_attribute('aria-label')=='Activate Float Petal fictional escort-group beacon'
        assert action.get_attribute('aria-disabled')=='true'
        status=page.locator('#utility-status')
        assert status.inner_text()==('Float Petal · Not usable in this episode' if control=='gated' else 'Float Petal · 2/2')
        page.keyboard.press('v')
        assert page.evaluate('TheDon.snapshot().utility.charges')==2
        if control=='gated':
            assert 'survivor chapters' in guide.inner_text()
        else:
            if control=='touch':press('#touch-interact')
            else:page.keyboard.press('e')
            page.wait_for_function("document.querySelector('#utility-action').getAttribute('aria-disabled')==='false'")
            before=page.evaluate("TheDon.snapshot()")
            page.evaluate("__petalFixture('separate')")
            if control=='gamepad':
                page.evaluate("testPad.buttons[2]={pressed:true,value:1}")
            elif control=='touch':press('#utility-action')
            else:page.keyboard.press('v')
            page.wait_for_function("TheDon.snapshot().utility.charges===1")
            if control=='gamepad':page.evaluate("testPad.buttons[2]={pressed:false,value:0}")
            after=page.evaluate("TheDon.snapshot()")
            assert after['score']==before['score'] and after['progress']==before['progress']
            assert after['utility']['effect']=='escort-beacon'
            assert '1 separated' in guide.inner_text()
            page.evaluate("__petalFixture('together')")
            page.wait_for_function("document.querySelector('#utility-guide').textContent.includes('Group together')")
            press('#pause')
            frozen=page.evaluate('TheDon.snapshot().utility')
            page.wait_for_timeout(350);assert page.evaluate('TheDon.snapshot().utility')==frozen
            press('#pause')
            page.evaluate("__petalFixture('recharge')")
            page.wait_for_function("document.querySelector('#utility-action').getAttribute('aria-disabled')==='false'")
            if control=='gamepad':page.evaluate("testPad.buttons[2]={pressed:true,value:1}")
            elif control=='touch':press('#utility-action')
            else:page.keyboard.press('v')
            page.wait_for_function("TheDon.snapshot().utility.charges===0")
            if control=='gamepad':page.evaluate("testPad.buttons[2]={pressed:false,value:0}")
            assert '0/2 · Depleted · ' in status.inner_text() and 'active' in status.inner_text()
            assert 'recharge' not in status.inner_text()
            assert action.get_attribute('aria-disabled')=='true'
        assert not errors,errors
        print(json.dumps({'control':control,'role':role,'chapter':chapter,'preview_triangles':[high,low],'gated':control=='gated','errors':errors}),flush=True)
        browser.close()
