"""Isolated actual browser mobility smoke; software WebGL, not real hardware."""
import os,json
from pathlib import Path
from playwright.sync_api import sync_playwright
BASE=os.getenv('THE_DON_BASE_URL','http://127.0.0.1:8784/the-don/index.html')
URL=BASE.rsplit('/',1)[0]+'/mobility.html'
SHOTS=os.getenv('THE_DON_SCREENSHOT_DIR')
with sync_playwright() as p:
  browser=p.chromium.launch(**({'executable_path':os.environ['CHROMIUM_EXECUTABLE']} if 'CHROMIUM_EXECUTABLE' in os.environ else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  for label,opts,crafts in [('desktop',dict(viewport={'width':1366,'height':768}),['zephyr','aster','solstice','wren','orchid','cloudline','kite','petal','spark','veil','humming','arc','mistral','lark','comet','lumen','drift','tideglide','dustkart','shieldkart','deepwatch','cairn','bastion','apricot','stoneback','mosaic','silt','puffer','albatross','bluehaven','roadrunner','breakwater','tideway']),('mobile',dict(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=2),['solstice','spark','tideglide','dustkart','deepwatch','cairn','mosaic','silt','albatross','bluehaven','roadrunner','breakwater','tideway'])]:
    ctx=browser.new_context(**opts);page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(URL+'?episode=9',wait_until='domcontentloaded');page.wait_for_function("document.body.dataset.ready==='true'")
    assert page.locator('#fleet [data-craft]').count()==33
    assert page.locator('#episode option').count()==9
    for id in crafts:
      page.locator('[data-craft='+id+']').click()
      page.locator('#start').click()
      page.wait_for_function("TheDonMobility.snapshot()?.status==='playing'",timeout=30000)
      snap=page.evaluate('TheDonMobility.snapshot()');assert snap['id']==id and snap['partner']=='THE DON' and snap['view']=='station'
      assert page.locator('#scene canvas').is_visible()
      page.locator('#camera').click();assert page.evaluate("TheDonMobility.snapshot().view")=='chase'
      if SHOTS and id in ['zephyr','spark','tideglide','dustkart','deepwatch','cairn','bastion','apricot','stoneback','mosaic','silt','puffer','albatross','bluehaven','roadrunner','breakwater','tideway']:
        Path(SHOTS).mkdir(parents=True,exist_ok=True);page.screenshot(path=str(Path(SHOTS)/f'{label}-{id}-chase.png'),timeout=30000)
      page.locator('#camera').click();assert page.evaluate("TheDonMobility.snapshot().view")=='station'
      if SHOTS and id in ['zephyr','spark','tideglide','dustkart','deepwatch','cairn','bastion','apricot','stoneback','mosaic','silt','puffer','albatross','bluehaven','roadrunner','breakwater','tideway']:page.screenshot(path=str(Path(SHOTS)/f'{label}-{id}-station.png'),timeout=30000)
      before=page.evaluate("TheDonMobility.snapshot().player.x")
      if label=='desktop':page.keyboard.down('ArrowRight');page.wait_for_timeout(350);page.keyboard.up('ArrowRight')
      else:
        pos=page.locator('[data-motion=right]').bounding_box();cdp=ctx.new_cdp_session(page)
        cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':pos['x']+pos['width']/2,'y':pos['y']+pos['height']/2}]});page.wait_for_timeout(350);cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});cdp.detach()
      page.wait_for_function("v=>TheDonMobility.snapshot().player.x>v+.01",arg=before,timeout=15000)
      page.locator('#aux').click();assert page.evaluate("TheDonMobility.snapshot().auxUses")>=1
      if id=='deepwatch':assert page.locator('#rescue').is_visible();assert page.locator('#height-label').inner_text()=='DEPTH'
      if id in ['dustkart','shieldkart']:assert page.evaluate("TheDonMobility.snapshot().cave")=='Garden Core'
      page.locator('#pause').click();pause=page.evaluate('TheDonMobility.snapshot().player');page.wait_for_timeout(180);assert page.evaluate('TheDonMobility.snapshot().player')==pause
      page.locator('#reset').click();assert page.locator('#hangar').is_visible();assert page.locator('#scene canvas').count()==0;assert not errors,errors
      print(json.dumps({'viewport':label,'craft':id,'station':snap['station'],'movement':True,'aux':True,'pause':True,'errors':errors}),flush=True)
    ctx.close()
  browser.close()

