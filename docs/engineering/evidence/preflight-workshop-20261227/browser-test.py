"""Read-only school browser verification; no external requests."""
import json,os,threading,math
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path('docs/engineering/evidence/preflight-workshop-20261227')
class Handler(SimpleHTTPRequestHandler):
 def do_GET(self):self.path=self.path.replace('/simulation-lab/','/casino-floor/',1);super().do_GET()
 def log_message(self,*args):pass
def server(d):
 s=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=d));threading.Thread(target=s.serve_forever,daemon=True).start();return f'http://127.0.0.1:{s.server_port}'
base=server(os.environ['BASELINE_PREVIEW']);cand=server('dist-school-preview')
def timing(p):
 return p.evaluate("""() => new Promise(resolve=>{const a=[];let prev,skip=12;function f(t){if(skip-->0){requestAnimationFrame(f);return}if(prev!==undefined)a.push(t-prev);prev=t;if(a.length<60)requestAnimationFrame(f);else{a.sort((x,y)=>x-y);resolve([.5,.95,.99].map(q=>+a[Math.ceil(q*a.length)-1].toFixed(2)))}}requestAnimationFrame(f)})""")
def shot(p,n):p.evaluate('scrollTo(0,0)');p.screenshot(path=out/(n+'.jpg'),quality=65,full_page=True)
def metrics(p,sel):return p.locator(sel).evaluate("c=>({calls:+c.dataset.drawCalls,triangles:+c.dataset.triangles})")
res=[]
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ['CHROMIUM_EXECUTABLE'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for mobile in (False,True):
  name='mobile-reduced-motion' if mobile else 'desktop';size={'width':390,'height':844} if mobile else {'width':1280,'height':800}
  ctx=b.new_context(viewport=size,device_scale_factor=1,has_touch=mobile,is_mobile=mobile,reduced_motion='reduce' if mobile else 'no-preference')
  p=ctx.new_page();p.set_default_timeout(22000);errors=[];ext=[];bad=[]
  p.on('pageerror',lambda e:errors.append(str(e)));p.on('request',lambda r:ext.append(r.url) if not r.url.startswith((base,cand)) else None);p.on('response',lambda r:bad.append(r.status) if r.status>=400 else None)
  p.goto(base+'/simulation-lab/preflight-study.html')
  p.wait_for_function("document.querySelector('#render-state').textContent.startsWith('3D ready')")
  a=timing(p);am=metrics(p,'#airframe');shot(p,name+'-baseline')
  p.goto(cand+'/simulation-lab/');p.get_by_text('Aircraft walkaround',exact=True).click()
  p.wait_for_function("document.querySelector('#graphics').textContent.startsWith('3D ready')")
  assert p.url.endswith('preflight-workshop.html')
  bm=metrics(p,'#view');idle=timing(p);shot(p,name+'-candidate')
  def press(sel):
   if mobile:p.locator(sel).tap()
   else:p.locator(sel).click()
  if mobile:press('#capture')
  else:p.locator('#view').focus();p.keyboard.press('Enter')
  assert '1.48 m' in p.locator('#result').inner_text()
  assert p.locator('#view').get_attribute('data-beam')=='true'
  p.locator('#camera').select_option('close');shot(p,name+'-capture')
  press('#fault');press('#capture');assert '1.73 m' in p.locator('#result').inner_text()
  press('#fault')
  samples=[]
  for i in range(6):
   if mobile:press('[data-action=cw]')
   else:p.locator('#view').focus();p.keyboard.press('KeyD')
   samples.append(float(p.locator('#view').get_attribute('data-submit-ms')))
  assert p.locator('#angle').inner_text()=='90°'
  for i in range(6):
   if mobile:press('[data-action=raise]')
   else:p.keyboard.press('KeyW')
   samples.append(float(p.locator('#view').get_attribute('data-submit-ms')))
  assert p.locator('#height').inner_text()=='2.25 m'
  assert math.isclose(float(p.locator('#view').get_attribute('data-cart-x')),9.5)
  press('#capture');assert '1.48 m' in p.locator('#result').inner_text();shot(p,name+'-high-board')
  for i in range(6):press('[data-action=cw]')
  for i in range(3):press('[data-action=lower]')
  press('#capture');assert 'Board missing' in p.locator('#result').inner_text();assert p.locator('#view').get_attribute('data-beam')=='false'
  press('#reset');assert p.locator('#angle').inner_text()=='0°' and p.locator('#height').inner_text()=='0.75 m'
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  gl=p.locator('#view').evaluate("c=>{const gl=c.getContext('webgl2');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}")
  p.locator('#view').evaluate("c=>c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()")
  p.wait_for_function("document.querySelector('#graphics').textContent.startsWith('3D interrupted')")
  assert p.locator('#capture').is_disabled() and p.locator('#reset').is_disabled()
  assert not ext and not errors and not bad,(ext,errors,bad)
  samples.sort()
  res.append({'profile':name,'viewport':size,'dpr':1,'browser':b.version,'renderer':gl,'baselineIdleRafP50P95P99Ms':a,'candidateIdleRafP50P95P99Ms':idle,'rafSampleCount':60,'candidateRenderSubmitP50P95P99Ms':[samples[math.ceil(q*len(samples))-1] for q in [.5,.95,.99]],'renderSubmitCount':12,'baselineMesh':am,'candidateMesh':bm,'actions':'nominal, bias, movement, height, missing board, reset, context loss','pageErrors':errors,'externalRequests':ext,'httpErrors':bad})
  (out/'browser-results.json').write_text(json.dumps(res,indent=2));print(name,res[-1],flush=True);ctx.close()
 ctx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,reduced_motion='reduce');p=ctx.new_page()
 p.add_init_script("const old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...args){return String(t).includes('webgl')?null:old.call(this,t,...args)}")
 p.goto(cand+'/simulation-lab/preflight-workshop.html');p.wait_for_function("document.querySelector('#graphics').textContent.startsWith('3D unavailable')");assert p.locator('#capture').is_disabled();shot(p,'mobile-no-webgl');ctx.close();b.close()
 print('No-WebGL blocks physical controls',flush=True)
