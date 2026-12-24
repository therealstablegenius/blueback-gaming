"""Actual Chromium software-WebGL checks for roster, remote pilot and mobile ground mode."""
import os,json
from playwright.sync_api import sync_playwright
URL=os.getenv('THE_DON_BASE_URL','http://127.0.0.1:8784/the-don/index.html').rsplit('/',1)[0]+'/skyshield.html'
with sync_playwright() as p:
 b=p.chromium.launch(**({'executable_path':os.environ['CHROMIUM_EXECUTABLE']} if 'CHROMIUM_EXECUTABLE' in os.environ else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for label,opts,mode in [('desktop',dict(viewport={'width':1366,'height':768}),'pilot'),('mobile',dict(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=2),'ground')]:
  c=b.new_context(**opts);pg=c.new_page();errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
  pg.goto(URL);pg.wait_for_function("()=>(document.body.dataset.ready==='true')")
  pg.locator('#roster').click();assert pg.locator('.member').count()==20
  pg.locator('#search').fill('BB-G-20000');assert pg.locator('.member').count()==1;assert 'BB-G-20000' in pg.locator('.member').inner_text()
  pg.locator('#close-roster').click();pg.locator('#mode').select_option(mode);pg.locator('#role').select_option('don');pg.locator('#start').click()
  pg.wait_for_function("()=>(TheDonSkyshield.snapshot()?.status==='playing')");assert pg.locator('#scene canvas').is_visible()
  s=pg.evaluate('TheDonSkyshield.snapshot()');assert s['mode']==mode and s['role']=='don' and len(s['agents'])==10
  if mode=='pilot':
   assert s['view']=='feed';pg.locator('#camera').click();assert pg.evaluate('TheDonSkyshield.snapshot().view')=='overview';pg.locator('#camera').click()
   pg.keyboard.down('d');pg.wait_for_timeout(400);pg.keyboard.up('d')
  else:
   box=pg.locator('[data-motion=right]').bounding_box();client=c.new_cdp_session(pg);client.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':box['x']+box['width']/2,'y':box['y']+box['height']/2}]});pg.wait_for_timeout(400);client.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});client.detach()
  pg.wait_for_function("v=>TheDonSkyshield.snapshot().player.x>v+.01",arg=s['player']['x'],timeout=15000)
  pg.locator('#dodge').click();assert pg.evaluate('TheDonSkyshield.snapshot().dashCd')>0
  pg.locator('#field').click();assert pg.evaluate('TheDonSkyshield.snapshot().shieldCd')>0
  pg.wait_for_function("()=>(TheDonSkyshield.snapshot().droneCount>0)")
  pg.locator('#pause').click();time=pg.evaluate('TheDonSkyshield.snapshot().time');pg.wait_for_timeout(250);assert pg.evaluate('TheDonSkyshield.snapshot().time')==time
  pg.locator('#reset').click();assert pg.locator('#scene canvas').count()==0 and not errors,errors
  print(json.dumps({'viewport':label,'mode':mode,'roster':20000,'active_agents':10,'movement':True,'pause':True,'errors':errors}),flush=True);c.close()
 b.close()
