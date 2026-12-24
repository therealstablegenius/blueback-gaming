"""Actual one-role browser rendering of contextual facial surface poses (not a performance test)."""
import json, os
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
    page.on('console',lambda m:errors.append(m.text) if m.type=='error' and ('WebGL' in m.text or 'shader' in m.text.lower()) else None)
    page.goto(url,wait_until='domcontentloaded',timeout=30000)
    page.wait_for_function("document.body.dataset.ready==='true'",timeout=30000)
    def click(selector):
        locator=page.locator(selector)
        assert locator.is_visible(),selector
        if constrained: locator.evaluate('(button)=>button.click()')
        else: locator.click()
    click('#continue')
    click('#launch')
    opening=page.wait_for_function("""() => {
      const s=window.TheDon.snapshot(), {rig}=s;
      return s.screen==='playing' && rig.ally.mood==='resolve' &&
       rig.ally.skinPose.resolve>.7 && Object.values(rig.player.skinPose).every(w=>w===0) &&
       {mode:s.mode,don:rig.ally.don,pose:rig.ally.skinPose};
    }""",timeout=30000).json_value()
    assert opening['mode']==mode and opening['don']==(mode=='ally')
    assert '[fictional dialogue]' in page.locator('#caption').inner_text()
    if viewport=='mobile':
        page.locator('#touch-interact').tap()
    else:
        page.keyboard.press('e')
    checkin=page.wait_for_function("""() => {
      const {rig,character}=window.TheDon.snapshot();
      return character.lastContext==='checkin' && rig.ally.skinPose.attention>.7 &&
       rig.ally.skinPose.resolve<.3 && Object.values(rig.player.skinPose).every(w=>w===0) && rig.ally.skinPose;
    }""",timeout=30000).json_value()
    click('#pause')
    before=page.evaluate('window.TheDon.snapshot()')
    click('#inspect-character')
    inspected=page.evaluate('window.TheDon.snapshot()')
    assert inspected['inspecting'] and inspected['camera']['inspectionFace']['onScreen']
    for key in ('player','ally','score','progress'): assert inspected[key]==before[key],key
    click('#pause')
    neutral=page.wait_for_function("""() => {
      const s=window.TheDon.snapshot();
      return s.screen==='playing' && s.rig.ally.mood==='neutral' && Object.values(s.rig.ally.skinPose).every(w=>w<.01) && s.rig.ally.skinPose;
    }""",timeout=30000).json_value()
    assert not errors,errors
    print(json.dumps({'viewport':viewport,'mode':mode,'opening':opening,'checkin':checkin,'neutral':neutral,'inspection':inspected['camera']['inspectionFace'],'errors':errors}),flush=True)
    browser.close()
