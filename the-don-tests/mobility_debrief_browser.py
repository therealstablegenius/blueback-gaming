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
        page.locator('#again').click()
        assert not page.locator('#result').is_visible()
        assert page.locator('#result-checkpoints li').count()==0
        assert page.locator('#scene canvas').count()==0
        assert not errors,errors
        ctx.close()
    browser.close()
