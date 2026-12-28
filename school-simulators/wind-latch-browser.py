"""Paired exact parent and candidate school previews; actual inputs, no live writes."""
import json, os, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path(os.getenv('WIND_LATCH_EVIDENCE','docs/engineering/evidence/wind-latch-20261228'));out.mkdir(parents=True,exist_ok=True)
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
def shot(p,n):
 p.evaluate('scrollTo(0,0)');p.screenshot(path=out/(n+'.jpg'),quality=76,full_page=True)
def export(p):
 with p.expect_download() as event:p.locator('#export').click()
 return json.loads(Path(event.value.path()).read_text())
with sync_playwright() as w:
 browser=w.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE') or None,headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for mobile in (False,True):
  name='mobile-reduced-motion' if mobile else 'desktop';size={'width':390,'height':844} if mobile else {'width':1280,'height':800}
  ctx=browser.new_context(viewport=size,device_scale_factor=1,has_touch=mobile,is_mobile=mobile,reduced_motion='reduce' if mobile else 'no-preference',accept_downloads=True)
  p=ctx.new_page();p.set_default_timeout(90000);errs=[];ext=[]
  p.on('pageerror',lambda e:errs.append(str(e)));p.on('request',lambda r:ext.append(r.url) if not r.url.startswith((base,cand)) else None)
  rows=[]
  for label,origin in [('parent',base),('candidate',cand)]:
   p.goto(origin+'/simulation-lab/');p.get_by_text('Wind turbine safety',exact=True).click();p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace ready'")
   assert p.url.endswith('/wind-room.html')
   idle=timing(p)
   assert p.locator('#record').is_disabled()
   p.locator('#fault').click();assert p.locator('#record').is_disabled() and p.locator('#load').is_disabled();p.locator('#reset').click()
   if mobile:
    slider=p.locator('#wind');slider.scroll_into_view_if_needed();bb=slider.bounding_box();p.touchscreen.tap(bb['x']+bb['width']-8,bb['y']+bb['height']/2)
    p.locator('#load').tap()
   else:
    p.locator('#wind').focus();p.keyboard.press('End');p.locator('#load').focus();p.keyboard.press('Space')
   assert int(p.locator('#windValue').inner_text())>=6
   p.wait_for_function("Number(document.querySelector('#energy').textContent)>=15");active=timing(p)
   p.locator('#detail').click();shot(p,name+'-'+label+'-powered');p.locator('#overview').click()
   if mobile:p.locator('#fault').tap()
   else:p.locator('#fault').focus();p.keyboard.press('Space')
   assert p.locator('#wind').is_disabled() and p.locator('#record').is_disabled()
   p.wait_for_function("!document.querySelector('#record').disabled")
   if mobile:p.locator('#record').tap()
   else:p.locator('#record').focus();p.keyboard.press('Space')
   assert 'exercise complete' in p.locator('#objective').inner_text()
   shot(p,name+'-'+label+'-held');log=export(p)
   assert log['trainingOnly'] and log['complete'] and log['energyJ']>=15 and abs(log['balanceResidualJ'])<1e-7
   if label=='parent':
    assert 0<log['omegaRadPerSec']<=.05 and log['kineticJ']>0,log
   else:
    assert log['omegaRadPerSec']==log['kineticJ']==0 and log['latched'] and log['latchDissipationJ']>0 and log['holdDissipationJ']>0
    assert float(p.locator('#rpm').inner_text())==float(p.locator('#kinetic').inner_text())==0
    assert p.locator('#holdState').inner_text()=='Latched at rest'
    assert abs(float(p.locator('#latchLoss').inner_text())-log['latchDissipationJ'])<=.000051
    p.wait_for_timeout(180);assert export(p)==log
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
   renderer=p.locator('#view').evaluate("c=>{const gl=c.getContext('webgl2');return {name:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),width:c.width,height:c.height}}")
   row={'variant':label,'profile':name,'browser':browser.version,'viewport':size,'renderer':renderer,'dpr':1,'idleRafMs':idle,'activeRafMs':active,'sampleCount':60,'log':log,'errors':errs[:],'external':ext[:]}
   print(json.dumps(row),flush=True);rows.append(row)
  p.locator('#view').evaluate("c=>c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()")
  p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace unavailable'");assert p.locator('#export').is_disabled() and p.locator('#record').is_disabled()
  p.reload();p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace ready'");assert p.locator('#record').is_disabled()
  assert not errs and not ext,(errs,ext);print(name+' context loss disables export and credit; reload resets',flush=True);ctx.close()
 ctx=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,reduced_motion='reduce')
 p=ctx.new_page();p.add_init_script("const old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...args){return String(t).includes('webgl')?null:old.call(this,t,...args)}")
 p.goto(cand+'/simulation-lab/wind-room.html');p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace unavailable'");assert p.locator('#wind').is_disabled() and p.locator('#record').is_disabled() and p.locator('#export').is_disabled();print('No WebGL: controls/record/export disabled',flush=True)
 ctx.close();browser.close()
