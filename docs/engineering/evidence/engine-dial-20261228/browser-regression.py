"""School-only local preview. No production writes. Run after school preview build."""
import json,os,threading,math
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path('docs/engineering/evidence/engine-dial-20261228')
out.mkdir(parents=True,exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
 def do_GET(self):
  self.path=self.path.replace('/simulation-lab/','/casino-floor/',1);super().do_GET()
 def log_message(self,*args):pass
def server(d):
 s=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=d));threading.Thread(target=s.serve_forever,daemon=True).start();return f'http://127.0.0.1:{s.server_port}'
base=server(os.environ['BASELINE_PREVIEW']);cand=server('dist-school-preview')
def timing(p):
 return p.evaluate("""() => new Promise(resolve=>{const a=[];let prev,skip=12;function f(t){if(skip-->0){requestAnimationFrame(f);return}if(prev!==undefined)a.push(t-prev);prev=t;if(a.length<60)requestAnimationFrame(f);else{a.sort((x,y)=>x-y);resolve([.5,.95,.99].map(q=>+a[Math.ceil(q*a.length)-1].toFixed(1)))}}requestAnimationFrame(f)})""")
def shot(p,n):p.evaluate('scrollTo(0,0)');p.screenshot(path=out/(n+'.jpg'),quality=68,full_page=True)
def metrics(p,sel):return p.locator(sel).evaluate("c=>({calls:+c.dataset.drawCalls,triangles:+c.dataset.triangles})")
res=[]
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ['CHROMIUM_EXECUTABLE'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for mobile in (False,True):
  name='mobile-reduced-motion' if mobile else 'desktop';size={'width':390,'height':844} if mobile else {'width':1280,'height':800}
  ctx=b.new_context(viewport=size,device_scale_factor=1,has_touch=mobile,is_mobile=mobile,reduced_motion='reduce' if mobile else 'no-preference')
  p=ctx.new_page();p.set_default_timeout(22000);errors=[];ext=[]
  p.on('pageerror',lambda e:errors.append(str(e)));p.on('request',lambda r:ext.append(r.url) if not r.url.startswith((base,cand)) else None)
  p.goto(base+'/simulation-lab/engine-workshop.html')
  p.wait_for_function("document.querySelector('#graphics').textContent.startsWith('3D ready')")
  p.wait_for_function("document.querySelector('#view').dataset.triangles")
  a=timing(p);am=metrics(p,'#view');shot(p,name+'-baseline')
  p.goto(cand+'/simulation-lab/');p.get_by_text('Aircraft engine inspection',exact=True).click()
  p.wait_for_function("document.querySelector('#graphics').textContent.startsWith('3D ready')")
  assert p.url.endswith('engine-workshop.html')
  p.wait_for_function("document.querySelector('#view').dataset.triangles")
  bm=metrics(p,'#view');idle=timing(p);shot(p,name+'-candidate')
  def press(sel):
   if mobile:p.locator(sel).tap()
   else:p.locator(sel).click()
  if mobile:
   press('[data-spool=fan][data-dir="1"]');press('[data-spool=core][data-dir="-1"]')
  else:
   p.locator('#view').focus();p.keyboard.press('KeyD');p.keyboard.press('KeyJ')
  assert p.locator('#fan').inner_text()=='15°' and p.locator('#core').inner_text()=='345°'
  actual=p.locator('#view').evaluate("c=>[+c.dataset.fanAngle,+c.dataset.coreAngle]")
  assert math.isclose(actual[0],math.pi/12) and math.isclose(actual[1],23*math.pi/12)
  press('#fault');assert p.locator('#indicator').inner_text()=='15°';assert p.locator('#core').inner_text()=='345°'
  assert p.locator('#view').evaluate("c=>[+c.dataset.fanAngle,+c.dataset.coreAngle]")==actual
  assert p.locator('#comparison').inner_text().find('+30°')>=0
  dial=p.locator('#view').evaluate("c=>[+c.dataset.coreDialAngle,+c.dataset.indicatorDialAngle]")
  assert math.isclose(dial[0],-23*math.pi/12) and math.isclose(dial[1],-math.pi/12)
  p.locator('#camera').select_option('dial');shot(p,name+'-fault-dial')
  press('#fault');assert p.locator('#indicator').inner_text()=='345°'
  assert p.locator('#view').evaluate("c=>Math.abs(+c.dataset.indicatorDialAngle-(+c.dataset.coreDialAngle))<1e-10")
  shot(p,name+'-aligned-dial')
  press('#reset');assert p.locator('#fan').inner_text()=='0°' and p.locator('#core').inner_text()=='0°'
  samples=[]
  for i in range(12):
   press('[data-spool=fan][data-dir="1"]');samples.append(float(p.locator('#view').get_attribute('data-submit-ms')))
  assert p.locator('#fan').inner_text()=='180°'
  p.locator('#camera').select_option('front');shot(p,name+'-front')
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  gl=p.locator('#view').evaluate("c=>{const gl=c.getContext('webgl2');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}")
  p.locator('#view').evaluate("c=>{window.__loss=c.getContext('webgl2').getExtension('WEBGL_lose_context');window.__loss.loseContext()}")
  p.wait_for_function("document.querySelector('#graphics').textContent.startsWith('3D interrupted')")
  assert p.locator('#fault').is_disabled() and p.locator('#reset').is_disabled()
  p.evaluate('window.__loss.restoreContext()')
  p.wait_for_function("document.querySelector('#graphics').textContent.startsWith('3D ready')")
  assert p.locator('#fan').inner_text()=='180°' and p.locator('#core').inner_text()=='0°'
  press('[data-spool=core][data-dir="1"]');assert p.locator('#core').inner_text()=='15°'
  assert not ext and not errors,(ext,errors)
  samples.sort()
  res.append({'profile':name,'viewport':size,'dpr':1,'browser':b.version,'renderer':gl,'baselineIdleRafP50P95P99Ms':a,'candidateIdleRafP50P95P99Ms':idle,'rafSampleCount':60,'candidateRenderSubmitP50P95P99Ms':[samples[math.ceil(q*len(samples))-1] for q in [.5,.95,.99]],'renderSubmitCount':12,'baselineGeometry':am,'candidateGeometry':bm,'input':'touch tap' if mobile else 'keyboard and click','faultIsolation':True,'contextLossDisablesControls':True,'errors':errors,'externalRequests':ext})
  (out/'browser-results.json').write_text(json.dumps(res,indent=2));print(name,res[-1],flush=True);ctx.close()
 ctx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,reduced_motion='reduce');p=ctx.new_page()
 p.add_init_script("const old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...args){return String(t).includes('webgl')?null:old.call(this,t,...args)}")
 p.goto(cand+'/simulation-lab/engine-workshop.html');p.wait_for_function("document.querySelector('#graphics').textContent.startsWith('3D unavailable')");assert p.locator('#fault').is_disabled() and p.locator('[data-spool=fan]').first.is_disabled();shot(p,'mobile-no-webgl');ctx.close();b.close()
 print('No-WebGL blocks physical exercise',flush=True)
