"""Actual paired local Chromium verification. Only disposable previews; never live."""
import json,os,threading
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path(os.getenv('ZOO_SEATING_EVIDENCE','zoo-fixture-seating-evidence'));out.mkdir(parents=True,exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
 def do_GET(self):
  self.path=self.path.replace('/simulation-lab/','/casino-floor/',1);super().do_GET()
 def log_message(self,*args):pass
def server(d):
 s=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=d));threading.Thread(target=s.serve_forever,daemon=True).start();return f'http://127.0.0.1:{s.server_port}'
probe="""
export function qaFixtureContact(){
 scene.updateMatrixWorld(true);
 const bound=o=>new THREE.Box3().setFromObject(o,true);
 const boxes=scene.children.filter(o=>o.isMesh&&o.geometry.type==='BoxGeometry');
 const pads=boxes.filter(o=>o.geometry.parameters.width===.79).sort((a,b)=>a.position.x-b.position.x);
 const aisle=boxes.find(o=>o.geometry.parameters.width===6.2),refuge=boxes.find(o=>o.geometry.parameters.width===1.95);
 const info=(o,support)=>{const b=bound(o);let meshes=0,triangles=0;o.traverse(n=>{if(n.isMesh){meshes++;triangles+=(n.geometry.index?.count||n.geometry.attributes.position.count)/3;}});return {gap:b.min.y-bound(support).max.y,lowest:b.min.y,horizontal:[b.min.x,b.max.x,b.min.z,b.max.z],meshes,triangles,visible:o.visible};};
 let meshes=0,triangles=0;scene.traverse(o=>{if(o.isMesh){meshes++;triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);}});
 return {props:[info(fixtureL,pads[0]),info(fixtureR,pads[1]),info(obstacle,refuge)],barrierAisleGap:bound(obstacle).min.y-bound(aisle).max.y,meshes,triangles,modelTime:s.t};
}
"""
# Instrumented preview copies only; neither repository source nor a deployment artifact is modified.
for loc in ('parent532/dist-school-preview','dist-school-preview'):
 p=Path(loc)/'casino-floor'/'zoo-room.js';p.write_text(p.read_text()+probe)
origins={'baseline':server('parent532/dist-school-preview'),'candidate':server('dist-school-preview')}
def timing(p):
 return p.evaluate("""() => new Promise(resolve=>{const a=[];let prev,skip=12;function f(t){if(skip-->0){requestAnimationFrame(f);return}if(prev!==undefined)a.push(t-prev);prev=t;if(a.length<60)requestAnimationFrame(f);else{a.sort((x,y)=>x-y);resolve([.5,.95,.99].map(q=>+a[Math.ceil(q*a.length)-1].toFixed(1)))}}requestAnimationFrame(f)})""")
def shot(p,n):p.evaluate('scrollTo(0,0)');p.screenshot(path=out/(n+'.jpg'),quality=76,full_page=True)
def contact(p):return p.evaluate("async()=>{const m=await import(new URL('zoo-room.js',location.href).href);return m.qaFixtureContact()}")
def ready(p,origin):
 if os.getenv('ZOO_DIRECT_PREVIEW')=='1':p.goto(origin+'/simulation-lab/zoo-room.html')
 else:
  p.goto(origin+'/simulation-lab/');p.get_by_text('Zoo and biosecurity',exact=True).click()
 p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace ready'")
def save(p):
 with p.expect_download() as d:p.locator('#export').click()
 return json.loads(Path(d.value.path()).read_text())
