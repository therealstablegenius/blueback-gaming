"""Loopback-only actual input/locker regression. No fixture hooks are shipped."""
import json
import os
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

URL=os.getenv('THE_DON_BASE_URL','http://127.0.0.1:8789/the-don/index.html')
assert urlparse(URL).hostname in ('localhost','127.0.0.1','::1')
CASES=(
 ('keyboard','don',1,{'viewport':{'width':1366,'height':768}}),
 ('touch','ally',4,{'viewport':{'width':390,'height':844},'is_mobile':True,'has_touch':True,'device_scale_factor':2}),
 ('gamepad','ally',9,{'viewport':{'width':1366,'height':768}}),
)
FIXTURE="""
window.guardFixture=(offset)=>{
 if(screen!=='playing'||!state)throw Error('Expected local mission');
 state.drones=[];state.shots=[];state.enemyShots=[];state.spawnCd=999;
 if(state.boss)state.boss.cool=999;
 Object.assign(state.ally,{x:state.player.x+offset,z:state.player.z,hp:100});
};
window.guardPulse=()=>{
 const a=state.ally;
 state.enemyShots.push({x:a.x,z:a.z,vx:0,vz:0,life:1,damage:20,target:'ally'});
};
window.guardExpire=()=>{state.time=state.inventory.effect.until;};
"""
with sync_playwright() as p:
 for control,role,episode,options in CASES:
  if os.getenv('THE_DON_GUARD_CASE') not in (None,control):continue
  browser=p.chromium.launch(**({'executable_path':os.environ['CHROMIUM_EXECUTABLE']} if 'CHROMIUM_EXECUTABLE' in os.environ else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  context=browser.new_context(**options)
  if control=='gamepad':
   context.add_init_script("""window.testPad={connected:true,index:0,id:'Test standard pad',mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:16},()=>({pressed:false,value:0}))};Object.defineProperty(navigator,'getGamepads',{value:()=>[window.testPad]});""")
  page=context.new_page();errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  def route_game(route):
   response=route.fetch();assert response.ok
   route.fulfill(response=response,body=response.text()+FIXTURE)
  page.route('**/the-don/game.js*',route_game)
  page.goto(URL,wait_until='domcontentloaded');page.wait_for_function("document.body.dataset.ready==='true'",timeout=45000)
  def press(selector):
   loc=page.locator(selector)
   loc.tap() if control=='touch' else loc.click()
  press('#play-'+role);press('#choose');assert page.locator('#episode-grid button').count()==9
  press(f'#episode-grid button:nth-child({episode})');press('#equipment-toggle')
  page.locator('#equipment-filter').select_option('utility')
  page.locator('#equipment-domain').select_option('Infantry')
  page.locator('#equipment-search').fill('bridge guard')
  assert page.locator('#equipment-results').inner_text()=='1 of 58 equipment entries'
  press('[data-equip=bridge-guard]');assert page.locator('#utility-select').input_value()=='bridge-guard'
  press('[data-preview=bridge-guard]')
  preview=page.locator('#asset-preview');page.wait_for_function("document.querySelector('#asset-preview').dataset.previewState==='ready'")
  high=(int(preview.get_attribute('data-triangles')),int(preview.get_attribute('data-draws')))
  out=os.getenv('THE_DON_SCREENSHOT_DIR')
  if out:
   Path(out).mkdir(parents=True,exist_ok=True);page.screenshot(path=str(Path(out)/f'guard-preview-{control}.png'))
  press('#preview-quality')
  low=(int(preview.get_attribute('data-triangles')),int(preview.get_attribute('data-draws')))
  assert (high,low)==((176,11),(116,6)),(high,low)
  press('#preview-close');assert page.locator('#preview-canvas canvas').count()==0
  press('#equipment-toggle');press('#launch')
  page.wait_for_function("TheDon.snapshot().screen==='playing'")
  page.evaluate('guardFixture(25)')
  page.wait_for_function("document.querySelector('#utility-action').getAttribute('aria-disabled')==='true'")
  assert 'Companion' in page.locator('#utility-guide').inner_text()
  page.keyboard.press('v');assert page.evaluate('TheDon.snapshot().utility.charges')==2
  page.evaluate('guardFixture(2)')
  page.wait_for_function("document.querySelector('#utility-action').getAttribute('aria-disabled')==='false'")
  initial=page.evaluate('TheDon.snapshot()')
  if control=='gamepad':page.evaluate("testPad.buttons[2]={pressed:true,value:1}")
  elif control=='touch':press('#utility-action')
  else:page.keyboard.press('v')
  page.wait_for_function("TheDon.snapshot().utility.charges===1")
  if control=='gamepad':page.evaluate("testPad.buttons[2]={pressed:false,value:0}")
  assert page.evaluate("TheDon.snapshot().utility.effect")=='companion-guard'
  assert 'Guard companion' in page.locator('#utility-action').inner_text()
  assert 'Half pulse damage' in page.locator('#utility-guide').inner_text()
  page.evaluate('guardPulse()');page.wait_for_function('TheDon.snapshot().ally.hp===93')
  after=page.evaluate('TheDon.snapshot()')
  assert (after['player']['hp'],after['score'],after['progress'])==(initial['player']['hp'],initial['score'],initial['progress'])
  if out:page.screenshot(path=str(Path(out)/f'guard-active-{control}.png'))
  press('#pause');frozen=page.evaluate('TheDon.snapshot().utility.effectRemaining');assert frozen>0
  page.wait_for_timeout(400);assert page.evaluate('TheDon.snapshot().utility.effectRemaining')==frozen
  press('#pause');page.evaluate('guardExpire()')
  page.wait_for_function("TheDon.snapshot().utility.effect===null")
  page.evaluate('guardPulse()');page.wait_for_function('TheDon.snapshot().ally.hp===79')
  assert page.evaluate('TheDon.snapshot().utility.charges')==1
  assert not errors,errors
  page.reload(wait_until='domcontentloaded');page.wait_for_function("document.body.dataset.ready==='true'")
  press('#continue');assert page.locator('#utility-select').input_value()=='bridge-guard'
  print(json.dumps({'control':control,'role':role,'episode':episode,'near':high,'reduced':low,'blocked_range':True,'guarded_hp':93,'expired_hp':79,'pause_froze':True,'persisted':True,'errors':errors}),flush=True)
  browser.close()
