"""Paired school preview test; launch from parent directory, no live writes."""
import json,os,threading
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path('swim-reserve/docs/engineering/evidence/swim-20261227');out.mkdir(parents=True,exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
 def do_GET(self):
  self.path=self.path.replace('/simulation-lab/','/casino-floor/',1);super().do_GET()
 def log_message(self,*args):pass
def server(d):
 s=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=d));threading.Thread(target=s.serve_forever,daemon=True).start();return f'http://127.0.0.1:{s.server_port}'
base=server('harbor-base/dist-school-preview');cand=server('swim-reserve/dist-school-preview')
def timing(p):
 return p.evaluate("""() => new Promise(resolve=>{const a=[];let prev,skip=12;function f(t){if(skip-->0){requestAnimationFrame(f);return}if(prev!==undefined)a.push(t-prev);prev=t;if(a.length<60)requestAnimationFrame(f);else{a.sort((x,y)=>x-y);resolve([.5,.95,.99].map(q=>+a[Math.ceil(q*a.length)-1].toFixed(1)))}}requestAnimationFrame(f)})""")
def shot(p,n): p.evaluate('scrollTo(0,0)');p.screenshot(path=out/(n+'.jpg'),quality=68,full_page=True)
res=[]
with sync_playwright() as w:
 browser=w.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE') or None,headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for mobile in (False,True):
  name='mobile-reduced-motion' if mobile else 'desktop';size={'width':390,'height':844} if mobile else {'width':1280,'height':800}
  ctx=browser.new_context(viewport=size,device_scale_factor=1,has_touch=mobile,is_mobile=mobile,reduced_motion='reduce' if mobile else 'no-preference',accept_downloads=True)
  p=ctx.new_page();p.set_default_timeout(90000);errs=[];ext=[]
  p.on('pageerror',lambda e:errs.append(str(e)));p.on('request',lambda r:ext.append(r.url) if not r.url.startswith((base,cand)) else None)
  p.goto(base+'/simulation-lab/');p.get_by_text('Swimming academy',exact=True).click();p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace ready'")
  assert 'practice3d.html?lab=swim' in p.url
  a=timing(p);shot(p,name+'-baseline')
  p.goto(cand+'/simulation-lab/');p.get_by_text('Swimming academy',exact=True).click();p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace ready'")
  assert 'swim-room.html' in p.url
  b=timing(p);shot(p,name+'-candidate')
  def press(id):
   if mobile:p.locator(id).tap()
   else:p.locator(id).focus();p.keyboard.press('Space')
  assert p.locator('#start').is_enabled() and p.locator('#turn').is_disabled() and p.locator('#record').is_disabled()
  press('#start')
  p.wait_for_function("Number(document.querySelector('#speed').textContent)>.3")
  press('#drive');assert p.locator('#drive').get_attribute('aria-pressed')=='false'
  speed=float(p.locator('#speed').inner_text());p.wait_for_function("Number(document.querySelector('#speed').textContent)<"+str(speed*.7))
  press('#pause');pos=p.locator('#position').inner_text();p.wait_for_timeout(350);assert p.locator('#position').inner_text()==pos
  press('#drive');press('#start');active=timing(p);press('#detail');shot(p,name+'-detail')
  p.wait_for_function("document.querySelector('#phase').textContent==='turn'")
  assert p.locator('#lengths').inner_text()=='1 / 2' and p.locator('#record').is_disabled()
  press('#turn');press('#start')
  p.wait_for_function("document.querySelector('#phase').textContent==='review'")
  assert p.locator('#distance').inner_text()=='10.400' and p.locator('#lengths').inner_text()=='2 / 2'
  press('#record');assert p.locator('#phase').inner_text()=='complete';press('#overview');shot(p,name+'-recorded')
  with p.expect_download() as event:p.locator('#export').click()
  log=json.loads(Path(event.value.path()).read_text());assert log['trainingOnly'] and log['recorded'] and log['roundTrip'] and abs(log['centerTravelM']-10.4)<1e-8
  press('#reset');assert p.locator('#position').inner_text()=='-2.600' and p.locator('#lengths').inner_text()=='0 / 2'
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  renderer=p.locator('#view').evaluate("c=>{const gl=c.getContext('webgl2');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}")
  p.locator('#view').evaluate("c=>c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()")
  p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace unavailable'");assert p.locator('#export').is_disabled() and p.locator('#start').is_disabled()
  assert not errs and not ext,(errs,ext)
  row={'profile':name,'browser':browser.version,'viewport':size,'renderer':renderer,'dpr':1,'baselineIdleRafMs':a,'candidateIdleRafMs':b,'candidateActiveRafMs':active,'sampleCount':60,'actualWebGL':True,'roundTripComplete':True,'coastVerified':True,'pauseVerified':True,'prematureRecordRejected':True,'contextLossBlockedExport':True,'log':log,'errors':errs,'external':ext}
  res.append(row);(out/'browser-results.json').write_text(json.dumps(res,indent=2));print(row,flush=True);ctx.close()
 ctx=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,reduced_motion='reduce')
 p=ctx.new_page();p.add_init_script("const old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...args){return String(t).includes('webgl')?null:old.call(this,t,...args)}")
 p.goto(cand+'/simulation-lab/swim-room.html');p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace unavailable'");assert p.locator('#start').is_disabled() and p.locator('#record').is_disabled() and p.locator('#export').is_disabled();shot(p,'mobile-no-webgl');print('No WebGL: controls/record/export disabled',flush=True)
 ctx.close();browser.close()
