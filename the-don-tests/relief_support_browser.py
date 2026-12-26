"""Support checkpoint interaction in actual isolated Chromium, including keyboard, touch and virtual pad."""
import json,os
from pathlib import Path
from playwright.sync_api import sync_playwright
URL=os.getenv('THE_DON_BASE_URL','http://127.0.0.1:8793/the-don/index.html').rsplit('/',1)[0]+'/mobility.html'
PAD="""window.virtualPad={buttons:[]};Object.defineProperty(navigator,'getGamepads',{value:()=>[{index:0,id:'Virtual standard pad',connected:true,mapping:'standard',axes:[0,0],buttons:Array.from({length:16},(_,i)=>({pressed:virtualPad.buttons.includes(i),value:virtualPad.buttons.includes(i)?1:0}))}]});"""
with sync_playwright() as p:
 browser=p.chromium.launch(**({'executable_path':os.environ['CHROMIUM_EXECUTABLE']} if 'CHROMIUM_EXECUTABLE' in os.environ else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for mode,role,id,opts in [
   ('keyboard','don','cairn',dict(viewport={'width':1100,'height':730})),
   ('touch','ally','silt',dict(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=2)),
   ('controller','don','mosaic',dict(viewport={'width':1000,'height':650})),
   ('touch','ally','bluehaven',dict(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=2)),
   ('controller','don','bluehaven',dict(viewport={'width':1000,'height':650})),
   ('touch','ally','breakwater',dict(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=2)),
   ('controller','don','breakwater',dict(viewport={'width':1000,'height':650})),
   ('touch','ally','tideway',dict(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=2)),
   ('controller','don','tideway',dict(viewport={'width':1000,'height':650}))]:
  ctx=browser.new_context(**opts);page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  if mode=='controller':page.add_init_script(PAD)
  page.goto(URL+'?vehicle='+id+'&role='+role+'&episode=9')
  page.wait_for_function("document.body.dataset.ready==='true'")
  page.locator('#quality').select_option('reduced');page.locator('#start').click()
  page.wait_for_function("TheDonMobility.snapshot()?.status==='playing'")
  assert page.evaluate('TheDonMobility.snapshot().role')==role
  page.locator('#camera').click()
  if mode=='keyboard':
   # A focused control keeps native keyboard activation instead of spending auxiliary reserve.
   page.locator('#camera').focus();page.keyboard.press('Space')
   assert page.evaluate("TheDonMobility.snapshot().view")=='station'
   assert page.evaluate("TheDonMobility.snapshot().auxUses")==0
   page.keyboard.press('Space')
   assert page.evaluate("TheDonMobility.snapshot().view")=='chase'
   page.locator('#camera').evaluate('(button)=>button.blur()')
  page.wait_for_function("TheDonMobility.snapshot().support.phase==='ready'",timeout=45000)
  assert page.locator('#support-guide').get_attribute('data-phase')=='ready'
  if mode=='keyboard':
   page.keyboard.down('Space');page.wait_for_function("TheDonMobility.snapshot().support.phase==='marked'")
   page.keyboard.press('Escape')
   assert page.evaluate("TheDonMobility.snapshot().support.phase")=='paused'
   assert page.locator('#aux').is_disabled()
   page.keyboard.press('Escape')
   # A key-repeat from the original held Space after resuming must remain inert.
   page.keyboard.down('Space')
   page.wait_for_function("!document.getElementById('aux').disabled")
   page.wait_for_timeout(200)
   assert page.evaluate("TheDonMobility.snapshot().auxUses")==1
   page.keyboard.up('Space')
  elif mode=='touch':page.locator('#aux').tap()
  else:page.evaluate("virtualPad.buttons=[0]");page.wait_for_function("TheDonMobility.snapshot().support.phase==='marked'");page.evaluate("virtualPad.buttons=[]")
  assert page.evaluate("TheDonMobility.snapshot().support.phase==='marked' || TheDonMobility.snapshot().support.completed===1")
  shots=os.getenv('THE_DON_SCREENSHOT_DIR')
  if shots:
   Path(shots).mkdir(parents=True,exist_ok=True)
   page.screenshot(path=str(Path(shots)/f'{mode}-{id}-support.png'))
  page.wait_for_function("TheDonMobility.snapshot().support.completed===1",timeout=45000)
  assert page.evaluate("TheDonMobility.snapshot().auxUses") == 1
  page.locator('#pause').click();frozen=page.evaluate("TheDonMobility.snapshot()");page.wait_for_timeout(200)
  assert page.evaluate("TheDonMobility.snapshot()")==frozen
  page.locator('#pause').click()
  verified_record=False
  if mode=='keyboard':
   page.keyboard.down('Equal')
   page.wait_for_function("TheDonMobility.snapshot().throttle===1")
   page.keyboard.up('Equal')
   page.wait_for_function("TheDonMobility.snapshot().status==='complete'",timeout=120000)
   assert 'Local best 1/5' in page.locator('#result-score').inner_text()
   assert page.evaluate("JSON.parse(localStorage.getItem('bb-the-don-living-garden-v1')).support.cairn")==1
   page.locator('#again').click();verified_record=True
  else:page.locator('#reset').click()
  assert page.locator('#scene canvas').count()==0 and not errors,errors
  print(json.dumps({'mode':mode,'role':role,'craft':id,'support':1,'paused':True,'result_and_storage':verified_record,'errors':errors}),flush=True)
  ctx.close()
 browser.close()
