"""Exact-head, loopback-only paired Chromium evidence. Uses the title's original controls."""
import base64, hashlib, http.server, json, os, subprocess, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[2]
OUT=Path(os.environ.get('NS_EVIDENCE','night-shift-station-evidence')).resolve()
OUT.mkdir(parents=True,exist_ok=True)
EDITION='public/night-shift-on-the-river/edition.mjs'
PARENT='99c7c2ab761716e2eb500532ba01c4ca1746db77'
PARENT_BLOB='c51d037825080f471240cf00a037971672e0c575'
parent=subprocess.check_output(['git','show',PARENT+':'+EDITION],cwd=ROOT)
candidate=(ROOT/EDITION).read_bytes()
def blob(b):return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
assert blob(parent)==PARENT_BLOB
# Read-only test instrumentation appended equally to both exact source variants.
# Never moves actors/camera, changes controls, or modifies persisted source.
audit=b"""
Object.defineProperty(window,'__NS_STATION_VIEW__',{value:()=>{
 stage.updateMatrixWorld(true);
 const torso=new T.Vector3(state.player.x,state.player.y+1.25,state.player.z),v=torso.clone().sub(camera.position);
 const ray=new T.Raycaster(camera.position,v.clone().normalize(),0,v.length()-.1);
 const hit=ray.intersectObjects(stage.children,true)[0];
 return {camera:camera.position.toArray(),quaternion:camera.quaternion.toArray(),
 rows:stage.children.filter(o=>o.geometry===unit&&o.scale.x===20&&o.scale.y===.6&&o.scale.z===.45).length,
 occlusion:hit?{distance:hit.distance,position:hit.object.position.toArray()}:null};
}});
Object.defineProperty(window,'__NS_STATION_FIXED_IMAGE__',{value:()=>{
 // Diagnostic render only: do not mutate the player's camera or world state.
 const probe=new T.PerspectiveCamera(58,camera.aspect,.1,150);
 probe.position.set(0,3.1,-10.45);probe.lookAt(0,1.25,-4);
 renderer.render(scene,probe);
 const png=renderer.domElement.toDataURL('image/png');
 renderer.render(scene,camera);
 return {camera:probe.position.toArray(),quaternion:probe.quaternion.toArray(),png};
}});
"""
CSP="default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; frame-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
class Handler(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*args,**kwargs):super().__init__(*args,directory=str(ROOT/'public'),**kwargs)
 def end_headers(self):
  self.send_header('Content-Security-Policy',CSP);super().end_headers()
 def log_message(self,*args):pass

def snapshot(page):return page.evaluate('() => window.__NIGHT_SHIFT_AUDIT__?.() || null')
def until(page,predicate,timeout=60):
 end=time.monotonic()+timeout
 while time.monotonic()<end:
  value=snapshot(page)
  if value and predicate(value):return value
  time.sleep(.10)
 raise AssertionError(f'Timed out: {snapshot(page)} / {page.locator("#title").inner_text()}')

