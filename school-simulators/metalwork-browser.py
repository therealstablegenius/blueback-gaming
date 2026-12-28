"""Local read-only browser evidence for exact school baseline and candidate."""
import json, os, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path(os.getenv('METALWORK_EVIDENCE','docs/engineering/evidence/metalwork-20261228'));out.mkdir(parents=True,exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
 def do_GET(self):
  self.path=self.path.replace('/simulation-lab/','/casino-floor/',1);super().do_GET()
 def log_message(self,*args):pass
def server(d):
 s=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=d));threading.Thread(target=s.serve_forever,daemon=True).start()
 return s,f'http://127.0.0.1:{s.server_port}'
bs,base=server('baseline-preview');cs,cand=server('dist-school-preview')
def timing(p):
 return p.evaluate("""() => new Promise(resolve=>{const a=[];let prev,skip=12;function f(t){if(skip-->0){requestAnimationFrame(f);return}if(prev!==undefined)a.push(t-prev);prev=t;if(a.length<60)requestAnimationFrame(f);else{a.sort((x,y)=>x-y);resolve([.5,.95,.99].map(q=>+a[Math.ceil(q*a.length)-1].toFixed(1)))}}requestAnimationFrame(f)})""")
def shot(p,n): p.evaluate('scrollTo(0,0)');p.screenshot(path=out/(n+'.jpg'),quality=78,full_page=True)
def save(p):
 with p.expect_download() as d:p.locator('#export').click()
 return json.loads(Path(d.value.path()).read_text())
with sync_playwright() as w:
 browser=w.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE') or None,headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for mobile in (False,True):
  name='mobile-reduced-motion' if mobile else 'desktop';size={'width':390,'height':844} if mobile else {'width':1280,'height':800}
  ctx=browser.new_context(viewport=size,device_scale_factor=1,has_touch=mobile,is_mobile=mobile,reduced_motion='reduce' if mobile else 'no-preference',accept_downloads=True)
  p=ctx.new_page();p.set_default_timeout(90000);errs=[];ext=[]
  p.on('pageerror',lambda e:errs.append(str(e)));p.on('request',lambda r:ext.append(r.url) if not r.url.startswith((base,cand)) and not r.url.startswith('blob:') else None)
  p.goto(base+'/simulation-lab/practice3d.html?lab=blacksmith')
  p.wait_for_function("document.querySelector('#graphics')?.textContent.includes('ready')")
  p.wait_for_function("document.querySelector('#object')?.options.length>0&&!document.querySelector('#action')?.disabled")
  before=timing(p);shot(p,name+'-baseline')
  d=p.locator('#distance').inner_text();p.locator('[data-move="right"]').click();p.wait_for_function("(d)=>document.querySelector('#distance').textContent!==d",arg=d)
  b=p.locator('#view').evaluate("c=>[c.width,c.height]")
  p.goto(cand+'/simulation-lab/');p.get_by_text('Decorative metalwork',exact=True).click();p.wait_for_function("document.querySelector('#graphics').textContent.includes('ready')");p.get_by_role('link',name='Next experiment: virtual plate equalization').click()
  p.wait_for_function("document.querySelector('#feedback').textContent==='Bench ready.'")
  assert p.locator('#record').is_disabled();assert p.locator('input[type=radio],[data-answer]').count()==0
  def press(id):
   if mobile:p.locator('#'+id).tap()
   else:p.locator('#'+id).focus();p.keyboard.press('Space')
  idle=timing(p);press('fault');assert p.locator('#source').is_disabled() and p.locator('#record').is_disabled();press('reset')
  press('source');p.wait_for_function("document.querySelector('#objective').textContent.includes('Gradient observed')")
  active=timing(p);press('camera');shot(p,name+'-candidate-active')
  press('source');assert p.locator('#record').is_disabled()
  p.wait_for_function("!document.querySelector('#record').disabled");press('record');assert 'Experiment recorded' in p.locator('#objective').inner_text();e=save(p)
  assert e['recorded'] and e['gradientSeen'] and not e['source'] and abs(e['balanceResidual'])<1e-10
  shot(p,name+'-candidate-settled');assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  gl=p.locator('#view').evaluate("c=>{const gl=c.getContext('webgl2');return {name:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),width:c.width,height:c.height}}")
  press('reset');press('source');p.locator('#view').evaluate("c=>{window.ext=c.getContext('webgl2').getExtension('WEBGL_lose_context');window.ext.loseContext()}")
  p.wait_for_function("document.querySelector('#feedback').textContent.includes('context lost')");assert p.locator('#source').is_disabled() and p.locator('#record').is_disabled()
  p.wait_for_timeout(700);p.evaluate('window.ext.restoreContext()');p.wait_for_function("document.querySelector('#feedback').textContent.includes('Graphics restored')")
  assert p.locator('#source').get_attribute('aria-pressed')=='false' and not p.locator('#source').is_disabled()
  assert not errs and not ext,(errs,ext)
  print(json.dumps({'profile':name,'browser':browser.version,'viewport':size,'renderer':gl,'baselineCanvas':b,'baselineRafMs':before,'idleRafMs':idle,'activeRafMs':active,'sampleCount':60,'percentiles':['p50','p95','p99'],'evidence':e,'contextRecovered':True,'externalRequests':ext,'pageErrors':errs}),flush=True)
  ctx.close()
 ctx=browser.new_context(viewport={'width':390,'height':844},reduced_motion='reduce',device_scale_factor=1)
 p=ctx.new_page()
 p.add_init_script("const old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return String(t).includes('webgl')?null:old.call(this,t,...a)}")
 p.goto(cand+'/simulation-lab/metalwork-room.html')
 p.wait_for_function("document.querySelector('#feedback').textContent.includes('graphics unavailable')")
 assert p.locator('#source').is_disabled() and p.locator('#record').is_disabled() and p.locator('#export').is_disabled()
 shot(p,'mobile-no-webgl');print('NO WEBGL PASS: source, record, export disabled',flush=True);ctx.close()
 browser.close()
