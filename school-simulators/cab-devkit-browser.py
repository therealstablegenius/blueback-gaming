"""Local WebGL, actual keyboard/touch, view switch and state-derived cab displays."""
import os,json,threading
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from playwright.sync_api import sync_playwright
root=Path.cwd();floor=root/'axiom0-casino/floor';out=Path(os.getenv('CAB_EVIDENCE','cab-evidence'));out.mkdir(exist_ok=True,parents=True)
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(floor)));threading.Thread(target=server.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{server.server_port}/'
def current(page,k):return page.locator('#scene').get_attribute('data-'+k)
def waitmirror(page):page.wait_for_function("Number(document.querySelector('#scene').dataset.mirrorFrames)>1",timeout=20000)
def hold(page,ctx,mobile,key,selector,ms,condition=None):
 if mobile:
  b=page.locator(selector);b.scroll_into_view_if_needed();r=b.bounding_box();cdp=ctx.new_cdp_session(page);cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':r['x']+r['width']/2,'y':r['y']+r['height']/2}]})
 else:page.locator('#scene').focus();page.keyboard.down(key)
 if condition:page.wait_for_function(condition,timeout=30000)
 else:page.wait_for_timeout(ms)
 if mobile:cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
 else:page.keyboard.up(key)
def capture(page,name):
 page.evaluate('scrollTo(0,0)');page.screenshot(path=str(out/name))
results=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],headless=True)
 for mobile in [False,True]:
  tag='mobile' if mobile else 'desktop';ctx=b.new_context(viewport={'width':390 if mobile else 1280,'height':844 if mobile else 800},device_scale_factor=1,is_mobile=mobile,has_touch=mobile,reduced_motion='reduce' if mobile else 'no-preference')
  pg=ctx.new_page();errs=[];external=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('request',lambda r:external.append(r.url) if not r.url.startswith(base) else None)
  pg.goto(base+'i70-cdl-corridor.html?origin=stl',wait_until='domcontentloaded');pg.wait_for_function("document.querySelector('#graphics').textContent==='3D renderer ready'")
  assert pg.locator('#unit option').count()==200
  # Three dispatch layouts are unchanged; test devkit on three-trailer road plus original view switch.
  for kind,n in [('single',1),('doubles',2),('triples',3)]:
   pg.locator('#rig').select_option(kind);pg.wait_for_function(f"document.querySelector('#scene').dataset.trailerCount==='{n}'")
  for check in ['tractor','couplings','rear']:pg.locator('[data-check="'+check+'"]').click()
  pg.locator('#advance').click();waitmirror(pg);assert pg.locator('#view').input_value()=='devkit';assert current(pg,'monitor-count')=='6';assert current(pg,'parts')=='6'
  start=float(current(pg,'telemetry-mph'));mirror0=int(current(pg,'mirror-frames'))
  hold(pg,ctx,mobile,'KeyW','[data-key=KeyW]',2300, f"Number(document.querySelector('#scene').dataset.telemetryMph)>{start+2}");pg.wait_for_timeout(400);end=float(current(pg,'telemetry-mph'));assert end>start+1,(start,end);assert int(current(pg,'mirror-frames'))>mirror0
  capture(pg,tag+'-stl-devkit.png')
  hold(pg,ctx,mobile,'KeyS','[data-key=KeyS]',1600, f"Number(document.querySelector('#scene').dataset.telemetryMph)<{end-0.5}");pg.wait_for_timeout(250);assert float(current(pg,'telemetry-mph'))<end
  pg.locator('#view').select_option('cab');capture(pg,tag+'-original-cab.png');pg.locator('#view').select_option('chase');capture(pg,tag+'-chase.png');pg.locator('#view').select_option('devkit');pg.locator('#reset-look').click()
  pg.locator('#pause').click();pg.wait_for_timeout(200);tick=current(pg,'ticks');pg.wait_for_timeout(400);assert tick==current(pg,'ticks')
  report={'profile':tag,'browser':b.version,'fleet':200,'trailers':3,'displays':6,'speedStartMph':start,'speedAfterThrottleMph':end,'mirrorFrames':int(current(pg,'mirror-frames')),'pauseFrozen':True,'originalCabAndChase':True,'renderer':pg.locator('#scene').evaluate("c=>{let g=c.getContext('webgl2'),e=g.getExtension('WEBGL_debug_renderer_info');return e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER)}"),'overflow':pg.evaluate('document.documentElement.scrollWidth>innerWidth+1')}
  assert not report['overflow']
  pg.goto(base+'cab-devkit/index.html',wait_until='domcontentloaded');waitmirror(pg);capture(pg,tag+'-standalone.png');before=float(current(pg,'telemetry-mph'));hold(pg,ctx,mobile,'KeyS','[data-key=s]',1600, f"Number(document.querySelector('#scene').dataset.telemetryMph)<{before-1}");pg.wait_for_timeout(200);after=float(current(pg,'telemetry-mph'));assert after<before
  if not mobile:
   c=pg.locator('#scene').bounding_box();pg.mouse.move(c['x']+c['width']*.50,c['y']+c['height']*.50);pg.mouse.down();pg.mouse.move(c['x']+c['width']*.63,c['y']+c['height']*.50,steps=8);pg.mouse.up();capture(pg,'desktop-look.png');pg.locator('#reset').click()
  report.update({'standaloneBraked':True,'errors':errs,'externalRequests':external});assert not errs and not external,report
  results.append(report);print(json.dumps(report),flush=True);ctx.close()
 b.close()
(out/'report.json').write_text(json.dumps(results,indent=2))
