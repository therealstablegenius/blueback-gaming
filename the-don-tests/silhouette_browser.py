"""Focused software-WebGL regression for the revised proportions and face inspection."""
import json, os
from pathlib import Path
from playwright.sync_api import sync_playwright

viewport=os.getenv('THE_DON_VIEWPORT','desktop')
mode=os.getenv('THE_DON_MODE','ally')
url=os.getenv('THE_DON_BASE_URL','http://127.0.0.1:8784/the-don/index.html?quality=low')
opts=dict(viewport={'width':1366,'height':768}) if viewport=='desktop' else dict(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True)
args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']
if os.getenv('THE_DON_CONSTRAINED_BROWSER')=='1':
    args+=['--no-zygote','--single-process','--disable-gpu-sandbox','--num-raster-threads=1','--disable-gpu-rasterization']
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE') or None,headless=True,args=args)
    ctx=browser.new_context(**opts)
    ctx.add_init_script("try { localStorage.setItem('bb-the-don-v1',"+json.dumps(json.dumps({'mode':mode,'completed':[],'best':{}}))+") } catch {}")
    if os.getenv('THE_DON_CONSTRAINED_BROWSER')=='1':
        # Cap animation scheduling on memory-constrained software renderers.
        # The actual game tick, WebGL renderer and movement handlers remain in use.
        ctx.add_init_script('''() => {
          const original=window.requestAnimationFrame.bind(window);
          window.requestAnimationFrame=cb=>setTimeout(()=>original(cb),42);
        }''')
    page=ctx.new_page()
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(url,wait_until='domcontentloaded',timeout=30000)
    page.wait_for_function("document.body.dataset.ready==='true'",timeout=30000)
    # Exercise the actual DOM handlers; in constrained hosts avoid extra animation
    # frames spent on Playwright's click-stability checks. Movement still uses input events.
    def click(selector):
        locator=page.locator(selector)
        assert locator.is_visible(),selector
        if os.getenv('THE_DON_CONSTRAINED_BROWSER')=='1':
            locator.evaluate('(button)=>button.click()')
        else:
            locator.click()
    if os.getenv('THE_DON_CONSTRAINED_BROWSER')=='1':
        page.evaluate('''() => {
          for(const id of ['continue','launch','pause']){
            const button=document.getElementById(id);
            if(!button||button.hidden||!button.getClientRects().length)throw Error('Missing button '+id);
            button.click();
          }
        }''')
    else:
        click('#continue')
        click('#launch')
        page.wait_for_function("window.TheDon.snapshot().screen==='playing'")
        click('#pause')
    snapshot=lambda:page.evaluate('window.TheDon.snapshot()')
    initial=snapshot()
    assert initial['screen']=='paused' and initial['mode']==mode and initial['rig']['player']['don']==(mode=='don')
    assert initial['camera']['player']['onScreen'] and initial['camera']['ally']['onScreen'],initial['camera']
    click('#gameplay-camera')
    wide=snapshot()
    assert wide['camera']['player']['onScreen'] and wide['camera']['ally']['onScreen']
    for role in ('player','ally'):
        assert initial['camera'][role]['height']>2*wide['camera'][role]['height'],(initial['camera'],wide['camera'])
    click('#gameplay-camera')
    click('#inspect-character')
    inspected=snapshot()
    face=inspected['camera']['inspectionFace']
    assert inspected['inspecting'] and face['onScreen'] and face['height']>=140,face
    for key in ('player','ally','progress','score'):
        assert inspected[key]==initial[key],key
    print(json.dumps({'stage':'inspection','viewport':viewport,'mode':mode,'close':initial['camera'],'wide':wide['camera'],'face':face}),flush=True)
    if os.getenv('THE_DON_SCREENSHOT_DIR'):
        dest=Path(os.environ['THE_DON_SCREENSHOT_DIR'])
        dest.mkdir(parents=True,exist_ok=True)
        page.screenshot(path=str(dest/f'{viewport}-{mode}-face.png'))
    click('#inspect-character')
    assert 'inspectionFace' not in snapshot()['camera']
    click('#pause')
    assert snapshot()['screen']=='playing'
    if viewport=='desktop':
        page.keyboard.down('d')
        page.wait_for_function("(x)=>window.TheDon.snapshot().player.x>x+.35",arg=initial['player']['x'],timeout=15000)
        page.keyboard.up('d')
    else:
        # Real touch protocol events, held until the simulation advances.
        right=page.locator('[data-key="ArrowRight"]')
        rect=right.bounding_box()
        if rect is None:
            right=page.locator('[data-key="KeyD"]')
            rect=right.bounding_box()
        session=ctx.new_cdp_session(page)
        session.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':rect['x']+rect['width']/2,'y':rect['y']+rect['height']/2}]})
        page.wait_for_function("(x)=>window.TheDon.snapshot().player.x>x+.35",arg=initial['player']['x'],timeout=15000)
        session.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    moved=snapshot()['player']['x']-initial['player']['x']
    assert not errors,errors
    print(json.dumps({'viewport':viewport,'mode':mode,'close':initial['camera'],'wide':wide['camera'],'face':face,'positiveMovement':round(moved,3),'errors':errors}),flush=True)
    browser.close()
