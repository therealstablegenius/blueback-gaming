"""Local school preview only. Run from repository root; baseline dir is exact unmodified school preview."""
import json,os,threading
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path('docs/engineering/evidence/fixed-wing-sampled-20261228');out.mkdir(exist_ok=True,parents=True)
class Handler(SimpleHTTPRequestHandler):
 def do_GET(self):
  self.path=self.path.replace('/simulation-lab/','/casino-floor/',1);super().do_GET()
 def log_message(self,*args):pass
def server(d):
 s=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=d));threading.Thread(target=s.serve_forever,daemon=True).start();return f'http://127.0.0.1:{s.server_port}'
base=server(os.environ['BASELINE_PREVIEW']);cand=server('dist-school-preview')
def timing(p):
 return p.evaluate("""() => new Promise(resolve=>{const a=[];let prev,skip=12;function f(t){if(skip-->0){requestAnimationFrame(f);return}if(prev!==undefined)a.push(t-prev);prev=t;if(a.length<60)requestAnimationFrame(f);else{a.sort((x,y)=>x-y);resolve([.5,.95,.99].map(q=>+a[Math.ceil(q*a.length)-1].toFixed(1)))}}requestAnimationFrame(f)})""")
def shot(p,n):p.evaluate('scrollTo(0,0)');p.screenshot(path=out/(n+'.jpg'),quality=65,full_page=True)
res=[]
with sync_playwright() as w:
 browser=w.chromium.launch(executable_path=os.environ['CHROMIUM_EXECUTABLE'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for mobile in (False,True):
  name='mobile-reduced-motion' if mobile else 'desktop';size={'width':390,'height':844} if mobile else {'width':1280,'height':800}
  ctx=browser.new_context(viewport=size,device_scale_factor=1,has_touch=mobile,is_mobile=mobile,reduced_motion='reduce' if mobile else 'no-preference',accept_downloads=True)
  p=ctx.new_page();p.set_default_timeout(18000);errs=[];ext=[]
  p.on('pageerror',lambda e:errs.append(str(e)));p.on('request',lambda r:ext.append(r.url) if not r.url.startswith((base,cand)) else None)
  p.goto(base+'/simulation-lab/flight-workshop.html');p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace ready'")
  p.locator('#camera').select_option('cockpit');a=timing(p);shot(p,name+'-baseline')
  p.goto(cand+'/simulation-lab/flight-workshop.html');p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace ready'");assert 'flight-workshop.html' in p.url
  b=timing(p);shot(p,name+'-candidate')
  def press(id):
   if mobile:p.locator(id).tap()
   else:p.locator(id).click()
  def hold(code):
   if mobile:
    el=p.locator('[data-key='+code+']');el.scroll_into_view_if_needed();box=el.bounding_box();x=box['x']+box['width']/2;y=box['y']+box['height']/2
    cdp=ctx.new_cdp_session(p);cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]});p.wait_for_timeout(800);cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});cdp.detach()
   else:
    p.locator('#view').focus();p.keyboard.down(code);p.wait_for_timeout(800);p.keyboard.up(code)
  assert p.locator('#export').is_disabled()
  press('#start');p.wait_for_function("Number(document.querySelector('#ticks').textContent)>3")
  hold('KeyS');hold('KeyD');assert p.locator('#truth').inner_text()!='0° / 0°'
  press('#freeze');frozen=p.locator('#display').inner_text();sample=p.locator('#sample-tick').inner_text();delivered=p.locator('#delivery-tick').inner_text();hold('KeyW');hold('KeyA');assert p.locator('#display').inner_text()==frozen and p.locator('#truth').inner_text()!=frozen
  assert p.locator('#sample-tick').inner_text()==sample and p.locator('#delivery-tick').inner_text()==delivered
  p.wait_for_function("document.querySelector('#fault').textContent.includes('SIMULATED STALE')")
  shot(p,name+'-fault');press('#restore');p.wait_for_function("document.querySelector('#fault').textContent.includes('Sampled attitude')");assert int(p.locator('#sample-tick').inner_text())>int(sample)
  p.locator('#camera').select_option('chase');shot(p,name+'-exterior');p.locator('#camera').select_option('cockpit')
  active=timing(p);press('#pause');ticks=p.locator('#ticks').inner_text();age=p.locator('#sample-age').inner_text();p.wait_for_timeout(300);assert p.locator('#ticks').inner_text()==ticks and p.locator('#sample-age').inner_text()==age
  with p.expect_download() as e:press('#export')
  log=json.loads(Path(e.value.path()).read_text());assert log['tick']==int(ticks) and log['source']=='synthetic' and log['mode']=='paused' and log['tickHz']==60
  assert log['instrument']['sequence']>0 and log['instrument']['deliveryTick']-log['instrument']['measurementTick']==3 and log['instrument']['ageTicks']<=7 and log['instrument']['status']=='sampled'
  assert log['eventHistoryComplete'] and log['traceDropped']==0
  assert {'start','display-freeze','display-restore','pause'}.issubset({ev['kind'] for ev in log['events']});assert len([ev for ev in log['events'] if ev['kind']=='input' and any(ev.get(i,0) for i in ['pitch','roll'])])>=4
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  renderer=p.locator('#view').evaluate("c=>{const gl=c.getContext('webgl2');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}")
  p.locator('#view').evaluate("c=>c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()")
  p.wait_for_function("document.querySelector('#graphics').textContent.startsWith('3D unavailable')");assert p.locator('#export').is_disabled() and p.locator('#resume').is_disabled()
  assert not errs and not ext,(errs,ext)
  row={'profile':name,'browser':browser.version,'viewport':size,'renderer':renderer,'dpr':1,'baselineIdleRafMs':a,'candidateIdleRafMs':b,'sampleCount':60,'activeRafMs':active,'actualWebGL':True,'heldControls':'CDP real touch event' if mobile else 'keyboard','faultIsolation':True,'pauseVerified':True,'contextLossBlockedExport':True,'record':log,'errors':errs,'external':ext}
  res.append(row);(out/'browser-results.json').write_text(json.dumps(res,indent=2));print(name,a,b,active,'PASS',flush=True);ctx.close()
 ctx=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,reduced_motion='reduce')
 p=ctx.new_page();p.add_init_script("const old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...args){return String(t).includes('webgl')?null:old.call(this,t,...args)}")
 p.goto(cand+'/simulation-lab/flight-workshop.html');p.wait_for_function("document.querySelector('#graphics').textContent.startsWith('3D unavailable')");assert p.locator('#start').is_disabled() and p.locator('#export').is_disabled();shot(p,'mobile-no-webgl');print('No WebGL: controls/export disabled',flush=True);ctx.close();browser.close()
