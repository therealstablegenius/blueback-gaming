"""Reserve-only loopback exact package browser and explicit one-field fault fixture."""
import json, os, threading, statistics
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
class Handler(SimpleHTTPRequestHandler):
 def do_GET(self):
  self.path=self.path.replace('/simulation-lab/','/casino-floor/',1);super().do_GET()
 def log_message(self,*args):pass
root=Path('dist-school-preview')
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{server.server_port}'
out=Path('wind-integrity-evidence');out.mkdir(exist_ok=True)
def export(page):
 with page.expect_download() as event:page.locator('#export').click()
 return json.loads(Path(event.value.path()).read_text())
def timing(p):
 return p.evaluate("""() => new Promise(resolve=>{const a=[];let prev,skip=12;function f(t){if(skip-->0){requestAnimationFrame(f);return}if(prev!==undefined)a.push(t-prev);prev=t;if(a.length<60)requestAnimationFrame(f);else{a.sort((x,y)=>x-y);resolve([.5,.95,.99].map(q=>+a[Math.ceil(q*a.length)-1].toFixed(1)))}}requestAnimationFrame(f)})""")
def setup(p, mobile, capture=True):
 p.goto(origin+'/simulation-lab/')
 p.get_by_text('Wind turbine safety',exact=True).click()
 p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace ready'")
 assert p.url.endswith('/wind-room.html')
 assert p.locator('#record').is_disabled()
 # Exact paired visual witness at rest. Count actual WebGL draw API calls, not
 # canvas presence; do not add instrumentation to the product.
 p.wait_for_function("window.__windDraws>0")
 before=p.evaluate("window.__windDraws")
 act(p,'detail',mobile)
 p.wait_for_function("n=>window.__windDraws>n",arg=before)
 if capture:p.screenshot(path=out/(profile+'-detail-ready.png'),full_page=True)
 act(p,'overview',mobile)
 if mobile:
  slider=p.locator('#wind');slider.scroll_into_view_if_needed();bb=slider.bounding_box()
  p.touchscreen.tap(bb['x']+bb['width']-8,bb['y']+bb['height']/2)
  p.locator('#load').tap()
 else:
  p.locator('#wind').focus();p.keyboard.press('End');p.locator('#load').focus();p.keyboard.press('Space')
 assert int(p.locator('#windValue').inner_text())>=6
 p.wait_for_function("Number(document.querySelector('#energy').textContent)>=15")
def act(p,id,mobile):
 if mobile:p.locator('#'+id).tap()
 else:p.locator('#'+id).focus();p.keyboard.press('Space')
with sync_playwright() as pw:
 b=pw.chromium.launch(headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for mobile in (False,True):
  profile='mobile-touch' if mobile else 'desktop-keyboard'
  dims={'width':390,'height':844} if mobile else {'width':1280,'height':800}
  ctx=b.new_context(viewport=dims,device_scale_factor=1,has_touch=mobile,is_mobile=mobile,
     reduced_motion='reduce' if mobile else 'no-preference',accept_downloads=True)
  ctx.add_init_script("""window.__windDraws=0;for(const n of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){const old=WebGL2RenderingContext.prototype[n];WebGL2RenderingContext.prototype[n]=function(...a){window.__windDraws++;return old.apply(this,a)}}""")
  ext=[];errs=[]
  def route(r):
   if r.request.url.startswith(origin+'/'):r.continue_()
   else:ext.append(r.request.url);r.abort()
  ctx.route('**/*',route)
  p=ctx.new_page();p.set_default_timeout(90000);p.on('pageerror',lambda e:errs.append(str(e)))
  setup(p,mobile);active=timing(p);act(p,'fault',mobile)
  p.wait_for_function("!document.querySelector('#record').disabled")
  act(p,'record',mobile);doc=export(p)
  assert doc['complete'] and doc['latched'] and doc['ledgerConsistent'] and doc['kineticJ']==0
  assert abs(doc['balanceResidualJ'])<1e-7
  assert p.locator('#holdState').inner_text()=='Latched at rest'
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  assert export(p)==doc
  p.screenshot(path=out/(profile+'-complete.png'),full_page=True)
  # Fault injection exists only in this intercepted test response, never in the shipped module.
  raw=(root/'casino-floor/wind-core.js').read_text()
  anchor='s.electricPower=0;s.netRotorPower=0;return true;}'
  assert raw.count(anchor)==1
  tampered=raw.replace(anchor,'s.electricPower=0;s.netRotorPower=0;s.electric+=1;return true;}')
  p.route('**/wind-core.js',lambda r:r.fulfill(status=200,content_type='application/javascript',body=tampered))
  setup(p,mobile,capture=False);act(p,'fault',mobile)
  p.wait_for_function("document.querySelector('#holdState').textContent==='Model integrity hold'")
  assert p.locator('#record').is_disabled() and p.locator('#wind').is_disabled() and p.locator('#load').is_disabled()
  bad=export(p);assert not bad['complete'] and not bad['latched'] and not bad['ledgerConsistent']
  assert abs(bad['balanceResidualJ']+1)<1e-7
  p.wait_for_timeout(300);assert export(p)==bad
  p.screenshot(path=out/(profile+'-hold.png'),full_page=True)
  act(p,'reset',mobile)
  fresh=export(p);assert fresh['ledgerConsistent'] and fresh['ticks']==0 and not fresh['complete']
  # Existing context-loss hold must not permit export or latch until a fresh reload.
  p.locator('#view').evaluate("c=>c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()")
  p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace unavailable'")
  assert p.locator('#record').is_disabled() and p.locator('#export').is_disabled()
  p.unroute('**/wind-core.js');p.reload()
  p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace ready'")
  assert p.locator('#record').is_disabled()
  assert not ext and not errs,(ext,errs)
  row={'profile':profile,'chromium':b.version,'viewport':dims,'activeRafMs':active,'normal':doc,'fault':bad,'reset':fresh,'externalRequests':ext,'pageErrors':errs,'contextRecovery':'fresh reload'}
  (out/(profile+'.json')).write_text(json.dumps(row,indent=2))
  print('WIND_INTEGRITY_BROWSER',json.dumps(row),flush=True);ctx.close()
 b.close()
server.shutdown()
