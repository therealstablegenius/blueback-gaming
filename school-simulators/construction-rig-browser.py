"""Exercise exact #382 parent and corrected solid trolley in loopback previews only."""
import json, os, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path(os.getenv('CONSTRUCTION_EVIDENCE','construction-rig-evidence'));out.mkdir(parents=True,exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
 def do_GET(self):
  self.path=self.path.replace('/simulation-lab/','/casino-floor/',1);super().do_GET()
 def log_message(self,*args):pass
def server(d):
 s=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=d));threading.Thread(target=s.serve_forever,daemon=True).start();return f'http://127.0.0.1:{s.server_port}'
# Instrument only the two disposable local preview modules; no public or committed debug hooks.
probe = """
export function qaSolidBounds(){
 cart.updateWorldMatrix(true,true);barrier.updateWorldMatrix(true,true);
 const b=new THREE.Box3();
 cart.traverse(o=>{if(o.isMesh&&o!==sensorBeam)b.union(new THREE.Box3().setFromObject(o,true));});
 const obstacle=new THREE.Box3().setFromObject(barrier,true);
 return {cartMinX:b.min.x,cartMaxX:b.max.x,barrierMinX:obstacle.min.x,barrierMaxX:obstacle.max.x,solidClearanceM:obstacle.min.x-b.max.x,modelGapM:gap(s),positionM:s.x,guardContact:s.contact};
}
"""
for root in ('parent382/dist-school-preview','dist-school-preview'):
 f=Path(root)/'casino-floor'/'construction-room.js'
 f.write_text(f.read_text()+probe)
base=server('parent382/dist-school-preview');cand=server('dist-school-preview')
def solid(p):
 return p.evaluate("async()=>{const m=await import(new URL('construction-room.js',location.href).href);return m.qaSolidBounds()}")
def timing(p):
 return p.evaluate("""() => new Promise(resolve=>{const a=[];let prev,skip=12;function f(t){if(skip-->0){requestAnimationFrame(f);return}if(prev!==undefined)a.push(t-prev);prev=t;if(a.length<60)requestAnimationFrame(f);else{a.sort((x,y)=>x-y);resolve([.5,.95,.99].map(q=>+a[Math.ceil(q*a.length)-1].toFixed(1)))}}requestAnimationFrame(f)})""")
def shot(p,n):p.evaluate('scrollTo(0,0)');p.screenshot(path=out/(n+'.jpg'),quality=76,full_page=True)
def save(p):
 with p.expect_download() as d:p.locator('#export').click()
 return json.loads(Path(d.value.path()).read_text())
def ready(p,origin):
 p.goto(origin+'/simulation-lab/');p.get_by_text('Construction safety',exact=True).click()
 p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace ready'")
 assert 'construction-room.html' in p.url
