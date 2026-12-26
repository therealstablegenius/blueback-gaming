"""Original ground and marine relief fleet, real Chromium with software WebGL."""
import os,json
from playwright.sync_api import sync_playwright
URL=os.getenv('THE_DON_BASE_URL','http://127.0.0.1:8784/the-don/index.html')
MOB=URL.rsplit('/',1)[0]+'/mobility.html'
CHROME=os.getenv('CHROMIUM_EXECUTABLE')
with sync_playwright() as p:
 browser=p.chromium.launch(**({'executable_path':CHROME} if CHROME else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for label,options,cases in [
  ('desktop',dict(viewport={'width':1100,'height':730}),['cairn','bastion','apricot','stoneback']),
  ('mobile',dict(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=2),['mosaic','silt','puffer','albatross','bluehaven','roadrunner','breakwater','tideway'])]:
  role='don' if label=='desktop' else 'ally'
  ctx=browser.new_context(**options);page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  # Actual catalog navigation, including role selection and valid hangar pick.
  page.goto(URL);page.wait_for_function("document.body.dataset.ready==='true'")
  page.locator('#play-'+role).click();page.locator('#choose').click();page.locator('#episode-grid button').first.click()
  page.locator('#equipment-toggle').click()
  page.locator('[data-vehicle='+cases[0]+']').click()
  page.wait_for_function("document.body.dataset.ready==='true' && !!window.TheDonMobility")
  assert page.locator('#role').input_value()==role
  assert page.locator('[data-craft='+cases[0]+']').get_attribute('aria-pressed')=='true'
  for id in cases:
   results={}
   for quality in ['detailed','reduced']:
    page.locator('[data-craft='+id+']').click();page.locator('#quality').select_option(quality)
    page.locator('#start').click();page.wait_for_function("TheDonMobility.snapshot()?.status==='playing'")
    assert page.evaluate('TheDonMobility.snapshot().role')==role
    page.locator('#camera').click();page.wait_for_function("TheDonMobility.snapshot().view==='chase'")
    g=page.evaluate('TheDonMobility.graphics()');assert g['player']['visible'] and g['player']['level']==quality
    assert g['drawCalls']>0 and g['sceneTriangles']>0
    results[quality]={'model_triangles':g['player']['triangles'],'model_meshes':g['player']['meshes'],'scene_triangles':g['sceneTriangles'],'draws':g['drawCalls'],'pixel_ratio':g['pixelRatio']}
    page.locator('#aux').click();assert page.evaluate('TheDonMobility.snapshot().auxUses')==1
    page.locator('#reset').click();assert page.locator('#scene canvas').count()==0
   assert results['reduced']['model_triangles']<results['detailed']['model_triangles']*.30
   assert not errors,errors
   print(json.dumps({'viewport':label,'role':role,'id':id,'rendering':results,'errors':errors}),flush=True)
  ctx.close()
 browser.close()
