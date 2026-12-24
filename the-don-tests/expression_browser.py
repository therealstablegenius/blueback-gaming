"""Focused live-page regression for silent companion expressions, one viewport/role per process."""
import json, os
from playwright.sync_api import sync_playwright

viewport=os.environ.get('THE_DON_VIEWPORT','desktop')
mode=os.environ.get('THE_DON_MODE','ally')
url=os.environ.get('THE_DON_BASE_URL','http://127.0.0.1:8784/the-don/index.html')
opts=dict(viewport={'width':1366,'height':768}) if viewport=='desktop' else dict(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True)
args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']
if os.getenv('THE_DON_CONSTRAINED_BROWSER')=='1':
    args+=['--no-zygote','--single-process','--disable-gpu-sandbox','--num-raster-threads=1','--disable-gpu-rasterization']
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE') or None,headless=True,args=args)
    ctx=browser.new_context(**opts)
    ctx.add_init_script("try { localStorage.setItem('bb-the-don-v1',"+json.dumps(json.dumps({'mode':mode,'completed':[],'best':{}}))+") } catch {}")
    page=ctx.new_page()
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(url,wait_until='domcontentloaded',timeout=30000)
    page.wait_for_function("document.body.dataset.ready==='true'",timeout=30000)
    # Exercise the actual menu and launch handlers without an extra mode-reset rebuild.
    page.locator('#continue').click()
    page.locator('#launch').click()
    opening=page.wait_for_function("""() => {
      const s=window.TheDon.snapshot(), {rig}=s;
      return s.screen==='playing' && rig.ally.mood==='resolve' &&
       rig.ally.expression.browY<.153 && rig.player.mood==='neutral' &&
       rig.player.expression.browY===.16 && {mode:s.mode,don:rig.ally.don,face:rig.ally.expression};
    }""").json_value()
    assert opening['mode']==mode and opening['don']==(mode=='ally')
    assert '[fictional dialogue]' in page.locator('#caption').inner_text()
    automatic=page.wait_for_function("""() => {
      const {player,ally,rig}=window.TheDon.snapshot();
      const target=Math.atan2(player.x-ally.x,player.z-ally.z),delta=target-rig.ally.heading;
      const error=Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta)));
      return rig.ally.mood==='resolve' && !rig.ally.checkIn && rig.ally.hands[0].gesture===0 &&
       error<.15 && {error,heading:rig.ally.heading};
    }""").json_value()
    if viewport=='mobile':
        page.locator('#touch-interact').tap()
    else:
        page.keyboard.press('e')
    checkin=page.wait_for_function("""() => {
      const {rig,character}=window.TheDon.snapshot();
      return character.lastContext==='checkin' && rig.ally.mood==='attention' &&
       rig.ally.expression.browY>.168 && rig.player.mood==='neutral' && rig.ally.expression;
    }""").json_value()
    spoken=page.locator('#caption').inner_text()
    assert '[fictional dialogue]' in spoken
    page.locator('#pause').click()
    assert 'Paused' in page.locator('#caption').inner_text()
    page.locator('#pause').click()
    assert page.locator('#caption').inner_text()==spoken
    resumed=page.wait_for_function("""() => {
      const {rig}=window.TheDon.snapshot();
      return rig.ally.mood==='attention' && rig.player.mood==='neutral' && rig.ally.expression;
    }""").json_value()
    neutral=page.wait_for_function("""() => {
      const {rig}=window.TheDon.snapshot();
      return rig.ally.mood==='neutral' && Math.abs(rig.ally.expression.browY-.16)<.001 && rig.ally.expression;
    }""").json_value()
    assert not errors,errors
    print(json.dumps({'viewport':viewport,'mode':mode,'opening':opening,'automatic_facing':automatic,'checkin':checkin,'resumed':resumed,'neutral':neutral,'errors':errors}),flush=True)
    browser.close()