def gl(p):return p.locator('#view').evaluate("c=>{const gl=c.getContext('webgl2');return {name:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),width:c.width,height:c.height}}")
rows=[]
with sync_playwright() as w:
 browser=w.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE') or None,headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for mobile in (False,True):
  profile='mobile-reduced-motion' if mobile else 'desktop';size={'width':390,'height':844} if mobile else {'width':1280,'height':800};results={}
  for name,origin in origins.items():
   ctx=browser.new_context(viewport=size,device_scale_factor=1,has_touch=mobile,is_mobile=mobile,reduced_motion='reduce' if mobile else 'no-preference',accept_downloads=True)
   p=ctx.new_page();errors=[];remote=[];p.set_default_timeout(90000)
   p.on('pageerror',lambda e:errors.append(str(e)));p.on('request',lambda r:remote.append(r.url) if not r.url.startswith((origin,'blob:')) else None)
   def press(id):
    if mobile:p.locator('#'+id).tap()
    else:p.locator('#'+id).focus();p.keyboard.press('Space')
   ready(p,origin)
   assert p.locator('#start').is_disabled() and p.locator('#record').is_disabled()
   assert p.locator('input[type=radio],[data-answer]').count()==0
   press('left');assert p.locator('#start').is_disabled();press('right');assert p.locator('#start').is_enabled()
   press('obstacle');assert p.locator('#start').is_disabled();p.wait_for_function("document.querySelector('#obstacle').getAttribute('aria-pressed')==='true'")
   p.wait_for_timeout(160)
   geometry=contact(p);assert all(x['visible'] for x in geometry['props']),geometry
   if name=='baseline':assert all(abs(g['gap']-want)<1e-7 for g,want in zip(geometry['props'],(.0125,.03725,-.031))),geometry
   else:
    assert all(abs(g['gap'])<1e-7 for g in geometry['props']),geometry
    assert abs(geometry['barrierAisleGap']-.001)<1e-7
   shot(p,profile+'-'+name+'-obstructed');press('obstacle');assert p.locator('#start').is_enabled()
   renderer=gl(p);idle=timing(p)
   if mobile:press('profile-right')
   press('start');p.wait_for_function("Math.abs(Number(document.querySelector('#position').textContent))>.06")
   assert p.locator('#left').is_disabled() and p.locator('#record').is_disabled()
   press('detail');p.wait_for_function("Number(document.querySelector('#time').textContent)>=1.05")
   p.evaluate("dispatchEvent(new Event('blur'))");t=contact(p)['modelTime'];p.wait_for_timeout(300);assert contact(p)['modelTime']==t
   shot(p,profile+'-'+name+'-detail');p.evaluate("dispatchEvent(new Event('focus'))")
   active=timing(p);p.wait_for_function("document.querySelector('#phase').textContent==='review'");assert p.locator('#record').is_enabled()
   press('record');assert p.locator('#phase').inner_text()=='complete';record=save(p);assert record['trainingOnly'] and record['observed'] and record['positionM']==(2.3 if mobile else -2.3) and record['fault'] is None
   assert abs(record['minimumGeometricClearanceM']-.17)<1e-9
   press('reset');press('left');press('right');press('profile-rest');press('start');p.wait_for_function("document.querySelector('#phase').textContent==='review'")
   assert p.locator('#choice').inner_text()=='refuge';press('record');refuge=save(p)
   assert refuge['positionM']==0 and refuge['observed']
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
   p.locator('#view').evaluate("c=>c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()")
   p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace unavailable'");assert p.locator('#export').is_disabled() and p.locator('#start').is_disabled()
   assert not errors and not remote,(errors,remote)
   results[name]={'geometry':geometry,'renderer':renderer,'idleRafMs':idle,'activeRafMs':active,'record':record,'refugeRecord':refuge,'contextLossBlocked':True,'simulatedBlur':True,'errors':errors,'remote':remote}
   ctx.close()
  prev,next=results['baseline'],results['candidate']
  assert prev['record']==next['record'] and prev['refugeRecord']==next['refugeRecord']
  assert prev['geometry']['meshes']==next['geometry']['meshes'] and prev['geometry']['triangles']==next['geometry']['triangles']
  for a,b in zip(prev['geometry']['props'],next['geometry']['props']):
   assert a['horizontal']==b['horizontal'] and a['meshes']==b['meshes'] and a['triangles']==b['triangles']
  row={'profile':profile,'browser':browser.version,'viewport':size,'dpr':1,'samples':60,'percentiles':['p50','p95','p99'],'results':results}
  rows.append(row);(out/'browser-results.json').write_text(json.dumps(rows,indent=2)+'\n');print(json.dumps(row),flush=True)
 ctx=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,reduced_motion='reduce')
 p=ctx.new_page();p.add_init_script("const old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...args){return String(t).includes('webgl')?null:old.call(this,t,...args)}")
 p.goto(origins['candidate']+'/simulation-lab/zoo-room.html');p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace unavailable'")
 assert all(p.locator('#'+id).is_disabled() for id in ('left','right','start','record','export'));shot(p,'mobile-no-webgl');ctx.close();browser.close()
 (out/'browser-results.json').write_text(json.dumps({'profiles':rows,'noWebglBlocked':True},indent=2)+'\n')
