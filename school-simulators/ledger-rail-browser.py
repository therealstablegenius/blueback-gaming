"""Compare exact parent replica room and original supported rail mesh. No external requests."""
import json,os,threading
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path('ledger-rail-evidence');out.mkdir(exist_ok=True,parents=True)
class Handler(SimpleHTTPRequestHandler):
 def do_GET(self):
  self.path=self.path.replace('/simulation-lab/','/casino-floor/',1);super().do_GET()
 def log_message(self,*args):pass
def server(d):
 s=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=d));threading.Thread(target=s.serve_forever,daemon=True).start();return f'http://127.0.0.1:{s.server_port}'
base=server('ledger-parent/dist-school-preview');cand=server('dist-school-preview')
def timing(p):
 return p.evaluate("""() => new Promise(resolve=>{const a=[];let prev,skip=12;function f(t){if(skip-->0){requestAnimationFrame(f);return}if(prev!==undefined)a.push(t-prev);prev=t;if(a.length<60)requestAnimationFrame(f);else{a.sort((x,y)=>x-y);resolve([.5,.95,.99].map(q=>+a[Math.ceil(q*a.length)-1].toFixed(1)))}}requestAnimationFrame(f)})""")
def shot(p,n):p.evaluate('scrollTo(0,0)');p.screenshot(path=out/(n+'.jpg'),quality=70,full_page=True)
res=[]
with sync_playwright() as w:
 browser=w.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for variant,origin in [('parent',base),('candidate',cand)]:
  for mobile in (False,True):
   profile='mobile-reduced-motion' if mobile else 'desktop';name=variant+'-'+profile;size={'width':390,'height':844} if mobile else {'width':1280,'height':800}
   ctx=browser.new_context(viewport=size,device_scale_factor=1,has_touch=mobile,is_mobile=mobile,reduced_motion='reduce' if mobile else 'no-preference',accept_downloads=True,service_workers='block')
   ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin+'/') else r.abort())
   p=ctx.new_page();p.set_default_timeout(60000);errs=[];ext=[]
   p.on('pageerror',lambda e:errs.append(str(e)));p.on('request',lambda r:ext.append(r.url) if not r.url.startswith(origin+'/') else None)
   p.goto(origin+'/simulation-lab/');p.get_by_text('Blockchain and ledger',exact=True).click();p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace ready'");assert 'ledger-room.html' in p.url
   idle=timing(p);shot(p,name+'-initial')
   assert p.locator('#activeScenario').inner_text()=='Loaded: Altered longer replica'
   p.locator('#scenario').select_option('tie')
   assert p.locator('#activeScenario').inner_text()=='Loaded: Altered longer replica'
   p.locator('#scenario').select_option('tampered')
   def press(id):
    if mobile:p.locator(id).tap()
    else:p.locator(id).focus();p.keyboard.press('Space')
   def mesh(x,y,z):
    xy=p.locator('#view').evaluate("""async (c,pos)=>{const T=await import('./three.module.js');const w=c.clientWidth,h=c.clientHeight,k=Math.max(1,1.18/(w/h)),cam=new T.PerspectiveCamera(41,w/h,.1,60);cam.position.set(.10,3.9*k,-7.1*k);cam.lookAt(0,1.16,-.15);cam.updateMatrixWorld(true);const point=new T.Vector3(...pos).project(cam);return {x:(point.x+1)*w/2,y:(1-point.y)*h/2}}""",[x,y,z])
    if mobile:p.locator('#view').tap(position=xy)
    else:p.locator('#view').click(position=xy)
   def dock(id):
    p.wait_for_function(f"document.querySelector('#rail{id}').textContent==='100%'")
    p.wait_for_function(f"document.querySelector('#state{id}').textContent.startsWith('DOCKED')")
   assert p.locator('#audit').is_disabled() and p.locator('#record').is_disabled() and p.locator('#export').is_disabled()
   mesh(2.15,1.29,.12);p.wait_for_function("document.querySelector('#stateA').textContent==='IN TRANSIT'")
   if not mobile:
    assert p.locator('#transferB').is_disabled();press('#pause');assert p.locator('#stateA').inner_text()=='PAUSED';paused=p.locator('#ticks').inner_text();p.wait_for_timeout(350);assert p.locator('#ticks').inner_text()==paused;press('#resume')
   dock('A');assert p.locator('#audit').is_disabled();mesh(-2.15,1.29,.12)
   p.wait_for_function("document.querySelector('#stateB').textContent==='IN TRANSIT'")
   active=p.evaluate("""() => new Promise(resolve=>{const a=[];let prev;function f(t){if(document.querySelector('#stateB').textContent!=='IN TRANSIT'||a.length>=60){a.sort((x,y)=>x-y);resolve({n:a.length,percentiles:a.length?[.5,.95,.99].map(q=>+a[Math.ceil(q*a.length)-1].toFixed(1)):[]});return}if(prev!==undefined)a.push(t-prev);prev=t;requestAnimationFrame(f)}requestAnimationFrame(f)})""")
   dock('B');assert p.locator('#ticks').inner_text()=='228'
   mesh(.79,1.04,-1.81);p.wait_for_function("document.querySelector('#stateB').textContent==='INVALID'")
   assert p.locator('#decision').inner_text()=='Replica A';assert p.locator('#record').is_disabled() and p.locator('#export').is_disabled()
   assert p.locator('#balanceB').inner_text().startswith('No verified balance')
   shot(p,name+'-fault')
   press('#quarantine');assert p.locator('#stateB').inner_text()=='QUARANTINED';press('#restore');assert p.locator('#record').is_disabled()
   press('#audit');p.wait_for_function("document.querySelector('#stateB').textContent==='VALID'");assert p.locator('#decision').inner_text()=='Replica B'
   press('#record');assert p.locator('#export').is_enabled()
   # The pending dropdown must not relabel the recorded room or export.
   p.locator('#scenario').select_option('tie')
   assert p.locator('#activeScenario').inner_text()=='Loaded: Altered longer replica'
   with p.expect_download() as e:press('#export')
   log=json.loads(Path(e.value.path()).read_text());assert log['scenario']=='tampered' and log['trainingOnly'] and log['synthetic'] and log['ticks']==228 and log['initialAudit']['winner']=='A' and log['finalAudit']['winner']=='B' and log['restored']
   shot(p,name+'-verified');assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
   # Exercise the equal-height hold in the actual desktop browser.
   if not mobile:
    p.locator('#scenario').select_option('tie');press('#reset');p.wait_for_function("document.querySelector('#stateA').textContent.startsWith('AT RACK')");assert p.locator('#activeScenario').inner_text()=='Loaded: Equal-height tie'
    press('#transferA');dock('A');press('#transferB');dock('B');press('#audit');p.wait_for_function("document.querySelector('#decision').textContent==='Hold tie'");press('#record');assert p.locator('#export').is_enabled();shot(p,name+'-tie')
   renderer=p.locator('#view').evaluate("c=>{const gl=c.getContext('webgl2');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}")
   p.locator('#view').evaluate("c=>c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()");p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace unavailable'");assert p.locator('#export').is_disabled() and p.locator('#reset').is_disabled()
   assert not errs and not ext,(errs,ext)
   row={'variant':variant,'profile':profile,'browser':browser.version,'viewport':size,'renderer':renderer,'dpr':1,'idleRafMs':idle,'sampleCount':60,'activeTransferRafMs':active,'actualWebGL':True,'raycastCartridgesAndVerify':True,'pauseVerified':not mobile,'tieHoldVerified':not mobile,'contextLossBlockedExport':True,'record':log,'errors':errs,'external':ext}
   res.append(row);(out/'browser-results.json').write_text(json.dumps(res,indent=2));print(json.dumps(row),flush=True);ctx.close()
 for profile in ('desktop','mobile-reduced-motion'):
  old,new=[r['record'] for r in res if r['profile']==profile]
  for k in ['scenario','ticks','initialAudit','finalAudit','restored','model','trainingOnly','synthetic']:
   assert old[k]==new[k],(profile,k)
 ctx=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,reduced_motion='reduce',service_workers='block')
 ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(cand+'/') else r.abort())
 p=ctx.new_page();p.add_init_script("const old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...args){return String(t).includes('webgl')?null:old.call(this,t,...args)}")
 p.goto(cand+'/simulation-lab/ledger-room.html');p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace unavailable'");assert p.locator('#transferA').is_disabled() and p.locator('#export').is_disabled();shot(p,'mobile-no-webgl');print('No WebGL: controls/export disabled',flush=True);ctx.close()
 ctx=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,service_workers='block')
 ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(cand+'/') else r.abort())
 p=ctx.new_page();p.add_init_script("Object.defineProperty(window.crypto,'subtle',{value:undefined})")
 p.goto(cand+'/simulation-lab/ledger-room.html');p.wait_for_function("document.querySelector('#graphics').textContent==='SHA-256 workspace unavailable'");assert p.locator('#transferA').is_disabled() and p.locator('#export').is_disabled();shot(p,'mobile-no-sha256');print('No SHA-256: transfer/export disabled',flush=True);ctx.close();browser.close()
