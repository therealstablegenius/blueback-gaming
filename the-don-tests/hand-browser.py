"""Actual local browser role/viewport regression for weighted hand articulation."""
import json, os
from playwright.sync_api import sync_playwright
viewport=os.getenv('THE_DON_VIEWPORT','desktop')
mode=os.getenv('THE_DON_MODE','ally')
url=os.getenv('THE_DON_BASE_URL','http://127.0.0.1:8784/the-don/index.html?quality=low')
opts=dict(viewport={'width':1366,'height':768}) if viewport=='desktop' else dict(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True)
args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']
constrained=os.getenv('THE_DON_CONSTRAINED_BROWSER')=='1'
if constrained: args+=['--no-zygote','--single-process','--disable-gpu-sandbox','--num-raster-threads=1','--disable-gpu-rasterization']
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
    page.on('console',lambda m:errors.append(m.text) if m.type in ('warning','error') and ('WebGL' in m.text or 'shader' in m.text.lower()) else None)
    page.goto(url,wait_until='domcontentloaded',timeout=30000)
    page.wait_for_function("document.body.dataset.ready==='true'",timeout=30000)
    def click(selector):
        locator=page.locator(selector)
        assert locator.is_visible(),selector
        if constrained: locator.evaluate('(button)=>button.click()')
        else: locator.click()
    click('#continue');click('#launch')
    initial=page.wait_for_function("""() => {
      const s=window.TheDon.snapshot();
      return s.screen==='playing' && [s.rig.ally,s.rig.player].every(r=>r.hands.length===2 && r.hands.every(h=>h.digits===5 && h.vertices===410)) && s;
    }""",timeout=30000).json_value()
    assert initial['mode']==mode and initial['rig']['ally']['don']==(mode=='ally')
    if viewport=='mobile': page.locator('#touch-interact').tap()
    else: page.keyboard.press('e')
    engaged=page.wait_for_function("""() => {
      const s=window.TheDon.snapshot(),p=s.rig.player.hands,a=s.rig.ally.hands;
      return s.character.lastContext==='checkin' && a[0].gesture>.50 && a[0].curl<.15 &&
        p[0].gesture===0 && a[1].curl===.72 && p[1].curl===.72 && s;
    }""",timeout=30000).json_value()
    assert '[fictional dialogue]' in page.locator('#caption').inner_text()
    if viewport=='desktop': page.keyboard.down('d')
    else:
        rect=page.locator('[data-key="ArrowRight"]').bounding_box()
        assert rect
        touch=ctx.new_cdp_session(page)
        touch.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':rect['x']+rect['width']/2,'y':rect['y']+rect['height']/2}]})
    traveling=page.wait_for_function("""x=>{
      const s=window.TheDon.snapshot(),p=s.rig.player,h=s.rig.ally.hands[0];
      return s.player.x>x+.55 && p.pace>.45 && h.gesture<.10 && p.hands[0].curl>.30 && s;
    }""",arg=engaged['player']['x'],timeout=30000).json_value()
    if viewport=='desktop': page.keyboard.up('d')
    else: touch.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    click('#pause')
    before=page.evaluate('window.TheDon.snapshot()')
    click('#inspect-character')
    inspected=page.evaluate('window.TheDon.snapshot()')
    assert inspected['inspecting'] and inspected['camera']['inspectionFace']['onScreen']
    for key in ('player','ally','score','progress'): assert inspected[key]==before[key],key
    click('#pause')
    settled=page.wait_for_function("""() => {
      const s=window.TheDon.snapshot(),a=s.rig.ally.hands[0],p=s.rig.player.hands[0];
      return s.screen==='playing' && s.rig.player.pace<.06 && a.gesture<.01 && p.curl<.25 && s;
    }""",timeout=30000).json_value()
    assert not errors,errors
    print(json.dumps({'viewport':viewport,'mode':mode,'browser':browser.version,'gesture':engaged['rig']['ally']['hands'][0]['gesture'],'openCurl':engaged['rig']['ally']['hands'][0]['curl'],'movingCurl':traveling['rig']['player']['hands'][0]['curl'],'travel':round(traveling['player']['x']-engaged['player']['x'],3),'settledCurl':settled['rig']['player']['hands'][0]['curl'],'errors':errors}),flush=True)
    browser.close()
