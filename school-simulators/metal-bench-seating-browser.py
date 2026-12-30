"""Exact local baseline/candidate comparison, no production traffic or release."""
import json, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path('metal-bench-seating-evidence');out.mkdir(exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
 def do_GET(self):
  self.path=self.path.replace('/simulation-lab/','/casino-floor/',1);super().do_GET()
 def log_message(self,*args):pass
def server(root):
 s=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=root));threading.Thread(target=s.serve_forever,daemon=True).start()
 return s,f'http://127.0.0.1:{s.server_port}'
# Attach a loopback-only inspection callback to the module served by the test,
# not to the application source. Select meshes by the original geometry itself.
inspection="""
globalThis.__contactBounds=()=>{
 scene.updateMatrixWorld(true);
 const bounds=o=>new THREE.Box3().setFromObject(o,true);
 const a=bounds(scene.getObjectByName('cold-source-body')),b=bounds(scene.getObjectByName('cold-receiver-body'));
 const r=bounds(scene.getObjectByName('moving-support'));
 const f=[bounds(scene.getObjectByName('fixed-lower-support')),bounds(scene.getObjectByName('fixed-upper-support'))];
 const bench=bounds(scene.children.find(o=>o.geometry?.parameters?.width===4.1));
 const guides=scene.children.filter(o=>o.geometry?.parameters?.width===3.75).map(bounds);
 const clearance=f.map(x=>r.min.x-x.max.x);
 const side=(q,g)=>g.min.z>0?g.min.z-q.max.z:q.min.z-g.max.z;
 return {gap:state.gap,transfer:state.transfer,tick:state.tick,faceGap:b.min.x-a.max.x,
  clearance,intersections:f.map(x=>x.intersectsBox(r)),fault:state.fault,complete:state.complete,
  movingLift:r.min.y-bench.max.y,movingTopGap:b.min.y-r.max.y,
  sourceLift:f[0].min.y-bench.max.y,sourceSeam:f[1].min.y-f[0].max.y,
  sourceTopGap:a.min.y-f[1].max.y,
  guideLift:guides.map(g=>g.min.y-bench.max.y),
  sourceSides:guides.map(g=>side(f[0],g)),receiverSides:guides.map(g=>side(r,g))};
};
"""
def instrument(route):
 res=route.fetch();route.fulfill(response=res,body=res.text()+"\n"+inspection)
def timing(p):
 return p.evaluate("""() => new Promise(resolve=>{let prev,skip=12;const a=[];function f(t){if(skip-->0){requestAnimationFrame(f);return}if(prev!==undefined)a.push(t-prev);prev=t;if(a.length<60)requestAnimationFrame(f);else{a.sort((x,y)=>x-y);resolve([.5,.95,.99].map(q=>+a[Math.ceil(q*a.length)-1].toFixed(1)))}}requestAnimationFrame(f)})""")
def shot(p,name):
 p.evaluate('scrollTo(0,0)');p.screenshot(path=out/(name+'.jpg'),quality=80,full_page=True)
def evidence(p):
 with p.expect_download() as d:p.locator('#export').click()
 return json.loads(Path(d.value.path()).read_text())
def near(x,y):assert abs(x-y)<1e-6,(x,y)
def seat(x,label):
 expected={'movingLift':.0375,'movingTopGap':-.0025,'sourceLift':.0425,'sourceSeam':-.0175,'sourceTopGap':-.02} if label=='parent' else dict.fromkeys(['movingLift','movingTopGap','sourceLift','sourceSeam','sourceTopGap'],0)
 for k,v in expected.items():near(x[k],v)
 for key,v in [('guideLift',.0075 if label=='parent' else 0),('sourceSides',-.01 if label=='parent' else .005),('receiverSides',.005)]:
  assert len(x[key])==2
  for a in x[key]:near(a,v)
