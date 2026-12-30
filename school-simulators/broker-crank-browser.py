"""Paired offline browser exercise: exact #555 versus side-mounted replay crank. No production calls."""
import json, os, threading, time
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright
out=Path('broker-crank-evidence');out.mkdir(exist_ok=True)
# Test-only read probe appended to the served exact module, never shipped.
PROBE="""
window.__brokerCrankProbe=()=>{
 let top;scene.traverse(o=>{const p=o.geometry?.parameters;if(p?.width===2.1&&p?.height===.14&&p?.depth===1.2)top=o;});
 scene.updateMatrixWorld(true);const bounds=o=>new THREE.Box3().setFromObject(o,true);
 const t=bounds(top),c=bounds(crank);let inside=0;
 for(const child of crank.children){const a=child.geometry.attributes.position;for(let i=0;i<a.count;i++){const v=new THREE.Vector3().fromBufferAttribute(a,i).applyMatrix4(child.matrixWorld);if(t.containsPoint(v))inside++;}}
 const mount=scene.getObjectByName('replay-crank-fixed');const arm=mount&&bounds(mount.getObjectByName('replay-side-arm')),shaft=mount&&bounds(mount.getObjectByName('replay-fixed-axle'));
 const spoke=bounds(crank.children[1]);const pivot=crank.getWorldPosition(new THREE.Vector3()).project(camera);
 return {angle:crank.rotation.z,inside,tableClearance:c.min.x-t.max.x,armClearance:arm?arm.min.z-c.max.z:null,shaftSpokeGap:shaft?shaft.min.z-spoke.max.z:null,shaftArmGap:shaft?shaft.max.z-arm.min.z:null,pivotNDC:pivot.toArray(),calls:renderer.info.render.calls};
};
"""
class Handler(SimpleHTTPRequestHandler):
 def do_GET(self):
  self.path=self.path.replace('/simulation-lab/','/casino-floor/',1)
  if self.path=='/casino-floor/broker-room.js':
   data=((Path(self.directory)/'casino-floor/broker-room.js').read_text()+PROBE).encode()
   self.send_response(200);self.send_header('Content-Type','text/javascript');self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
  else:super().do_GET()
 def log_message(self,*args):pass
def server(d):
 s=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=d));threading.Thread(target=s.serve_forever,daemon=True).start();return f'http://127.0.0.1:{s.server_port}'
base=server(os.environ.get('BROKER_BASELINE','../baseline/dist-school-preview'));cand=server('dist-school-preview')
def timing(p):
 return p.evaluate("""() => new Promise(resolve=>{let a=[],prev,skip=10;function f(t){if(skip-->0){requestAnimationFrame(f);return}if(prev!==undefined)a.push(t-prev);prev=t;if(a.length<60)requestAnimationFrame(f);else{a.sort((x,y)=>x-y);resolve([.5,.95,.99].map(q=>+a[Math.ceil(q*a.length)-1].toFixed(1)))}}requestAnimationFrame(f)})""")
def shot(p,name):
 p.evaluate('scrollTo(0,0)');p.screenshot(path=out/(name+'.png'),full_page=True)
