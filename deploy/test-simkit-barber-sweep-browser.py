"""Local Chromium SwiftShader tests; no production requests."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from functools import partial
import os,json,threading,time
root=Path(os.environ.get('SIMKIT_FIXTURE','dist-casino/casino-floor')).resolve()
out=Path(os.environ.get('SIMKIT_EVIDENCE','barber-sweep-evidence'));out.mkdir(parents=True,exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
http=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(root)))
threading.Thread(target=http.serve_forever,daemon=True).start()
results=[]
with sync_playwright() as p:
 opts=dict(headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 if os.environ.get('CHROMIUM_EXECUTABLE'):opts['executable_path']=os.environ['CHROMIUM_EXECUTABLE']
 b=p.chromium.launch(**opts);url=f'http://127.0.0.1:{http.server_port}/kc3d/simkit-barber-sweep.html'
 for profile,size,touch,reduce in [('desktop',dict(width=1280,height=800),False,'no-preference'),('mobile',dict(width=390,height=844),True,'reduce')]:
  page=b.new_page(viewport=size,has_touch=touch,is_mobile=touch,device_scale_factor=1,reduced_motion=reduce)
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
  start=time.monotonic();page.goto(url);page.get_by_text('3D · event-driven',exact=True).wait_for(timeout=30000)
  stats=page.evaluate("""()=>{const c=document.querySelector('#view'),g=c.getContext('webgl2'),e=g.getExtension('WEBGL_debug_renderer_info');return {renderer:e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER),buffer:[c.width,c.height],draws:+c.dataset.drawCalls,triangles:+c.dataset.triangles,instances:+c.dataset.instances,scroll:document.documentElement.scrollWidth,width:innerWidth}}""")
  ready=round((time.monotonic()-start)*1000)
  assert stats['scroll']<=stats['width'] and stats['triangles']>1000,stats
  def act(s):
   e=page.locator(s)
   if touch:e.tap()
   else:e.focus();e.press('Enter')
  assert page.locator('#power').is_disabled()
  page.screenshot(path=str(out/f'{profile}-initial.png'),full_page=True)
  act('#prepare');act('#zones button:nth-child(2)');page.locator('#grade').select_option('1');act('#power')
  page.locator('#position').focus();page.locator('#position').press('End');assert '0/12 matching' in page.locator('#coverage').inner_text()
  page.locator('#position').press('Home')
  start=time.monotonic()
  for _ in range(20):act('#right-step')
  duration=round((time.monotonic()-start)*1000)
  assert '12/12 matching' in page.locator('#coverage').inner_text()
  assert '24/60 matching' in page.locator('#totals').inner_text()
  if touch:page.screenshot(path=str(out/'mobile-in-operation.png'))
  page.evaluate('scrollTo(0,0)');page.wait_for_timeout(100)
  page.screenshot(path=str(out/f'{profile}-result.png'),full_page=True)
  before=int(page.locator('#view').get_attribute('data-frames'));page.wait_for_timeout(500)
  after=int(page.locator('#view').get_attribute('data-frames'));assert after==before,(before,after)
  assert page.evaluate("""()=>{const e=document.querySelector('#view').getContext('webgl2').getExtension('WEBGL_lose_context');if(!e)return false;window.testContext=e;e.loseContext();return true}""")
  page.get_by_text('3D interrupted',exact=True).wait_for();assert page.locator('#power').is_disabled()
  page.evaluate('window.testContext.restoreContext()');page.get_by_text('3D restored · event-driven',exact=True).wait_for(timeout=20000)
  assert '12/12 matching' in page.locator('#coverage').inner_text() and page.locator('#power').get_attribute('aria-pressed')=='false'
  act('#zones button:nth-child(1)');act('#power')
  for _ in range(20):act('#right-step')
  assert '12 too short' in page.locator('#coverage').inner_text()
  act('#reset');assert page.locator('#power').is_disabled() and '12/60 matching' in page.locator('#totals').inner_text()
  unexpected=[e for e in errors if 'context lost' not in e.lower() and 'CONTEXT_LOST_WEBGL' not in e and '404' not in e]
  assert not unexpected,unexpected
  results.append(dict(profile=profile,resolution=size,ready_ms=ready,**stats,step_batch_ms=duration,idle_frames=after-before,reduced_motion=reduce,checks='keyboard/touch, prep lock, reposition without cut, 12-segment contact, zone independence, overtrim, reset, context restoration, no overflow'));page.close()
 page=b.new_page(viewport=dict(width=390,height=844))
 page.add_init_script("const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){if(t.includes('webgl'))return null;return get.call(this,t,...a)}")
 page.goto(url);page.get_by_text('Written exercise · no WebGL',exact=True).wait_for()
 page.locator('#prepare').click();page.locator('#power').click()
 for _ in range(20):page.locator('#right-step').click()
 assert '12/12 matching' in page.locator('#coverage').inner_text()
 page.evaluate('scrollTo(0,0)');page.wait_for_timeout(100)
 page.screenshot(path=str(out/'written-fallback.png'),full_page=True)
 results.append(dict(profile='no-webgl',checks='written segment contact works'))
 b.close()
http.shutdown();(out/'report.json').write_text(json.dumps(results,indent=2));print(json.dumps(results,indent=2))
