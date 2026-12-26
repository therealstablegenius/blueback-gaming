"""Browser regression: enter the in-world cave, use the embedded mode, return to the same surface run."""
import os,json
from urllib.parse import parse_qs,urlparse
from playwright.sync_api import sync_playwright
URL=os.getenv('THE_DON_BASE_URL','http://127.0.0.1:8784/the-don/index.html')
with sync_playwright() as p:
    browser=p.chromium.launch(**({'executable_path':os.environ['CHROMIUM_EXECUTABLE']} if 'CHROMIUM_EXECUTABLE' in os.environ else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for label,opts,role,ep in [('desktop',dict(viewport={'width':1366,'height':768}),'ally',1),('mobile',dict(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True),'don',2)]:
      ctx=browser.new_context(**opts);page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
      page.goto(URL);page.bring_to_front();page.wait_for_function("document.body.dataset.ready==='true'")
      page.locator('#play-'+role).click();page.locator('#choose').click();page.locator('#episode-grid button').nth(ep-1).click();page.locator('#launch').click()
      page.wait_for_function("TheDon.snapshot().screen==='playing'")
      assert not page.locator('#cave-enter').is_visible()
      # Another browser tab may have selected the opposite role. The live
      # campaign must hand off its own role, not the shared preference.
      page.evaluate("""role=>{
        const saved=JSON.parse(localStorage.getItem('bb-the-don-v1'));
        saved.mode=role==='don'?'ally':'don';
        localStorage.setItem('bb-the-don-v1',JSON.stringify(saved));
      }""",role)
      # Steer toward the existing arena landmark with bounded real input
      # pulses rather than holding one direction until a sampled HUD update.
      # This avoids skipping the short visible range on software WebGL.
      target=11 if ep%2 else -11
      cdp=ctx.new_cdp_session(page) if label!='desktop' else None
      for attempt in range(24):
        snap=page.evaluate("TheDon.snapshot()")
        if abs(snap['player']['x']-target)<=2.5:break
        positive=snap['player']['x']<target
        key='d' if positive else 'a'
        arrow='ArrowRight' if positive else 'ArrowLeft'
        if label=='desktop':page.keyboard.down(key)
        else:
          pos=page.locator('[data-key='+arrow+']').bounding_box()
          cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':pos['x']+pos['width']/2,'y':pos['y']+pos['height']/2}]})
        try:page.wait_for_timeout(180)
        finally:
          if label=='desktop':page.keyboard.up(key)
          else:cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        page.wait_for_timeout(100)
      if cdp:cdp.detach()
      assert abs(page.evaluate("TheDon.snapshot().player.x")-target)<=3.5,page.evaluate("TheDon.snapshot()")
      page.locator('#cave-enter').wait_for(state='visible',timeout=15000)
      if label=='desktop':page.keyboard.press('e')
      else:page.locator('#cave-enter').tap()
      page.wait_for_function("TheDon.snapshot().screen==='cave'")
      before=page.evaluate("TheDon.snapshot()")
      assert parse_qs(urlparse(page.locator('#cave-frame').get_attribute('src')).query)=={'vehicle':['dustkart'],'role':[role],'episode':[str(ep)],'embedded':['1']}
      frame=page.frame_locator('#cave-frame')
      frame.locator('#start').wait_for()
      assert frame.locator('#fleet button').count()==2
      assert frame.locator('#role').input_value()==role and frame.locator('#episode').input_value()==str(ep)
      assert frame.locator('#role').is_disabled() and frame.locator('#episode').is_disabled()
      frame.locator('#start').click();frame.locator('#scene canvas').wait_for();frame.locator('#camera').click()
      cave=next(f for f in page.frames if 'mobility.html' in f.url)
      snap=cave.evaluate('TheDonMobility.snapshot()')
      assert snap['cave'] and snap['role']==role and snap['episode']==ep and snap['view']=='chase'
      assert page.evaluate("TheDon.snapshot()")==before
      if label=='desktop':frame.locator('#campaign-return').click()
      else:page.locator('#cave-close').tap()
      page.wait_for_function("TheDon.snapshot().screen==='playing'")
      after=page.evaluate("TheDon.snapshot()")
      assert after['episode']==before['episode'] and after['mode']==before['mode'] and after['player']['x']==before['player']['x'] and after['player']['z']==before['player']['z']
      assert after['progress']==before['progress'] and not page.locator('#cave-frame').count() and not errors,errors
      print(json.dumps({'viewport':label,'role':role,'episode':ep,'cave':snap['cave'],'returned':True,'errors':errors}),flush=True)
      ctx.close()
    browser.close()
