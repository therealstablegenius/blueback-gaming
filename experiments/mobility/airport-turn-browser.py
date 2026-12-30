"""Development-only local renderer check: python experiments/mobility/airport-turn-browser.py."""
import os,json,threading
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
out=Path('evidence');out.mkdir(exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
s=ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=s.serve_forever,daemon=True).start()
root=f'http://127.0.0.1:{s.server_port}'
url=root+'/experiments/mobility/airport-turn-view.html'
rows=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for mobile in (False,True):
  size={'width':390,'height':844} if mobile else {'width':1280,'height':800}
  ctx=b.new_context(viewport=size,device_scale_factor=1,is_mobile=mobile,has_touch=mobile,reduced_motion='reduce' if mobile else 'no-preference')
  page=ctx.new_page();errors=[];external=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('request',lambda r:external.append(r.url) if not r.url.startswith(root) else None)
  page.goto(url);page.wait_for_function("document.querySelector('#status').textContent==='3D synthetic geometry ready'")
  assert page.locator('#scene').get_attribute('data-draw-calls')
  if mobile:
   page.locator('#time').tap(position={'x':190,'y':20})
   assert float(page.locator('#time').input_value())>0
  else:
   page.locator('#time').focus();page.keyboard.press('End');assert page.locator('#phase').inner_text()=='HANGARED'
  maxres=0;checks=0;maxgap=0;mingap=0
  for turn in ['1','-1']:
   page.locator('#turn').select_option(turn)
   for slope in ['0','1']:
    page.locator('#slope').select_option(slope)
    for t in [0,6,12,27,42,46.5,51,61,64,67]:
     page.locator('#time').evaluate("(e,t)=>{e.value=t;e.dispatchEvent(new Event('input'))}",t)
     r=float(page.locator('#scene').get_attribute('data-contact-residual'));assert r<1e-5,(turn,slope,t,r)
     gap=float(page.locator('#scene').get_attribute('data-max-tire-gap'));min_gap=float(page.locator('#scene').get_attribute('data-min-tire-gap'))
     assert gap<=0.0045 and min_gap>=-1e-7,(gap,min_gap)
     maxgap=max(maxgap,gap);mingap=min(mingap,min_gap)
     maxres=max(maxres,r);checks+=1
  page.locator('#turn').select_option('1');page.locator('#slope').select_option('1')
  page.locator('#time').evaluate("(e)=>{e.value=46.5;e.dispatchEvent(new Event('input'))}")
  assert page.locator('#phase').inner_text()=='TAXI_TO_PARK'
  page.evaluate('scrollTo(0,0)');page.screenshot(path=out/('mobile-turn.jpg' if mobile else 'desktop-turn.jpg'),quality=72,full_page=True)
  page.locator('#camera').select_option('gear');page.evaluate('scrollTo(0,0)');page.screenshot(path=out/('mobile-gear.jpg' if mobile else 'desktop-gear.jpg'),quality=72,full_page=True)
  if mobile:page.locator('#reset').tap()
  else:page.locator('#reset').click()
  assert page.locator('#time').input_value()=='0'
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  gl=page.locator('#scene').evaluate("c=>{const gl=c.getContext('webgl2');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}")
  calls=int(page.locator('#scene').get_attribute('data-draw-calls'));triangles=int(page.locator('#scene').get_attribute('data-triangles'))
  page.locator('#scene').evaluate("c=>c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()")
  page.wait_for_function("document.querySelector('#status').textContent.startsWith('3D interrupted')")
  assert page.locator('#time').is_disabled() and page.locator('#turn').is_disabled()
  assert not errors and not external,(errors,external)
  rows.append({'viewport':size,'mobileEmulation':mobile,'reducedMotion':mobile,'renderer':gl,'browser':b.version,'dpr':1,'meshContactPoseSamples':checks,'wheelContactRays':checks*3,'maxContactMeshResidualM':maxres,'maxTirePolygonGapM':maxgap,'minTirePolygonGapM':mingap,'drawCalls':calls,'triangles':triangles,'contextLossBlockedControls':True,'pageErrors':errors,'externalRequests':external})
  print(rows[-1],flush=True);ctx.close()
 ctx=b.new_context(viewport={'width':390,'height':844},reduced_motion='reduce')
 page=ctx.new_page();page.add_init_script("const old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...args){return String(t).includes('webgl')?null:old.call(this,t,...args)}")
 page.goto(url);page.wait_for_function("document.querySelector('#status').textContent.startsWith('3D unavailable')");assert page.locator('#time').is_disabled();ctx.close();b.close()
(out/'browser-results.json').write_text(json.dumps({'profiles':rows,'noWebGLBlockedControls':True},indent=2))
