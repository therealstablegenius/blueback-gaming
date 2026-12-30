"""Local Chromium SwiftShader replay tests; no production activity."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
import os,json,threading,time
root=Path(os.environ.get('SIMKIT_FIXTURE','dist-casino/casino-floor')).resolve()
out=Path(os.environ.get('SIMKIT_EVIDENCE','atc-replay-evidence'));out.mkdir(parents=True,exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
http=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(root)))
threading.Thread(target=http.serve_forever,daemon=True).start()
results=[]
with sync_playwright() as p:
 opts=dict(headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 if os.environ.get('CHROMIUM_EXECUTABLE'):opts['executable_path']=os.environ['CHROMIUM_EXECUTABLE']
 b=p.chromium.launch(**opts)
 url=f'http://127.0.0.1:{http.server_port}/kc3d/simkit-atc-replay.html'
 for profile,size,touch,reduce in [('desktop',dict(width=1280,height=800),False,'no-preference'),('mobile',dict(width=390,height=844),True,'reduce')]:
  page=b.new_page(viewport=size,has_touch=touch,is_mobile=touch,device_scale_factor=1,reduced_motion=reduce)
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
  start=time.monotonic();page.goto(url);page.get_by_text('3D ready',exact=True).wait_for(timeout=30000)
  stats=page.evaluate("""()=>{const c=document.querySelector('#board'),g=c.getContext('webgl2'),e=g.getExtension('WEBGL_debug_renderer_info');return {renderer:e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER),buffer:[c.width,c.height],draws:+c.dataset.drawCalls,triangles:+c.dataset.triangles,scroll:document.documentElement.scrollWidth,width:innerWidth}}""")
  ready=round((time.monotonic()-start)*1000)
  assert stats['scroll']<=stats['width'] and stats['triangles']>1000,stats
  def act(s):
   e=page.locator(s)
   if touch:e.tap()
   else:e.focus();e.press('Enter')
  page.screenshot(path=str(out/f'{profile}-overview.png'),full_page=True)
  page.locator('#scenario').select_option('gap')
  act('#next');act('#next')
  assert 'Azure: no record' in page.locator('#evidence').inner_text()
  assert page.locator('#board').get_attribute('data-visible-markers')=='1'
  act('[data-answer="missing"]');assert 'recorded locally' in page.locator('#record-note').inner_text()
  page.screenshot(path=str(out/f'{profile}-gap.png'),full_page=True)
  page.locator('#view').select_option('overview')
  assert page.locator('#board').get_attribute('data-camera-view')=='overview'
  act('#next');assert page.locator('#board').get_attribute('data-visible-markers')=='1'
  act('#prev');assert page.locator('[data-answer="missing"]').get_attribute('aria-pressed')=='true'
  page.locator('#scenario').select_option('conflict')
  page.locator('#seek').focus();page.locator('#seek').press('Home')
  for _ in range(3):page.locator('#seek').press('ArrowRight')
  assert 'Evidence disagrees' in page.locator('#evidence').inner_text()
  if reduce=='reduce':assert page.locator('#play').is_disabled()
  else:
   act('#play');page.wait_for_function("document.querySelector('#seek').value==='4'",timeout=15000)
   act('#play');assert page.locator('#play').inner_text()=='Play replay'
   act('#play');page.wait_for_function("document.querySelector('#play').textContent==='Replay'",timeout=20000)
  before=int(page.locator('#board').get_attribute('data-frames'));page.wait_for_timeout(500)
  after=int(page.locator('#board').get_attribute('data-frames'));assert after==before,(before,after)
  assert page.evaluate("""()=>{const e=document.querySelector('#board').getContext('webgl2').getExtension('WEBGL_lose_context');if(!e)return false;window.testContext=e;e.loseContext();return true}""")
  page.get_by_text('Written mode · graphics interrupted').wait_for();page.locator('#scenario').select_option('gap');act('#next');act('#next')
  assert 'Azure: no record' in page.locator('#evidence').inner_text()
  page.evaluate('window.testContext.restoreContext()');page.get_by_text('3D ready',exact=True).wait_for(timeout=20000)
  assert page.locator('#board').get_attribute('data-visible-markers')=='1'
  act('#reset');assert page.locator('#step-label').inner_text()=='1 / 7'
  unexpected=[e for e in errors if 'context lost' not in e.lower() and 'CONTEXT_LOST_WEBGL' not in e]
  assert not unexpected,unexpected
  results.append(dict(profile=profile,resolution=size,ready_ms=ready,**stats,idle_frames=after-before,reduced_motion=reduce,checks='keyboard/touch, replay end/pause or reduced motion, record gap, note discrepancy, view change, local reset, context recovery, no overflow or unexpected errors'));page.close()
 page=b.new_page(viewport=dict(width=390,height=844))
 page.add_init_script("const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){if(t.includes('webgl'))return null;return get.call(this,t,...a)}")
 page.goto(url);page.get_by_text('Written mode · 3D unavailable').wait_for();page.locator('#scenario').select_option('gap');page.locator('#next').click();page.locator('#next').click()
 assert 'Azure: no record' in page.locator('#evidence').inner_text() and page.locator('#play').is_disabled() and page.locator('#view').is_disabled()
 page.screenshot(path=str(out/'written-fallback.png'),full_page=True)
 results.append(dict(profile='no-webgl',checks='written replay works, no movement'))
 b.close()
http.shutdown();(out/'report.json').write_text(json.dumps(results,indent=2));print(json.dumps(results,indent=2))