bs,base=server('baseline-preview');cs,cand=server('dist-school-preview')
results=[]
with sync_playwright() as w:
 browser=w.chromium.launch(headless=True,executable_path=__import__('os').environ.get('SIMKIT_CHROMIUM') or None,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for mobile in (False,True):
  name='mobile-touch-reduced-motion' if mobile else 'desktop-keyboard'
  size={'width':390,'height':844} if mobile else {'width':1280,'height':800}
  for label,origin in [('parent',base),('candidate',cand)]:
   ctx=browser.new_context(viewport=size,device_scale_factor=1,has_touch=mobile,is_mobile=mobile,reduced_motion='reduce' if mobile else 'no-preference',accept_downloads=True)
   p=ctx.new_page();p.set_default_timeout(90000);errs=[];external=[]
   p.on('pageerror',lambda e:errs.append(str(e)))
   p.on('request',lambda r:external.append(r.url) if not r.url.startswith(origin+'/') and not r.url.startswith('blob:') else None)
   p.route('**/metal-room.js',instrument)
   p.goto(origin+'/simulation-lab/metal-room.html');p.bring_to_front()
   p.wait_for_function("document.querySelector('#graphics')?.textContent.includes('ready') && typeof window.__contactBounds==='function'")
   assert p.locator('input[type=radio],[data-answer]').count()==0
   def press(id):
    if mobile:p.locator('#'+id).tap()
    else:p.locator('#'+id).focus();p.keyboard.press('Space')
   shot(p,name+'-'+label+'-overview')
   press('detail')
   idle=timing(p)
   # Exact intermediate slider mark with keyboard. Touch profiles then use
   # actual tap controls for contact, retraction, completion and reset.
   p.locator('#gap').focus();p.keyboard.press('Home');p.keyboard.press('ArrowRight')
   p.wait_for_function("Math.abs(window.__contactBounds().gap-.05)<1e-12 && document.querySelector('#actual').textContent==='0.05'")
   separated=p.evaluate("window.__contactBounds()");near(separated['faceGap'],.05);near(separated['transfer'],0)
   expected=[.09,.09]
   for x,y in zip(separated['clearance'],expected):near(x,y)
   assert separated['intersections']==[False,False]
   seat(separated,label)
   shot(p,name+'-'+label+'-gap05')
   press('touch');p.wait_for_function("window.__contactBounds().gap===0 && document.querySelector('#contact').textContent==='Contact'")
   touching=p.evaluate("window.__contactBounds()");near(touching['faceGap'],0)
   expected=[.04,.04]
   for x,y in zip(touching['clearance'],expected):near(x,y)
   assert touching['intersections']==[False,False];seat(touching,label);shot(p,name+'-'+label+'-contact')
   active=timing(p)
   p.wait_for_function("window.__contactBounds().transfer>=2.5");assert p.locator('#record').is_disabled()
   press('separate');p.wait_for_function("!document.querySelector('#record').disabled");press('record')
   e=evidence(p);assert e['complete'] and e['gapM']==.8 and e['transferUnits']>=2.5 and abs(e['balanceResidual'])<1e-10
   press('reset');press('touch');p.wait_for_function("window.__contactBounds().gap===0");press('fault')
   p.wait_for_function("window.__contactBounds().gap===.8");seat(p.evaluate('window.__contactBounds()'),label);f=evidence(p)
   assert f['fault'] and not f['complete'] and p.locator('#record').is_disabled()
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
   gl=p.locator('#view').evaluate("c=>{const gl=c.getContext('webgl2');return {renderer:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),width:c.width,height:c.height}}")
   # Original context-loss contract: inhibit record/export and require reload.
   p.locator('#view').evaluate("c=>c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()")
   p.wait_for_function("document.querySelector('#graphics').textContent.includes('unavailable')")
   assert p.locator('#record').is_disabled() and p.locator('#export').is_disabled()
   p.reload();p.wait_for_function("document.querySelector('#graphics')?.textContent.includes('ready')");assert p.locator('#record').is_disabled()
   assert not errs and not external,(errs,external)
   result={'profile':name,'variant':label,'browser':browser.version,'viewport':size,'webgl':gl,'gap05':separated,'contact':touching,'normalExport':e,'faultExport':f,'contextLossReload':True,'idleRafMs':idle,'activeRafMs':active,'sampleCount':60,'percentiles':['p50','p95','p99'],'externalRequests':external,'pageErrors':errs}
   print(json.dumps(result),flush=True);results.append(result);ctx.close()
 # Supplemental route/unchanged second experiment verified without altering its source.
 ctx=browser.new_context(viewport={'width':390,'height':844},has_touch=True,reduced_motion='reduce')
 p=ctx.new_page();p.goto(cand+'/simulation-lab/metal-room.html');p.get_by_role('link',name='Next experiment: virtual plate equalization').tap()
 p.wait_for_function("document.querySelector('#feedback').textContent==='Bench ready.'")
 p.locator('#source').tap();p.wait_for_function("Number(document.querySelector('#zoneA').textContent)>.1");p.locator('#source').tap()
 assert p.locator('#source').get_attribute('aria-pressed')=='false';ctx.close()
 browser.close()
(out/'results.json').write_text(json.dumps(results,indent=2))
bs.shutdown();cs.shutdown()
