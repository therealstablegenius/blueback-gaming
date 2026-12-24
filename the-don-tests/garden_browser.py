"""Actual local browser checks: HQ navigation, seats, food, conversation, offline screen and persistence."""
import os,json
from playwright.sync_api import sync_playwright
URL=os.getenv('THE_DON_BASE_URL','http://127.0.0.1:8784/the-don/index.html').rsplit('/',1)[0]+'/garden.html'
with sync_playwright() as p:
 b=p.chromium.launch(**({'executable_path':os.environ['CHROMIUM_EXECUTABLE']} if 'CHROMIUM_EXECUTABLE' in os.environ else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for label,opts,role in [('desktop',dict(viewport={'width':1366,'height':768}),'ally'),('mobile',dict(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=2),'don')]:
  c=b.new_context(**opts);pg=c.new_page();errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
  pg.goto(URL);pg.wait_for_function("()=>(document.body.dataset.ready==='true')");assert pg.locator('#scene canvas').is_visible() and not pg.locator('#error').is_visible()
  pg.locator('#role').select_option(role)
  s=pg.evaluate("TheDonGarden.snapshot()");assert len(s['people'])==24 and s['role']==role
  pg.locator('#dest').select_option('mess');pg.locator('#tour').click()
  pg.wait_for_function("()=>(TheDonGarden.snapshot().station==='mess')",timeout=40000);assert pg.evaluate("TheDonGarden.snapshot().seated")
  pg.locator('[data-meal=roast]').click();assert pg.evaluate("TheDonGarden.snapshot().profile.meals")==1
  pg.locator('[data-topic=meal]').click();assert 'Roast Dinner' in pg.locator('#conversation').inner_text();assert '[Fictional dialogue]' in pg.locator('#conversation').inner_text()
  if label=='desktop' and os.getenv('THE_DON_SCREENSHOT_DIR'):pg.screenshot(path=os.path.join(os.environ['THE_DON_SCREENSHOT_DIR'],'garden-mess.png'))
  pg.locator('#leave').click();pg.locator('#dest').select_option('entertainment');pg.locator('#tour').click()
  pg.wait_for_function("()=>(TheDonGarden.snapshot().station==='entertainment')",timeout=60000)
  pg.locator('#tent-bulletin').wait_for();assert pg.locator('#tent-bulletin').inner_text() and pg.locator('#video-player iframe').count()==0
  pg.locator('#video-url').fill('https://evil.example/watch?v=abcdefghijk');pg.get_by_role('button',name='Play authorized video').click();assert pg.locator('#video-player iframe').count()==0
  pg.locator('#leave').click();pg.reload();pg.wait_for_function("()=>(document.body.dataset.ready==='true')");assert pg.evaluate("TheDonGarden.snapshot().profile.meals")==1;assert len(pg.evaluate("TheDonGarden.snapshot().profile.visited"))==2 and not errors,errors
  print(json.dumps({'viewport':label,'role':role,'mess':True,'meal':True,'conversation':True,'bulletin':True,'invalid_embed_rejected':True,'persistent':True,'page_errors':errors}),flush=True);c.close()
 b.close()
