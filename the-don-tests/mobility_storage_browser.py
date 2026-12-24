"""Browser regression for denied storage during vehicle debrief/replay.
Serve an isolated THE DON fixture, never production.
"""
import os
from playwright.sync_api import sync_playwright
URL=os.getenv('THE_DON_BASE_URL','http://127.0.0.1:8784/the-don/index.html').rsplit('/',1)[0]+'/mobility.html'
with sync_playwright() as p:
    browser=p.chromium.launch(**({'executable_path':os.environ['CHROMIUM_EXECUTABLE']} if 'CHROMIUM_EXECUTABLE' in os.environ else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for craft,role,mobile,failure in [('zephyr','ally',False,'getter'),('cairn','don',True,'quota')]:
        ctx=browser.new_context(viewport={'width':390,'height':844} if mobile else {'width':1366,'height':768},has_touch=mobile,is_mobile=mobile)
        page=ctx.new_page();errors=[];page.on('pageerror',lambda error:errors.append(str(error)))
        if failure=='getter':
            page.add_init_script("""Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Blocked for regression','SecurityError')}})""")
        else:
            page.add_init_script("""const original=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key==='bb-the-don-living-garden-v1')throw new DOMException('Quota regression','QuotaExceededError');return original.call(this,key,value)}""")
        page.goto(URL+'?vehicle='+craft+'&role='+role+'&episode=9')
        page.wait_for_function("document.body.dataset.ready==='true'")
        page.locator('#quality').select_option('reduced')
        page.locator('#start').click()
        page.wait_for_function("TheDonMobility.snapshot()?.status==='playing'")
        if mobile:
            page.wait_for_function("TheDonMobility.snapshot().support.phase==='ready'",timeout=45000)
            page.locator('#aux').tap()
        page.wait_for_function("TheDonMobility.snapshot()?.status==='complete'",timeout=120000)
        snap=page.evaluate('TheDonMobility.snapshot()')
        assert page.locator('#result').is_visible()
        assert page.locator('#result-checkpoints li').count()==5
        assert 'local save unavailable' in page.locator('#result-best').inner_text()
        assert str(snap['cleared'])+' / 5' in page.locator('#result-best').inner_text()
        page.locator('#retry').click()
        page.wait_for_function("TheDonMobility.snapshot()?.status==='playing'")
        assert page.evaluate('TheDonMobility.snapshot().gate')==0
        page.locator('#reset').click()
        assert page.locator('#hangar').is_visible()
        assert 'local save unavailable' in page.locator('#selected-record').inner_text()
        assert str(snap['cleared'])+'/5 rings' in page.locator('#selected-record').inner_text()
        assert not errors,errors
        ctx.close()
    browser.close()
