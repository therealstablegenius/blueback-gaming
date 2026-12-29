"""Paired exact parent/candidate local school preview; no account, no external request."""
import json,os,threading,platform
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
out=Path('law-wheel-evidence');out.mkdir(exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
 def do_GET(self):
  self.path=self.path.replace('/simulation-lab/','/casino-floor/',1);super().do_GET()
 def log_message(self,*args):pass
def server(path):
 s=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=path));threading.Thread(target=s.serve_forever,daemon=True).start();return f'http://127.0.0.1:{s.server_port}'
urls={'parent':server('parent-law/dist-school-preview'),'candidate':server('dist-school-preview')}
def timing(p):
 return p.evaluate("""() => new Promise(resolve=>{let a=[],prev;function f(t){if(prev!==undefined)a.push(t-prev);prev=t;if(a.length<24)requestAnimationFrame(f);else{a.sort((x,y)=>x-y);resolve([.5,.95,.99].map(q=>+a[Math.ceil(q*a.length)-1].toFixed(1)))}}requestAnimationFrame(f)})""")
results=[]
with sync_playwright() as pw:
 browser=pw.chromium.launch(headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for mobile in (False,True):
  profile='mobile-touch-reduced' if mobile else 'desktop'
  size={'width':390,'height':844} if mobile else {'width':1280,'height':800}
  reports={}
  for label,url in urls.items():
   ctx=browser.new_context(viewport=size,device_scale_factor=1,has_touch=mobile,is_mobile=mobile,reduced_motion='reduce' if mobile else 'no-preference',accept_downloads=True)
   p=ctx.new_page();p.set_default_timeout(90000);errs=[];external=[]
   p.on('pageerror',lambda e:errs.append(str(e)))
   p.route('**/*',lambda route:route.continue_() if route.request.url.startswith(url+'/') else (external.append(route.request.url),route.abort()))
   p.goto(url+'/simulation-lab/law-room.html')
   p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace ready'")
   def press(sel):
    if mobile:p.locator(sel).tap()
    else:p.locator(sel).focus();p.keyboard.press('Space')
   def at(d):p.wait_for_function("(d)=>document.querySelector('#dock').textContent===d",arg=d)
   def shot(stage):p.locator('#view').screenshot(path=out/f'{profile}-{label}-{stage}.png')
   renderer=p.locator('#view').evaluate("c=>{const gl=c.getContext('webgl2');const ext=gl.getExtension('WEBGL_debug_renderer_info');return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)}")
   press('#detail');p.wait_for_timeout(200);shot('archive-start');idle=timing(p)
   assert p.locator('#record').is_disabled() and p.locator('#review').is_disabled()
   press('#takeA');press('#toReview')
   p.wait_for_function("Number(document.querySelector('#position').textContent)<1.5 && document.querySelector('#dock').textContent==='in aisle'")
   press('#pause');pos=p.locator('#position').inner_text();p.wait_for_timeout(300)
   assert p.locator('#position').inner_text()==pos and p.locator('#review').is_disabled()
   shot('outbound-pause');press('#toReview');active=timing(p);at('review');shot('review-dock');press('#review');press('#toArchive');at('archive');press('#store');assert p.locator('#record').is_disabled()
   press('#takeB');press('#toReview');at('review');press('#review');press('#toArchive');at('archive');press('#store');press('#record');shot('archive-complete')
   with p.expect_download() as event:press('#export')
   log=json.loads(Path(event.value.path()).read_text());reports[label]=log
   assert log['recorded'] and log['trainingOnly'] and log['packets']=={'A':'returned','B':'returned'} and abs(log['distanceM']-20)<1e-8
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
   p.locator('#view').evaluate("c=>c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()")
   p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace unavailable'")
   assert p.locator('#export').is_disabled() and p.locator('#reset').is_disabled()
   assert not errs and not external,(errs,external)
   row={'label':label,'profile':profile,'browser':browser.version,'renderer':renderer,'resolution':size,'dpr':1,'idleRafMs':idle,'activeWindowRafMs':active,'samples':24,'localReport':log,'pause':True,'contextLossBlocked':True,'errors':len(errs),'external':len(external)}
   results.append(row);(out/'results.json').write_text(json.dumps(results,indent=2));print(json.dumps(row),flush=True);ctx.close()
  assert reports['parent']==reports['candidate'],reports
 ctx=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,reduced_motion='reduce')
 p=ctx.new_page()
 p.add_init_script("const old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return String(t).includes('webgl')?null:old.call(this,t,...a)}")
 p.goto(urls['candidate']+'/simulation-lab/law-room.html');p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace unavailable'")
 assert p.locator('#takeA').is_disabled() and p.locator('#record').is_disabled() and p.locator('#export').is_disabled()
 print('NO_WEBGL held as expected; PAIRED_REPORTS identical; HOST '+platform.platform(),flush=True);ctx.close();browser.close()