def scenario(browser,mobile,side,url):
 name=('touch-reduced' if mobile else 'keyboard')+'-'+side
 size={'width':390,'height':844} if mobile else {'width':1280,'height':800}
 ctx=browser.new_context(viewport=size,device_scale_factor=1,has_touch=mobile,is_mobile=mobile,reduced_motion='reduce' if mobile else 'no-preference',accept_downloads=True)
 ext=[];errs=[]
 ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url+'/') else (ext.append(r.request.url),r.abort()))
 p=ctx.new_page();p.on('pageerror',lambda e:errs.append(str(e)));p.set_default_timeout(45000)
 p.goto(url+'/simulation-lab/broker-room.html');p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace ready'")
 assert p.locator('#view').get_attribute('data-controls')=='12'
 raf=timing(p);shot(p,name+'-desk');measure=[p.evaluate('window.__brokerCrankProbe()')]
 # Real canvas hit on original Q+ position in both builds. This proves extension does not remap the controls.
 xy=p.locator('#view').evaluate("""async c=>{const T=await import('./three.module.js');const w=c.clientWidth,h=c.clientHeight,k=w/h<1?1.22:1,cam=new T.PerspectiveCamera(42,w/h,.1,50);cam.position.set(-.45,3.05*k,-3.65*k);cam.lookAt(-.2,1.38,-.15);cam.updateMatrixWorld(true);const point=new T.Vector3(.25,1.36,-.55).project(cam);return {x:(point.x+1)*w/2,y:(1-point.y)*h/2}}""")
 p.locator('#view').evaluate("""(c,xy)=>{const b=c.getBoundingClientRect();c.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:91,pointerType:'touch',isPrimary:true,button:0,buttons:0,clientX:b.left+xy.x,clientY:b.top+xy.y}));}""",xy)
 assert p.locator('#qty').inner_text()=='2'
 if mobile:p.locator('#view').tap(position=xy)
 else:p.locator('#view').click(position=xy)
 assert p.locator('#qty').inner_text()=='3'
 action_ms=[]
 def press(id):
  t=time.perf_counter()
  if mobile:p.locator(id).tap()
  else:p.locator(id).focus();p.keyboard.press('Space')
  action_ms.append(round((time.perf_counter()-t)*1000,1))
 assert p.locator('#submit').is_disabled()
 press('#qtyMinus');press('#quote');press('#offsetMinus');assert p.locator('#submit').is_disabled()
 press('#offsetPlus');press('#quote');press('#submit')
 assert p.locator('#position').inner_text()=='2' and p.locator('#submit').is_disabled()
 for i in range(3):
  press('#advance');measure.append(p.evaluate('window.__brokerCrankProbe()'));shot(p,name+'-tick'+str(i+1))
 assert p.locator('#ticks').inner_text()=='3/3' and p.locator('#advance').is_disabled()
 press('#close');press('#inject');press('#compare')
 assert 'rejected' in p.locator('#feedback').inner_text() and p.locator('#export').is_disabled()
 shot(p,name+'-fault');press('#clear');press('#print');press('#compare')
 assert 'recorded' in p.locator('#feedback').inner_text()
 with p.expect_download() as e:press('#export')
 log=json.loads(Path(e.value.path()).read_text());assert log['trainingOnly'] and log['replayTicks']==3 and log['receipt']['qty']==0 and log['receipt']['cash']==2500000+log['receipt']['pnl']
 shot(p,name+'-verified');assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
 # All four exact runtime tick poses must move the same original geometry.
 import math
 for i,m in enumerate(measure):
  assert abs(m['angle']-i*math.pi/2)<1e-9 and abs(m['pivotNDC'][0])<1 and abs(m['pivotNDC'][1])<1,m
  if side=='parent':assert m['inside']>0,m
  else:assert m['inside']==0 and m['tableClearance']>.07299 and m['armClearance']>.02499 and abs(m['shaftSpokeGap'])<1e-6 and abs(m['shaftArmGap'])<1e-6,m
 press('#reset');assert p.locator('#ticks').inner_text()=='0/3';reset=p.evaluate('window.__brokerCrankProbe()');assert reset['angle']==0 and reset['inside']==measure[0]['inside']
 renderer=p.locator('#view').evaluate("c=>{const gl=c.getContext('webgl2');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}")
 p.locator('#view').evaluate("c=>c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()")
 p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace unavailable'")
 assert p.locator('#export').is_disabled() and p.locator('#reset').is_disabled()
 assert not errs and not ext,(errs,ext)
 a=sorted(action_ms)
 result={'profile':name,'browser':browser.version,'viewport':size,'dpr':1,'renderer':renderer,'idleRafMsP50P95P99':raf,'idleSamples':60,'playwrightActionRoundTripMsP50P95P99':[a[max(0,min(len(a)-1,__import__('math').ceil(q*len(a))-1))] for q in [.5,.95,.99]],'actionSamples':len(a),'canvasQPlus':True,'orphanRejected':True,'faultRejected':True,'contextLossBlocked':True,'report':log,'geometry':measure,'resetGeometry':reset,'errors':errs,'outbound':ext}
 ctx.close();return result
with sync_playwright() as w:
 kw={}
 if os.environ.get('CHROMIUM_EXECUTABLE'):kw['executable_path']=os.environ['CHROMIUM_EXECUTABLE']
 browser=w.chromium.launch(**kw,headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 results=[]
 for mobile in (False,True):
  a=scenario(browser,mobile,'parent',base);b=scenario(browser,mobile,'candidate',cand)
  assert a['report']==b['report'], 'paper exercise changed'
  results.extend([a,b]);print(json.dumps(a),flush=True);print(json.dumps(b),flush=True)
 ctx=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,reduced_motion='reduce')
 p=ctx.new_page();p.add_init_script("const old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...args){return String(t).includes('webgl')?null:old.call(this,t,...args)}")
 p.goto(cand+'/simulation-lab/broker-room.html');p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace unavailable'");assert p.locator('#quote').is_disabled() and p.locator('#export').is_disabled();shot(p,'touch-no-webgl');ctx.close()
 (out/'browser-results.json').write_text(json.dumps(results,indent=2))
 print('PAIRED_CRANK_PASS: four real tick poses measured; reports identical; missing WebGL fail closed',flush=True);browser.close()
