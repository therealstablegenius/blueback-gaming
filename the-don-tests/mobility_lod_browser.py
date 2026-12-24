"""Isolated Chromium software WebGL: compare actual scene counters at both detail tiers."""
import json, os
from playwright.sync_api import sync_playwright

URL=os.getenv('THE_DON_BASE_URL','http://127.0.0.1:8784/the-don/index.html').rsplit('/',1)[0]+'/mobility.html'
with sync_playwright() as p:
  b=p.chromium.launch(**({'executable_path':os.environ['CHROMIUM_EXECUTABLE']} if 'CHROMIUM_EXECUTABLE' in os.environ else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  for profile,opts,crafts,role in [
    ('desktop',dict(viewport={'width':1280,'height':800}),['zephyr','wren','lumen','tideglide','dustkart','deepwatch'],'ally'),
    ('mobile',dict(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=2),['wren','deepwatch'],'don')]:
    ctx=b.new_context(**opts);pg=ctx.new_page();errors=[];pg.on('pageerror',lambda err:errors.append(str(err)))
    pg.goto(URL+'?episode=9');pg.wait_for_function("()=>(document.body.dataset.ready==='true')")
    pg.locator('#role').select_option(role)
    for craft in crafts:
      results={}
      for q in ['detailed','reduced','auto']:
        pg.locator('#quality').select_option(q)
        pg.locator('[data-craft='+craft+']').click();pg.locator('#start').click()
        pg.wait_for_function("()=>(TheDonMobility.graphics()?.drawCalls>0)")
        assert pg.evaluate("TheDonMobility.snapshot().role")==role
        pg.locator('#camera').click()
        pg.locator('#pause').click()
        pg.wait_for_function("()=>(TheDonMobility.snapshot()?.status==='paused')")
        d=pg.evaluate('TheDonMobility.graphics()')
        assert d['quality']==q and d['player']['visible'] and d['partner']['visible'] and d['sceneTriangles']>0 and d['drawCalls']>0
        if q!='auto':
          assert d['player']['level']==d['partner']['level']==q
        if q=='auto' and profile=='mobile':
          assert d['player']['level']==d['partner']['level']=='reduced' and d['pixelRatio']==1
        if q=='reduced':assert d['pixelRatio']<=1
        if q=='auto' and profile=='desktop':assert d['player']['level']=='detailed'
        results[q]=d
        pg.locator('#reset').click();assert pg.locator('#scene canvas').count()==0
        assert pg.evaluate('TheDonMobility.graphics()') is None
      hi,lo=results['detailed'],results['reduced']
      assert lo['player']['triangles']<hi['player']['triangles'] and lo['partner']['triangles']<hi['partner']['triangles']
      # Actual render counters rather than only static model counts: same course and chase camera.
      assert lo['sceneTriangles']<hi['sceneTriangles'],results
      assert not errors,errors
      print(json.dumps({'profile':profile,'craft':craft,'metrics':results,'page_errors':errors}),flush=True)
    ctx.close()
  b.close()
