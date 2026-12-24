"""Focused live-game rescue locomotion test; run for both viewports and modes."""
import json, math, os
from playwright.sync_api import sync_playwright

viewport=os.getenv('THE_DON_VIEWPORT','desktop')
mode=os.getenv('THE_DON_MODE','ally')
url=os.getenv('THE_DON_BASE_URL','http://127.0.0.1:8784/the-don/index.html?quality=low')
opts=dict(viewport={'width':1366,'height':768}) if viewport=='desktop' else dict(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True)
args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']
constrained=os.getenv('THE_DON_CONSTRAINED_BROWSER')=='1'
if constrained:
    args+=['--no-zygote','--single-process','--disable-gpu-sandbox','--num-raster-threads=1','--disable-gpu-rasterization']
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE') or None,headless=True,args=args)
    ctx=browser.new_context(**opts)
    ctx.add_init_script("try { localStorage.setItem('bb-the-don-v1',"+json.dumps(json.dumps({'mode':mode,'completed':[],'best':{}}))+") } catch {}")
    if constrained:
        ctx.add_init_script('''() => {
          const original=window.requestAnimationFrame.bind(window);
          window.requestAnimationFrame=cb=>setTimeout(()=>original(cb),42);
        }''')
    page=ctx.new_page()
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(url,wait_until='domcontentloaded',timeout=30000)
    page.wait_for_function("document.body.dataset.ready==='true'",timeout=30000)
    def click(selector):
        el=page.locator(selector)
        assert el.is_visible(),selector
        if constrained: el.evaluate('(button)=>button.click()')
        else: el.click()
    click('#continue');click('#launch')
    snapshot=lambda:page.evaluate('window.TheDon.snapshot()')
    page.wait_for_function("window.TheDon.snapshot().screen==='playing'")
    initial=snapshot();assert initial['mode']==mode
    assert initial['rig']['player']['don']==(mode=='don')
    assert initial['character']['speaker']==('THE DON' if mode=='ally' else 'COALITION PARTNER')
    survivor=initial['objectives'][0]
    assert survivor['kind']=='civilian' and survivor['state']=='waiting' and survivor['rig']['pace']==0 and survivor['visible']
    session=ctx.new_cdp_session(page) if viewport=='mobile' else None
    def move(key,condition):
        if session:
            el=page.locator('[data-key="'+key+'"]')
            r=el.bounding_box();assert r
            session.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':r['x']+r['width']/2,'y':r['y']+r['height']/2}]})
        else: page.keyboard.down(key)
        try: page.wait_for_function(condition,timeout=45000,polling=100)
        finally:
            if session: session.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
            else: page.keyboard.up(key)
    # Approach the actual first survivor from the game's start, then recruit them.
    move('ArrowLeft',"(window.TheDon.snapshot().player.x<=-8)")
    move('ArrowUp',"(window.TheDon.snapshot().player.z<=16)")
    if session: click('#touch-interact')
    else: page.keyboard.press('e')
    page.wait_for_function("window.TheDon.snapshot().objectives[0].state==='following'",timeout=15000)
    # Lead them south; prove the moving render rig rotates and flexes its knees.
    move('ArrowDown',"""(() => {const s=window.TheDon.snapshot().objectives[0];return s.z>15 && s.rig.pace>.6 && Math.max(...s.rig.knees)>.15 && Math.abs(Math.atan2(Math.sin(s.rig.heading-s.heading),Math.cos(s.rig.heading-s.heading)))<.2})()""")
    moving=snapshot()['objectives'][0]
    assert moving['visible'] and moving['z']>survivor['z']+1,moving
    page.wait_for_function("window.TheDon.snapshot().objectives[0].rig.pace<.05",timeout=25000,polling=100)
    resting=snapshot()['objectives'][0]
    assert resting['state']=='following' and resting['rig']['pace']<.05
    click('#pause');paused=snapshot()
    assert paused['screen']=='paused' and paused['progress']==0
    assert not errors,errors
    print(json.dumps({'viewport':viewport,'mode':mode,'start':survivor,'moving':moving,'resting':resting,'errors':errors}),flush=True)
    browser.close()
