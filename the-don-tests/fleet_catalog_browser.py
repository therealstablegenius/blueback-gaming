"""Actual catalog filtering, all role/chapter URLs and representative vehicle handoffs."""
import json, os
from pathlib import Path
from playwright.sync_api import sync_playwright
URL=os.getenv('THE_DON_BASE_URL','http://127.0.0.1:8784/the-don/index.html')+'?quality=low'
FLEET=set('zephyr aster solstice wren orchid cloudline kite petal spark veil humming arc mistral lark comet lumen drift tideglide dustkart shieldkart deepwatch cairn bastion apricot stoneback mosaic silt puffer albatross bluehaven roadrunner breakwater tideway'.split())
CASES=[
 ('desktop','don',9,'shieldkart'),('mobile','ally',7,'deepwatch'),
 ('desktop','don',5,'aster'),('mobile','ally',4,'spark'),
 ('desktop','ally',3,'cairn'),('mobile','don',2,'tideglide'),
 ('desktop','don',1,'bluehaven'),('mobile','ally',9,'bluehaven'),
 ('desktop','don',1,'roadrunner'),('mobile','ally',9,'roadrunner'),
 ('desktop','don',1,'breakwater'),('mobile','ally',9,'breakwater'),
 ('desktop','don',1,'tideway'),('mobile','ally',9,'tideway')
]
def open_browser(p):
 return p.chromium.launch(**({'executable_path':os.environ['CHROMIUM_EXECUTABLE']} if 'CHROMIUM_EXECUTABLE' in os.environ else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
def choose(page,role,episode):
 page.locator('#play-'+role).click()
 page.locator('#choose').click()
 assert page.locator('#episode-grid button').count()==9
 page.locator('#episode-grid button').nth(episode-1).click()
 page.locator('#equipment-toggle').click()
 page.locator('#equipment-filter').select_option('vehicle')
 assert page.locator('#equipment-catalog [data-asset-id]:visible').count()==33
with sync_playwright() as p:
 for label,role in [('desktop','don'),('mobile','ally')]:
  if os.getenv('THE_DON_CATALOG_CASE') not in (None,label):continue
  browser=open_browser(p);page=browser.new_page(**(dict(viewport={'width':1100,'height':730}) if label=='desktop' else dict(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=2)))
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(URL);page.wait_for_function("document.body.dataset.ready==='true'")
  for ep in range(1,10):
   choose(page,role,ep)
   links=page.locator('#equipment-catalog [data-vehicle]').evaluate_all("(nodes)=>nodes.map(n=>({id:n.dataset.vehicle,url:n.getAttribute('href')}))")
   assert {l['id'] for l in links}==FLEET and len(links)==33
   assert all(l['url']==f"./mobility.html?vehicle={l['id']}&role={role}&episode={ep}" for l in links)
   for value,count in [('utility',20),('baseline',2),('concept',3),('all',58)]:
    page.locator('#equipment-filter').select_option(value)
    assert page.locator('#equipment-catalog [data-asset-id]:visible').count()==count
   assert page.locator('#equipment-catalog [data-preview]').count()==58
   for concept in ['lightbridge','veil-vest','dune-mask']:
    row=page.locator('#equipment-catalog [data-asset-id='+concept+']')
    assert row.get_attribute('data-readiness')=='concept'
    assert '3D prototype · inspection only' in row.inner_text()
    assert row.locator('[data-preview]').count()==1
    assert row.locator('[data-equip], [data-vehicle]').count()==0
   sling=page.locator('#equipment-catalog [data-asset-id=medsling]')
   assert sling.get_attribute('data-readiness')=='utility' and sling.locator('[data-equip], [data-preview]').count()==2
   shelter=page.locator('#equipment-catalog [data-asset-id=shelter]')
   assert shelter.get_attribute('data-readiness')=='utility'
   assert shelter.locator('[data-preview], [data-equip]').count()==2
   assert shelter.locator('[data-vehicle]').count()==0
   page.locator('#brief-back').click()
   print(f'{label} chapter {ep}: links and filters verified',flush=True)
  assert not errors,errors
  print(json.dumps({'viewport':label,'role':role,'chapters':9,'links':297,'filters':True,'errors':errors}),flush=True)
  browser.close()
 for label,role,ep,craft in CASES:
  if os.getenv('THE_DON_CATALOG_CASE') not in (None,craft):continue
  browser=open_browser(p);page=browser.new_page(**(dict(viewport={'width':1100,'height':730}) if label=='desktop' else dict(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=2)))
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(URL);page.wait_for_function("document.body.dataset.ready==='true'")
  choose(page,role,ep)
  page.locator('[data-preview='+craft+']').click()
  preview=page.locator('#asset-preview')
  page.wait_for_function("id=>document.getElementById('asset-preview').dataset.modelId===id",arg=craft)
  high=int(preview.get_attribute('data-triangles'));high_draws=int(preview.get_attribute('data-draws'))
  page.locator('#preview-turn').click();page.locator('#preview-quality').click()
  low=int(preview.get_attribute('data-triangles'));low_draws=int(preview.get_attribute('data-draws'))
  assert 0<low<high and 0<low_draws<high_draws,(high,low)
  if os.getenv('THE_DON_SCREENSHOT_DIR'):
   out=Path(os.environ['THE_DON_SCREENSHOT_DIR']);out.mkdir(parents=True,exist_ok=True)
   preview.screenshot(path=str(out/f'{label}-{craft}-preview.png'))
  page.locator('#preview-close').click()
  assert page.locator('#preview-canvas canvas').count()==0
  assert preview.get_attribute('data-model-id') is None
  page.locator('[data-vehicle='+craft+']').click()
  page.wait_for_function("document.body.dataset.ready==='true' && !!window.TheDonMobility")
  assert page.locator('#role').input_value()==role
  assert page.locator('#episode').input_value()==str(ep)
  assert page.locator('[data-craft='+craft+']').get_attribute('aria-pressed')=='true'
  page.locator('#quality').select_option('reduced');page.locator('#start').click()
  page.wait_for_function("TheDonMobility.snapshot()?.status==='playing'")
  page.locator('#camera').click()
  page.wait_for_function("TheDonMobility.snapshot()?.view==='chase'")
  g=page.evaluate('TheDonMobility.graphics()')
  snap=page.evaluate('TheDonMobility.snapshot()')
  assert snap['role']==role and snap['episode']==ep and g['player']['visible'],snap
  assert g['player']['triangles']==low,(low,g)
  assert g['player']['meshes']==low_draws,(low_draws,g)
  page.locator('#reset').click()
  assert page.locator('#scene canvas').count()==0 and not errors,errors
  print(json.dumps({'viewport':label,'role':role,'episode':ep,'craft':craft,'high':[high,high_draws],'low':[low,low_draws],'operation_model':g['player'],'errors':errors}),flush=True)
  browser.close()

