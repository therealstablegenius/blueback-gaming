"""Isolated browser regression: no production, external camera, account or location access."""
import os, json
from playwright.sync_api import sync_playwright
url=os.getenv('THE_DON_BASE_URL','http://127.0.0.1:8784/the-don/index.html')
with sync_playwright() as p:
    browser=p.chromium.launch(**({'executable_path':os.environ['CHROMIUM_EXECUTABLE']} if 'CHROMIUM_EXECUTABLE' in os.environ else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for label,opts in [('desktop',dict(viewport={'width':1366,'height':768})),('mobile',dict(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True))]:
      for role,utility in [('don','iris'),('ally','glimpse')]:
        context=browser.new_context(**opts); page=context.new_page(); errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.goto(url,wait_until='domcontentloaded',timeout=30000)
        page.wait_for_function("document.body.dataset.ready==='true'",timeout=45000)
        page.locator('#play-'+role).click()
        page.locator('#choose').click()
        assert page.locator('#episode-grid button').count()==9
        page.locator('#episode-grid button').first.click()
        page.locator('#equipment-toggle').click()
        assert page.locator('#equipment-catalog [data-asset-id]').count()==58
        assert page.locator('#equipment-catalog [data-readiness=utility]').count()==13
        assert page.locator('#equipment-catalog [data-readiness=concept]').count()==11
        assert page.locator('#equipment-catalog [data-readiness=vehicle]').count()==32
        assert page.locator('[data-vehicle=cairn]').get_attribute('href').endswith('vehicle=cairn&role='+role+'&episode=1')
        page.locator('#equipment-toggle').click()
        page.locator('#utility-select').select_option(utility)
        assert 'charges' in page.locator('#utility-description').inner_text()
        page.locator('#launch').click()
        page.wait_for_function("window.TheDon.snapshot().screen==='playing'")
        assert page.evaluate("TheDon.snapshot().utility.id")==utility
        if label=='mobile':page.locator('#utility-action').tap()
        else:page.keyboard.press('v')
        page.wait_for_function("TheDon.snapshot().utility.charges===2")
        assert page.locator('#utility-guide').inner_text()
        after=page.evaluate("TheDon.snapshot().utility")
        assert after['cooldown']>0
        if label=='mobile':page.locator('#utility-action').tap(force=True)
        else:page.keyboard.press('v')
        assert page.evaluate("TheDon.snapshot().utility.charges")==2
        page.locator('#pause').click()
        frozen=page.evaluate("TheDon.snapshot().utility.cooldown")
        page.wait_for_timeout(300)
        assert page.evaluate("TheDon.snapshot().utility.cooldown")==frozen
        page.locator('#pause').click()
        assert page.evaluate("TheDon.snapshot().mode")==role
        assert not errors,errors
        # Briefing persistence is checked on reload, not by injecting storage.
        page.reload(wait_until='domcontentloaded')
        page.wait_for_function("document.body.dataset.ready==='true'",timeout=45000)
        page.locator('#continue').click()
        assert page.locator('#utility-select').input_value()==utility
        print(json.dumps({'viewport':label,'role':role,'catalog':58,'utility':utility,'remaining_after_use':2,'pause_frozen':True,'persisted':True,'errors':errors}),flush=True)
        context.close()
    browser.close()

