"""Actual full-body camera regression for two roles, mobile and desktop."""
import os,json
from pathlib import Path
from playwright.sync_api import sync_playwright
URL=os.getenv('THE_DON_BASE_URL','http://127.0.0.1:8784/the-don/index.html')
shots=os.getenv('THE_DON_SCREENSHOT_DIR')
with sync_playwright() as p:
    browser=p.chromium.launch(**({'executable_path':os.environ['CHROMIUM_EXECUTABLE']} if os.getenv('CHROMIUM_EXECUTABLE') else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for label,opts in [('desktop',dict(viewport={'width':1366,'height':768})),('mobile',dict(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True))]:
      for role in ['ally','don']:
        ctx=browser.new_context(**opts);pg=ctx.new_page();errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
        pg.goto(URL);pg.wait_for_function("()=>document.body.dataset.ready==='true'",timeout=45000)
        pg.locator('#play-'+role).click();pg.locator('#continue').click();pg.locator('#launch').click()
        pg.wait_for_function("()=>TheDon.snapshot().screen==='playing'")
        pg.locator('#pause').click()
        full=pg.evaluate('TheDon.camera()')
        assert full['view']=='full',full
        for actor in ['player','ally']:
            b=full[actor]
            assert 0.02<b['left']<b['right']<.98 and .025<b['top']<b['bottom']<.98,(label,actor,b)
            assert b['height']>=.2,(label,actor,b)
        if shots:
            Path(shots).mkdir(parents=True,exist_ok=True)
            pg.screenshot(path=str(Path(shots)/f'{label}-{role}-full.png'))
        before=pg.evaluate('TheDon.snapshot()')
        pg.locator('#camera-view').click()
        wide=pg.evaluate('TheDon.camera()')
        assert wide['view']=='wide' and full['player']['height']>wide['player']['height']*3,(full,wide)
        after=pg.evaluate('TheDon.snapshot()')
        assert before==after,(before,after)
        if shots: pg.screenshot(path=str(Path(shots)/f'{label}-{role}-wide.png'))
        pg.locator('#camera-view').click()
        assert pg.evaluate('TheDon.camera().view')=='full'
        pg.locator('#inspect-character').click();assert not pg.locator('#camera-view').is_visible()
        pg.locator('#pause').click();pg.wait_for_function("()=>TheDon.snapshot().screen==='playing'")
        assert pg.evaluate('TheDon.camera().view')=='full'
        assert not errors,errors
        print(json.dumps({'viewport':label,'role':role,'full':full,'wide':wide,'errors':errors}),flush=True)
        ctx.close()
    browser.close()
