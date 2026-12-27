"""Read-only localhost candidate browser checks. Run from repository root with Python Playwright.
Use CHROMIUM_EXECUTABLE or installed Playwright Chromium; no production requests."""
import json, os, threading, sys
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
root=Path.cwd()
floor=root/'axiom0-casino/floor'
out=Path(os.getenv("CORRIDOR_EVIDENCE","corridor-evidence"));out.mkdir(exist_ok=True,parents=True)
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(floor)))
threading.Thread(target=server.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{server.server_port}/i70-cdl-corridor.html'
results=[]
def snapshot(page,name): page.evaluate('scrollTo(0,0)');page.screenshot(path=str(out/name))
def ready(page):page.wait_for_function("document.querySelector('#graphics').textContent==='3D renderer ready' && Number(document.querySelector('#scene').dataset.drawCalls)>0",timeout=20000)
def hold(page,ctx,key,selector,mobile,ms):
 if mobile:
  b=page.locator(selector);b.scroll_into_view_if_needed();r=b.bounding_box();cdp=ctx.new_cdp_session(page);cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':r['x']+r['width']/2,'y':r['y']+r['height']/2}]})
 else:page.locator('#scene').focus();page.keyboard.down(key)
 page.wait_for_timeout(ms)
 if mobile:cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
 else:page.keyboard.up(key)
def timing(page):
 samples=page.evaluate("""()=>new Promise(resolve=>{let a=[],prev=performance.now(),start=prev;function f(n){a.push(n-prev);prev=n;if(n-start<1800)requestAnimationFrame(f);else resolve(a.slice(1));}requestAnimationFrame(f)})""")
 return {'samples':len(samples),'rAFms':{k:round(sorted(samples)[int((len(samples)-1)*v)],2) for k,v in [('p50',.5),('p95',.95),('p99',.99)]},'renderer':page.locator('#scene').evaluate("""c=>{let gl=c.getContext('webgl2'),e=gl.getExtension('WEBGL_debug_renderer_info');return e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)}""")}
with sync_playwright() as p:
 exe=os.getenv('CHROMIUM_EXECUTABLE')
 args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']
 b=p.chromium.launch(executable_path=exe,args=args,headless=True) if exe else p.chromium.launch(args=args,headless=True)
 for mobile in [False,True]:
  profile='mobile' if mobile else 'desktop';ctx=b.new_context(viewport={'width':390 if mobile else 1280,'height':844 if mobile else 800},device_scale_factor=1,is_mobile=mobile,has_touch=mobile,reduced_motion='reduce' if mobile else 'no-preference',accept_downloads=True)
  page=ctx.new_page();errors=[];requests=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:requests.append(r.url) if not r.url.startswith(url.rsplit('/',1)[0]) else None)
  result={'profile':profile,'browser':b.version}
  try:
   page.goto(url,wait_until='domcontentloaded');ready(page)
   result['initialStlFleet']=int(page.locator('#scene').get_attribute('data-fleet'));result['initialParked']=int(page.locator('#scene').get_attribute('data-parked'));result['fleetOptions']=page.locator('#unit option').count();result['campusDrawCalls']=page.locator('#scene').get_attribute('data-draw-calls');result['campusTriangles']=page.locator('#scene').get_attribute('data-triangles')
   snapshot(page,f'{profile}-stl-campus.png')
   page.locator('#terminal-view').click();page.wait_for_timeout(250);snapshot(page,f'{profile}-stl-terminal.png');result['terminalView']=page.locator('#terminal-view').inner_text()=='View full fleet';page.locator('#terminal-view').click()
   configs=[]
   for kind,n in [('single',1),('doubles',2),('triples',3)]:
    page.locator('#rig').select_option(kind)
    page.wait_for_function(f"document.querySelector('#scene').dataset.trailerCount==='{n}'")
    configs.append(n)
   result['configurations']=configs
   if mobile:
    page.locator('#origin').select_option('kc');page.wait_for_function("document.querySelector('#scene').dataset.city==='kc'");result['kcFleet']=page.locator('#unit option').count();snapshot(page,'mobile-kc-campus.png')
   else:
    page.locator('#unit').select_option('199');page.wait_for_function("document.querySelector('#fleet').textContent.includes('STL-200')")
   result['dispatchInitiallyDisabled']=page.locator('#advance').is_disabled()
   for check in ['tractor','couplings','rear']:page.locator('[data-check="'+check+'"]').click()
   snapshot(page,f'{profile}-inspection.png')
   page.locator('#advance').click();page.wait_for_function("document.querySelector('#scene').dataset.phase==='drive' && ['cab','devkit'].includes(document.querySelector('#view').value) && Number(document.querySelector('#scene').dataset.drawCalls)>0")
   result['parts']=int(page.locator('#scene').get_attribute('data-parts'))
   m0=float(page.locator('#scene').get_attribute('data-mile'))
   hold(page,ctx,'KeyW','[data-key=KeyW]',mobile,2400)
   page.wait_for_timeout(250)
   m1=float(page.locator('#scene').get_attribute('data-mile'))
   result['moved']=m1<m0 if not mobile else m1>m0
   result['speed']=page.locator('#speed').inner_text()
   snapshot(page,f'{profile}-cab.png')
   result.update(timing(page));result['roadDrawCalls']=page.locator('#scene').get_attribute('data-draw-calls');result['roadTriangles']=page.locator('#scene').get_attribute('data-triangles')
   # Steering and braking inputs must be usable; pause freezes tick and mile.
   hold(page,ctx,'KeyD','[data-key=KeyD]',mobile,650)
   hold(page,ctx,'KeyS','[data-key=KeyS]',mobile,1600)
   result['braked']=int(page.locator('#speed').inner_text().split()[0])<=int(result['speed'].split()[0])
   page.locator('#view').select_option('chase');snapshot(page,f'{profile}-chase.png')
   page.locator('#pause').click();page.wait_for_timeout(160);t=page.locator('#scene').get_attribute('data-ticks');page.wait_for_timeout(300);result['pauseFreezes']=t==page.locator('#scene').get_attribute('data-ticks')
   result['noHorizontalOverflow']=page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
   with page.expect_download() as dl:page.locator('#export').click()
   payload=json.loads(Path(dl.value.path()).read_text());result['localExport']=payload['fictionalTrainingOnly'] and payload['notCertification'] and payload['origin']==('kc' if mobile else 'stl')
   if not mobile:
    page.evaluate("window.loss=document.querySelector('#scene').getContext('webgl2').getExtension('WEBGL_lose_context');window.loss.loseContext()")
    page.wait_for_function("document.querySelector('#graphics').textContent==='Graphics interrupted'",timeout=7000)
    page.evaluate('window.loss.restoreContext()');ready(page)
    result['restoredPaused']=page.locator('#pause').inner_text()=='Resume'
   result['reducedMotion']=page.evaluate("matchMedia('(prefers-reduced-motion: reduce)').matches")
  except Exception as e:result['failure']=str(e)
  result['errors']=errors;result['externalRequests']=requests;results.append(result);print(json.dumps(result),flush=True);ctx.close()
 # No WebGL graceful failure.
 ctx=b.new_context(viewport={'width':390,'height':844});page=ctx.new_page();page.add_init_script("const orig=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return /^webgl/.test(t)?null:orig.call(this,t,...a)}")
 page.goto(url,wait_until='domcontentloaded');page.wait_for_function("document.querySelector('#graphics').textContent.includes('unavailable')");r={'profile':'no-WebGL','dispatchDisabled':page.locator('#advance').is_disabled(),'instructions':page.locator('#status').inner_text()};snapshot(page,'no-webgl.png');results.append(r);print(json.dumps(r),flush=True);ctx.close();b.close()
(out/'report.json').write_text(json.dumps(results,indent=2))
for r in results[:2]:
 assert 'failure' not in r and not r['errors'] and not r['externalRequests'],r
 assert r['terminalView'] and r['initialStlFleet']==200 and r['initialParked']==199 and r['fleetOptions']==200 and r['configurations']==[1,2,3],r
 assert r['parts']==6 and r['dispatchInitiallyDisabled'] and r['moved'] and r['braked'] and r['pauseFreezes'] and r['localExport'] and r['noHorizontalOverflow'],r
assert results[0]['restoredPaused'] and results[1]['kcFleet']==24 and results[1]['reducedMotion'] and results[2]['dispatchDisabled']
