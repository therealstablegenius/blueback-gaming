"""Paired local school preview browser check; no production writes."""
import json, os, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path(os.getenv('MARITIME_EVIDENCE','maritime-reserve/docs/engineering/evidence/maritime-duo-20261227'));out.mkdir(parents=True,exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
 def do_GET(self):
  self.path=self.path.replace('/simulation-lab/','/casino-floor/',1);super().do_GET()
 def log_message(self,*args):pass
def server(directory):
 s=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=directory));threading.Thread(target=s.serve_forever,daemon=True).start();return f'http://127.0.0.1:{s.server_port}'
base=server('harbor-base/dist-school-preview');candidate=server('maritime-reserve/dist-school-preview')
def timing(page):
 return page.evaluate("""() => new Promise(resolve=>{const a=[];let prev,skip=12;function f(t){if(skip-->0){requestAnimationFrame(f);return}if(prev!==undefined)a.push(t-prev);prev=t;if(a.length<60)requestAnimationFrame(f);else{a.sort((x,y)=>x-y);resolve([.5,.95,.99].map(q=>+a[Math.ceil(q*a.length)-1].toFixed(1)))}}requestAnimationFrame(f)})""")
def shot(page,name):
 page.evaluate('scrollTo(0,0)');page.screenshot(path=out/(name+'.jpg'),quality=80)
results=[]
with sync_playwright() as w:
 browser=w.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE') or None,headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for mobile in (False,True):
  name='mobile-reduced-motion' if mobile else 'desktop'; size={'width':390,'height':844} if mobile else {'width':1280,'height':800}
  ctx=browser.new_context(viewport=size,device_scale_factor=1,has_touch=mobile,is_mobile=mobile,reduced_motion='reduce' if mobile else 'no-preference',accept_downloads=True)
  page=ctx.new_page();page.set_default_timeout(90000);errors=[];external=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('request',lambda r:external.append(r.url) if not r.url.startswith((base,candidate)) else None)
  page.goto(base+'/simulation-lab/');page.get_by_text('Cruise and cargo bridge',exact=True).click();page.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace ready'")
  assert 'practice3d.html?lab=maritime-duo' in page.url
  a=timing(page);shot(page,name+'-baseline')
  page.goto(candidate+'/simulation-lab/');page.get_by_text('Cruise and cargo bridge',exact=True).click();page.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace ready'")
  assert 'maritime-duo.html' in page.url
  b=timing(page);shot(page,name+'-candidate')
  cdp=ctx.new_cdp_session(page) if mobile else None
  def hold(label,key,condition):
   if mobile:
    btn=page.locator(f'[data-input="{label}"]');btn.scroll_into_view_if_needed();bb=btn.bounding_box();px=bb['x']+bb['width']/2;py=bb['y']+bb['height']/2
    cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':px,'y':py}]})
    try:page.wait_for_function(condition)
    finally:cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
   else:
    page.locator('#view').focus();page.keyboard.down(key)
    try:page.wait_for_function(condition)
    finally:page.keyboard.up(key)
  page.locator('#dock').click();assert 'align and stop' in page.locator('#feedback').inner_text()
  hold('back','s',"Number(document.querySelector('#contacts').textContent)>=1")
  assert 'Quay' in page.locator('#feedback').inner_text();page.locator('#reset').click()
  page.locator('#follow').click();shot(page,name+'-follow');page.locator('#overview').click()
  for ship in ['cargo','cruise']:
   if ship=='cruise':page.locator('[data-ship="cruise"]').click()
   hold('forward','w',"Number(document.querySelector('#distance').textContent)<1.2")
   hold('brake','Space',"Math.abs(Number(document.querySelector('#speed').textContent))<=0.10")
   page.locator('#dock').click()
   assert page.locator('#count').inner_text()==('1 / 2' if ship=='cargo' else '2 / 2'),page.locator('#feedback').inner_text()
  shot(page,name+'-berthed')
  with page.expect_download() as event:page.locator('#export').click()
  log=json.loads(Path(event.value.path()).read_text());assert log['trainingOnly'] and log['completed'] and log['contacts']==0 and all(v['docked'] for v in log['ships'].values())
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  renderer=page.locator('#view').evaluate("c=>{const gl=c.getContext('webgl2');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}")
  assert not errors and not external,(errors,external)
  row={'profile':name,'browser':browser.version,'viewport':size,'dpr':1,'renderer':renderer,'baselineRafMs':a,'candidateRafMs':b,'sampleCount':60,'completed':True,'blockedQuayBeforeReset':True,'log':log,'errors':errors,'external':external}
  results.append(row);(out/'browser-results.json').write_text(json.dumps(results,indent=2));print(row,flush=True);ctx.close()
 browser.close()
