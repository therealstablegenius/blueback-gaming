"""Future local-only regression; build candidate and exact #340 parent separately.
Set BASELINE_PREVIEW, CHROMIUM_EXECUTABLE. Never uses live URLs.
Not executed in 2026-12-28 unavailable shell/browser environment.
"""
import json, os, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path('docs/engineering/evidence/operations-gantry-20261228');out.mkdir(parents=True,exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
 def do_GET(self):
  self.path=self.path.replace('/simulation-lab/','/casino-floor/',1);super().do_GET()
 def log_message(self,*args):pass
def server(d):
 s=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=d));threading.Thread(target=s.serve_forever,daemon=True).start();return f'http://127.0.0.1:{s.server_port}'
base=server(os.environ['BASELINE_PREVIEW']);cand=server('dist-school-preview')
def timings(p):
 return p.evaluate("""() => new Promise(resolve=>{const a=[];let prev,skip=12;function f(t){if(skip-->0){requestAnimationFrame(f);return}if(prev!==undefined)a.push(t-prev);prev=t;if(a.length<60)requestAnimationFrame(f);else{a.sort((x,y)=>x-y);resolve([.5,.95,.99].map(q=>+a[Math.ceil(q*a.length)-1].toFixed(1)))}}requestAnimationFrame(f)})""")
rows=[]
with sync_playwright() as w:
 browser=w.chromium.launch(executable_path=os.environ['CHROMIUM_EXECUTABLE'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for mobile in (False,True):
  for before,url in [(True,base),(False,cand)]:
   label=('mobile-reduced' if mobile else 'desktop')+('-parent' if before else '-candidate')
   ctx=browser.new_context(viewport={'width':390,'height':844} if mobile else {'width':1280,'height':800},device_scale_factor=1,has_touch=mobile,is_mobile=mobile,reduced_motion='reduce' if mobile else 'no-preference',accept_downloads=True)
   p=ctx.new_page();p.set_default_timeout(30000);errs=[];ext=[]
   p.on('pageerror',lambda e:errs.append(str(e)));p.on('request',lambda r:ext.append(r.url) if not r.url.startswith((base,cand)) else None)
   p.goto(url+'/simulation-lab/workshop.html');p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace ready'")
   def enabled(id):p.wait_for_function("(id)=>!document.querySelector(id).disabled",arg=id)
   def press(id):
    if mobile:p.locator(id).tap()
    else:p.locator(id).focus();p.keyboard.press('Space')
   def mesh(pos):
    xy=p.locator('#view').evaluate("""async (c,pos)=>{const T=await import('./three.module.js');const w=c.clientWidth,h=c.clientHeight,k=Math.max(1,1.45/(w/h)),cam=new T.PerspectiveCamera(40,w/h,.1,80);cam.position.set(0,5.8*k,8.5*k);cam.lookAt(0,1.45,0);cam.updateMatrixWorld(true);const point=new T.Vector3(...pos).project(cam);return {x:(point.x+1)*w/2,y:(1-point.y)*h/2}}""",pos)
    if mobile:p.locator('#view').tap(position=xy)
    else:p.locator('#view').click(position=xy)
   def shot(suffix):p.evaluate('scrollTo(0,0)');p.screenshot(path=out/(label+'-'+suffix+'.jpg'),quality=65,full_page=True)
   idle=timings(p);shot('idle')
   mesh([-2.4,1.53,1.76]);enabled('#bay0');mesh([-1.35,1.53,.60]);enabled('#pause');press('#pause');shot('paused-transfer')
   frozen=p.locator('#ticks').inner_text();p.wait_for_timeout(250);assert p.locator('#ticks').inner_text()==frozen
   assert p.locator('#B').is_disabled()==(not before)
   press('#resume');press('#B');enabled('#bay1');press('#pause');assert p.locator('#bay1').is_disabled()==(not before)
   press('#resume');press('#bay1');enabled('#repair');shot('fault');press('#repair')
   enabled('#C');press('#C');enabled('#bay0');press('#bay0')
   enabled('#export')
   with p.expect_download() as dl:press('#export')
   record=json.loads(Path(dl.value.path()).read_text());assert record['completed']==['A','B','C'] and record['recoveries']==1
   shot('verified');assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
   renderer=p.locator('#view').evaluate("c=>{const gl=c.getContext('webgl2');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}")
   p.locator('#view').evaluate("c=>c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()")
   p.wait_for_function("document.querySelector('#graphics').textContent.startsWith('3D unavailable')");assert p.locator('#export').is_disabled()
   assert not errs and not ext,(errs,ext)
   rows.append({'profile':label,'browser':browser.version,'renderer':renderer,'viewport':p.viewport_size,'idleRafMs':idle,'record':record,'errors':errs,'external':ext})
   (out/'browser-results.json').write_text(json.dumps(rows,indent=2));ctx.close()
 browser.close()