def stopped(p):p.wait_for_function("Number(document.querySelector('#velocity').textContent)===0")
def gl(p):return p.locator('#view').evaluate("c=>{const gl=c.getContext('webgl2');return {name:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),width:c.width,height:c.height}}")
with sync_playwright() as w:
 browser=w.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE') or None,headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for mobile in (False,True):
  name='mobile-reduced-motion' if mobile else 'desktop';size={'width':390,'height':844} if mobile else {'width':1280,'height':800}
  ctx=browser.new_context(viewport=size,device_scale_factor=1,has_touch=mobile,is_mobile=mobile,reduced_motion='reduce' if mobile else 'no-preference',accept_downloads=True)
  p=ctx.new_page();p.set_default_timeout(90000);errs=[];ext=[]
  p.on('pageerror',lambda e:errs.append(str(e)));p.on('request',lambda r:ext.append(r.url) if not r.url.startswith((base,cand,'blob:')) else None)
  def press(id):
   if mobile:p.locator('#'+id).tap()
   else:p.locator('#'+id).focus();p.keyboard.press('Space')
  ready(p,base);assert p.locator('#dropSignal').count()==1
  baseline=timing(p);parentgl=gl(p);shot(p,name+'-baseline')
  press('advance');p.wait_for_function("Number(document.querySelector('#velocity').textContent)>.2");baseline_active=timing(p)
  press('brake');stopped(p)
  press('reset');press('fault');press('advance')
  p.wait_for_function("document.querySelector('#barrierState').textContent==='Latched stop' && Number(document.querySelector('#velocity').textContent)===0")
  press('detail');p.wait_for_timeout(250)
  baselineSolid=solid(p);shot(p,name+'-baseline-barrier')
  assert abs(baselineSolid['modelGapM']-baselineSolid['solidClearanceM']-.076)<2e-6 and baselineSolid['solidClearanceM']<.2,baselineSolid
  ready(p,cand);assert p.locator('#record').is_disabled() and p.locator('input[type=radio],[data-answer]').count()==0
  idle=timing(p);press('advance');p.wait_for_function("Number(document.querySelector('#velocity').textContent)>.2")
  active=timing(p);press('brake');stopped(p);press('reset')
  # Resting dropout must expire, never needs a movement command.
  press('dropSignal');p.wait_for_function("document.querySelector('#sensorState').textContent==='SYNTHETIC STALE'")
  assert p.locator('#advance').is_disabled() and p.locator('#record').is_disabled()
  assert float(p.locator('#position').inner_text())==-3
  rest=save(p);assert rest['sensor']['sequence']==0 and abs(rest['sensor']['latchTimeS']-.25)<1e-10
  press('reset');press('advance');p.wait_for_function("Number(document.querySelector('#velocity').textContent)>=.999")
  press('dropSignal');p.wait_for_function("document.querySelector('#sensorState').textContent==='SYNTHETIC STALE' && Number(document.querySelector('#velocity').textContent)===0")
  assert p.locator('#advance').is_disabled() and p.locator('#reverse').is_disabled() and p.locator('#record').is_disabled()
  fault=save(p);s=fault['sensor'];assert fault['faultReason']=='sensor-stale' and not fault['guardContact'] and not fault['complete']
  assert abs(s['latchTimeS']-s['dropTimeS']-.25)<1e-10 and s['measurementTimeS']==s['dropTimeS']==s['deliveryTimeS']
  assert abs(fault['positionM']-s['latchPositionM']-1/2.8)<1e-9
  shot(p,name+'-candidate-stale')
  press('reset');press('fault');press('advance')
  p.wait_for_function("document.querySelector('#barrierState').textContent==='Latched stop' && Number(document.querySelector('#velocity').textContent)===0")
  assert float(p.locator('#gap').inner_text())>=.2 and p.locator('#record').is_disabled()
  press('detail');p.wait_for_timeout(250)
  candidateSolid=solid(p);shot(p,name+'-candidate-barrier')
  assert abs(candidateSolid['modelGapM']-candidateSolid['solidClearanceM'])<2e-6 and candidateSolid['solidClearanceM']>=.2,candidateSolid
  assert abs(candidateSolid['cartMaxX']-candidateSolid['positionM']-.45)<2e-6
  assert abs(candidateSolid['cartMinX']-candidateSolid['positionM']+.45)<2e-6
  for b in (baselineSolid,candidateSolid):assert abs(b['barrierMinX']-.66)<2e-6 and abs(b['barrierMaxX']-1.14)<2e-6 and not b['guardContact'],b
  press('reset');press('advance');p.wait_for_function("Number(document.querySelector('#velocity').textContent)>.2")
  # Deterministic DOM blur event exercise; actual native focus loss is not claimed.
  p.evaluate("dispatchEvent(new Event('blur'))")
  p.wait_for_function("document.querySelector('#command').textContent==='Brake'");x=p.locator('#position').inner_text();p.wait_for_timeout(400);assert p.locator('#position').inner_text()==x
  p.evaluate("dispatchEvent(new Event('focus'))");stopped(p);assert p.locator('#command').inner_text()=='Brake'
  press('reset');press('advance');p.wait_for_function("Number(document.querySelector('#position').textContent)>=1.52");press('brake');stopped(p)
  assert p.locator('#record').is_enabled(),p.locator('#position').inner_text()
  press('detail');shot(p,name+'-candidate-clean');press('record');nominal=save(p);assert nominal['complete'] and nominal['sensor']['status']=='SYNTHETIC FRESH'
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1');renderer=gl(p)
  p.locator('#view').evaluate("c=>c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()")
  p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace unavailable'")
  assert all(p.locator('#'+id).is_disabled() for id in ('advance','record','export','dropSignal'))
  assert not errs and not ext,(errs,ext)
  print(json.dumps({'profile':name,'browser':browser.version,'viewport':size,'baselineRenderer':parentgl,'baselineSolid':baselineSolid,'candidateSolid':candidateSolid,'renderer':renderer,'baselineIdleRafMs':baseline,'baselineActiveRafMs':baseline_active,'candidateIdleRafMs':idle,'candidateActiveRafMs':active,'sampleCount':60,'percentiles':['p50','p95','p99'],'restDropout':rest,'movingDropout':fault,'nominal':nominal,'contextLossBlocked':True,'simulatedBlur':True,'errors':errs,'external':ext}),flush=True)
  ctx.close()
 ctx=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,reduced_motion='reduce')
 p=ctx.new_page();p.add_init_script("const old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...args){return String(t).includes('webgl')?null:old.call(this,t,...args)}")
 p.goto(cand+'/simulation-lab/construction-room.html')
 p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace unavailable'")
 assert all(p.locator('#'+id).is_disabled() for id in ('advance','record','export','dropSignal'));shot(p,'mobile-no-webgl');print('NO WEBGL PASS: motion, record, dropout, export disabled',flush=True);ctx.close();browser.close()