def run_case(browser,origin,label,source,touch):
 result={'variant':label,'touch':touch,'sourceBlob':blob(source),'passed':False,'errors':[],'external':[],'badHttp':[]}
 ctx=browser.new_context(viewport={'width':844 if touch else 1100,'height':390 if touch else 620},is_mobile=touch,has_touch=touch,device_scale_factor=1,reduced_motion='reduce')
 page=ctx.new_page()
 def route(r):
  if not r.request.url.startswith(origin+'/'):
   result['external'].append(r.request.url);r.abort()
  elif r.request.url.split('?')[0]==origin+'/night-shift-on-the-river/edition.mjs':
   r.fulfill(status=200,content_type='application/javascript',body=source+audit)
  else:r.continue_()
 page.route('**/*',route)
 page.add_init_script("""if(location.pathname==='/night-shift-on-the-river/index.html'&&!localStorage.getItem('blueback.night-shift.cinematic.v1'))localStorage.setItem('blueback.night-shift.cinematic.v1',JSON.stringify({v:1,chapter:7}));""")
 page.on('pageerror',lambda e:result['errors'].append(str(e)))
 page.on('console',lambda e:result['errors'].append(e.text) if e.type=='error' else None)
 page.on('requestfailed',lambda req:result['errors'].append(req.url+': '+str(req.failure)) if req.failure!='net::ERR_ABORTED' else None)
 page.on('response',lambda resp:result['badHttp'].append(f'{resp.status} {resp.url}') if resp.status>=400 else None)
 u=origin+'/night-shift-on-the-river/index.html?audit=1'
 press=lambda locator:locator.tap() if touch else locator.click()
 try:
  page.goto(u,wait_until='domcontentloaded')
  s=until(page,lambda s:s['chapter']==7 and s['render']['calls']>0)
  assert s['assets']=={'roads':1057,'footprints':600,'rigs':6},s
  assert page.locator('#enter').inner_text()=='Resume chapter 8'
  press(page.locator('#enter'))
  assert page.locator('#title').inner_text()=='Union Station Hall'
  press(page.locator('#enter'))
  s=until(page,lambda s:s['status']=='playing')
  assert s['progress']=='0/1'
  page.wait_for_timeout(500)
  result['initial']=snapshot(page)
  result['view']=page.evaluate('window.__NS_STATION_VIEW__()')
  assert result['view']['rows']==(4 if label=='parent' else 5),result
  # The original ray is obstructed by the solid rear wall, even while render counters are green.
  if label=='parent':
   assert abs(result['view']['camera'][2]+11.7)<1e-6 and result['view']['occlusion'] is not None,result
   assert abs(result['view']['occlusion']['position'][2]+11)<1e-6,result
  else:
   assert abs(result['view']['camera'][2]+10.45)<1e-6 and result['view']['occlusion'] is None,result
  assert result['initial']['player']['z']==-6
  suffix=f'{label}-{"touch" if touch else "desktop"}'
  page.screenshot(path=str(OUT/f'{suffix}.png'))
  fixed=page.evaluate('window.__NS_STATION_FIXED_IMAGE__()')
  png=fixed.pop('png')
  (OUT/f'{suffix}-same-camera.png').write_bytes(base64.b64decode(png.split(',',1)[1]))
  result['fixedView']=fixed
  z=snapshot(page)['player']['z']
  if touch:
   assert page.locator('#touch').is_visible()
   cdp=ctx.new_cdp_session(page)
   r=page.locator('[data-hold=forward]').bounding_box()
   cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':r['x']+r['width']/2,'y':r['y']+r['height']/2}]})
   try:until(page,lambda s:s['player']['z']>z+.7,35)
   finally:cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
   press(page.locator('[data-act=jump]'))
  else:
   page.keyboard.down('w')
   try:until(page,lambda s:s['player']['z']>z+.7,35)
   finally:page.keyboard.up('w')
   page.keyboard.press('Space')
  result['moved']=snapshot(page)['player']['z']-z
  until(page,lambda s:s['player']['y']>0,25)
  press(page.locator('#pause'))
  until(page,lambda s:s['paused'])
  press(page.locator('#enter'))
  until(page,lambda s:not s['paused'])
  press(page.locator('#audio'))
  assert page.locator('#audio').get_attribute('aria-pressed')=='false'
  assert page.evaluate("JSON.parse(localStorage.getItem('blueback.night-shift.cinematic.v1')).chapter")==7
  page.reload(wait_until='domcontentloaded')
  until(page,lambda s:s['chapter']==7 and s['render']['calls']>0)
  assert page.locator('#enter').inner_text()=='Resume chapter 8'
  result['checkpointRestored']=True
  page.goto(origin+'/night-shift-on-the-river/classic.html')
  assert page.locator('#c').is_visible()
  result['classic']=True
  assert not result['errors'] and not result['external'] and not result['badHttp'],result
  result['passed']=True
 except Exception as e:
  result['failure']=str(e)
  try:page.screenshot(path=str(OUT/f'{label}-{"touch" if touch else "desktop"}-failure.png'))
  except Exception:pass
 finally:ctx.close()
 return result

with http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler) as server:
 threading.Thread(target=server.serve_forever,daemon=True).start()
 origin=f'http://127.0.0.1:{server.server_port}'
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None,headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  results=[run_case(browser,origin,label,source,touch) for label,source in [('parent',parent),('candidate',candidate)] for touch in [False,True]]
  browser.close()
 server.shutdown()
 print(json.dumps(results,indent=2),flush=True)
 (OUT/'results.json').write_text(json.dumps(results,indent=2))
 assert all(r['passed'] for r in results),results
 for touch in [False,True]:
  first,second=[r for r in results if r['touch']==touch]
  for key in ['camera','quaternion']:
   assert all(abs(a-b)<1e-6 for a,b in zip(first['fixedView'][key],second['fixedView'][key])),(first['fixedView'],second['fixedView'])
