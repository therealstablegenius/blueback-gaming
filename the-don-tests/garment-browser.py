"""Exercise original weighted garments in real WebGL gameplay, not a frame-rate benchmark."""
import json, os
from pathlib import Path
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
    page.on('console',lambda m:errors.append(m.text) if m.type in ('error','warning') and ('WebGL' in m.text or 'shader' in m.text.lower()) else None)
    page.goto(url,wait_until='domcontentloaded',timeout=30000)
    page.wait_for_function("document.body.dataset.ready==='true'",timeout=30000)
    def click(selector):
        locator=page.locator(selector)
        assert locator.is_visible(),selector
        if constrained: locator.evaluate('(button)=>button.click()')
        else: locator.click()
    click('#continue')
    click('#launch')
    # Launch replaces home and briefing rigs, including their GPU skeleton resources.
    initial=page.wait_for_function("""() => {
      const s=window.TheDon.snapshot();
      return s.screen==='playing' && s.rig.player.garmentMeshes===4 &&
        s.rig.ally.garmentMeshes===4 && s;
    }""",timeout=30000).json_value()
    assert initial['mode']==mode and initial['rig']['player']['don']==(mode=='don')
    assert initial['rig']['player']['garmentVertices']==initial['rig']['ally']['garmentVertices']==768
    assert initial['camera']['player']['onScreen'] and initial['camera']['ally']['onScreen']
    if viewport=='desktop':
        page.keyboard.down('d')
    else:
        rect=page.locator('[data-key="ArrowRight"]').bounding_box()
        assert rect
        touch=ctx.new_cdp_session(page)
        touch.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':rect['x']+rect['width']/2,'y':rect['y']+rect['height']/2}]})
    moving=page.wait_for_function("""x=>{
      const s=window.TheDon.snapshot(),p=s.rig.player;
      return s.player.x>x+.55 && p.pace>.45 && Math.max(...p.knees)>.22 &&
       p.garmentMeshes===4 && p.garmentVertices===768 && s;
    }""",arg=initial['player']['x'],timeout=30000).json_value()
    if viewport=='desktop': page.keyboard.up('d')
    else: touch.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    click('#pause')
    paused=page.evaluate('window.TheDon.snapshot()')
    assert paused['screen']=='paused' and paused['rig']['player']['garmentMeshes']==4
    if os.getenv('THE_DON_SCREENSHOT_DIR'):
        dest=Path(os.environ['THE_DON_SCREENSHOT_DIR'])
        dest.mkdir(parents=True,exist_ok=True)
        page.screenshot(path=str(dest/f'{viewport}-{mode}-garment.png'))
    click('#inspect-character')
    inspected=page.evaluate('window.TheDon.snapshot()')
    assert inspected['inspecting'] and inspected['camera']['inspectionFace']['onScreen']
    for key in ('player','ally','progress','score'):
        assert paused[key]==inspected[key],key
    click('#pause')
    settled=page.wait_for_function("""() => {
      const s=window.TheDon.snapshot();
      return s.screen==='playing' && s.rig.player.pace<.06 && s.rig.player.garmentMeshes===4 && s.rig.player;
    }""",timeout=30000).json_value()
    assert not errors,errors
    print(json.dumps({'viewport':viewport,'mode':mode,'garmentsPerActor':moving['rig']['player']['garmentMeshes'],'weightedVerticesPerActor':moving['rig']['player']['garmentVertices'],'movement':round(moving['player']['x']-initial['player']['x'],3),'kneeRadians':max(moving['rig']['player']['knees']),'settledPace':settled['pace'],'inspectionFace':inspected['camera']['inspectionFace'],'errors':errors}),flush=True)
    browser.close()
