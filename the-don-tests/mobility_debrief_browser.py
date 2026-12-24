"""Actual browser regression for the session debrief (desktop and mobile).
Run against an isolated THE DON fixture, never production.
"""
import os
from playwright.sync_api import sync_playwright
URL=os.getenv('THE_DON_BASE_URL','http://127.0.0.1:8784/the-don/index.html').rsplit('/',1)[0]+'/mobility.html'
with sync_playwright() as p:
    browser=p.chromium.launch(**({'executable_path':os.environ['CHROMIUM_EXECUTABLE']} if 'CHROMIUM_EXECUTABLE' in os.environ else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for craft,role,mobile in [('zephyr','ally',False),('cairn','don',True)]:
        ctx=browser.new_context(viewport={'width':390,'height':844} if mobile else {'width':1366,'height':768},has_touch=mobile,is_mobile=mobile)
        page=ctx.new_page();errors=[];page.on('pageerror',lambda error:errors.append(str(error)))
        if not mobile:
            page.add_init_script("""window.replayPad={connected:true,index:0,id:'Replay regression',mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:16},()=>({pressed:false,value:0}))};Object.defineProperty(navigator,'getGamepads',{value:()=>[window.replayPad]});""")
        page.goto(URL+'?vehicle='+craft+'&role='+role+'&episode=9')
        page.wait_for_function("document.body.dataset.ready==='true'")
        page.locator('#quality').select_option('reduced')
        page.locator('#start').click()
        page.wait_for_function("TheDonMobility.snapshot()?.status==='playing'")
        assert not page.locator('#result').is_visible()
        if craft=='cairn':
            page.wait_for_function("TheDonMobility.snapshot().support.phase==='ready'",timeout=45000)
            page.locator('#aux').tap()
        page.wait_for_function("TheDonMobility.snapshot()?.status==='complete'",timeout=120000)
        snapshot=page.evaluate('TheDonMobility.snapshot()')
        assert snapshot['cleared']+snapshot['missed']==5
        assert page.locator('#result').is_visible()
        assert 'Episode 9' in page.locator('#result-context').inner_text()
        assert ('Play as The Don' if role=='don' else 'Fly with The Don') in page.locator('#result-context').inner_text()
        assert 'Local course best '+str(snapshot['cleared'])+' / 5' in page.locator('#result-best').inner_text()
        rows=page.locator('#result-checkpoints li')
        assert rows.count()==5
        for i,checkpoint in enumerate(snapshot['checkpoints']):
            assert rows.nth(i).locator('strong').inner_text()=='Ring '+str(i+1)
            assert rows.nth(i).get_attribute('data-outcome')==('cleared' if checkpoint['outcome']=='cleared' else 'missed')
        signals=page.locator('#result-checkpoints .debrief-support')
        assert signals.count()==(5 if craft=='cairn' else 0)
        if craft=='cairn':
            assert snapshot['support']['completed']==1
            assert 'Support credited' in signals.nth(0).inner_text()
            assert page.locator('#result-checkpoints li[data-outcome=missed]').count()==snapshot['missed']
        assert page.locator('#again').evaluate('(e)=>e===document.activeElement')
        assert not page.locator('#result-previous').is_visible()
        page.evaluate("window.firstCanvas=document.querySelector('#scene canvas')")
        if mobile:
            page.locator('#retry').tap()
        else:
            page.evaluate("replayPad.buttons[15]={pressed:true,value:1}")
            page.wait_for_function("document.activeElement.id==='retry'")
            page.evaluate("replayPad.buttons[15]={pressed:false,value:0}")
            page.wait_for_timeout(150)
            page.evaluate("replayPad.buttons[0]={pressed:true,value:1}")
            page.wait_for_function("TheDonMobility.snapshot()?.status==='playing'")
            page.evaluate("replayPad.buttons[0]={pressed:false,value:0}")
        page.wait_for_function("TheDonMobility.snapshot()?.status==='playing'")
        replay=page.evaluate('TheDonMobility.snapshot()')
        assert replay['id']==craft and replay['role']==role and replay['episode']==9
        assert replay['gate']==0 and replay['cleared']==0 and replay['missed']==0
        assert replay['energy']==100 and replay['auxUses']==0 and replay['view']=='station'
        assert replay['checkpoints']==[]
        assert page.locator('#result-checkpoints li').count()==0
        assert not page.locator('#result-previous').is_visible()
        assert page.evaluate("window.firstCanvas===document.querySelector('#scene canvas')")
        assert page.locator('#scene canvas').count()==1
        assert page.evaluate("TheDonMobility.graphics().quality")=='reduced'
        if craft=='cairn':
            assert replay['support']['completed']==0
        page.wait_for_function("TheDonMobility.snapshot()?.status==='complete'",timeout=120000)
        second=page.evaluate('TheDonMobility.snapshot()')
        assert page.locator('#result-checkpoints li').count()==5
        prior='Previous attempt: '+str(snapshot['cleared'])+'/5 rings'
        if craft=='cairn':
            prior+=' · '+str(snapshot['support']['completed'])+'/5 support'
        assert page.locator('#result-previous').inner_text()==prior
        assert 'Local course best '+str(max(snapshot['cleared'],second['cleared']))+' / 5' in page.locator('#result-best').inner_text()
        page.locator('#again').click()
        assert not page.locator('#result').is_visible()
        assert not page.locator('#result-previous').is_visible()
        assert page.locator('#result-checkpoints li').count()==0
        assert page.locator('#scene canvas').count()==0
        assert not errors,errors
        ctx.close()
    browser.close()
