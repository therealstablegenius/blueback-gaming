"""Offline browser exercise, no external network, no student records."""
import os, threading, json, time
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
from playwright.sync_api import sync_playwright
out=Path(__file__).parent
class Handler(SimpleHTTPRequestHandler):
 def do_GET(self):
  self.path=self.path.replace('/simulation-lab/','/casino-floor/',1)
  super().do_GET()
 def log_message(self,*args):pass
def serve(folder):
 s=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=folder))
 threading.Thread(target=s.serve_forever,daemon=True).start()
 return f'http://127.0.0.1:{s.server_port}'
base=serve(os.environ.get('BASELINE_PREVIEW','baseline-school-preview'));candidate=serve('dist-school-preview')
results=[]
def getinfo(page):
 return page.evaluate("""()=>{const gl=document.querySelector('#view').getContext('webgl2');const ext=gl.getExtension('WEBGL_debug_renderer_info');return {renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),vendor:ext?gl.getParameter(ext.UNMASKED_VENDOR_WEBGL):null,buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight]}}""")
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for mode,w,h,reduced in [('desktop',1280,800,'no-preference'),('mobile',390,844,'reduce')]:
  ctx=browser.new_context(viewport={'width':w,'height':h},device_scale_factor=1,has_touch=mode=='mobile',is_mobile=mode=='mobile',reduced_motion=reduced,accept_downloads=True)
  page=ctx.new_page();errors=[];external=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.route('**/*',lambda route:route.continue_() if route.request.url.startswith((base,candidate)) else (external.append(route.request.url),route.abort()))
  # Exact baseline source; shell and actual software renderer.
  t=time.monotonic();page.goto(base+'/simulation-lab/practice3d.html?lab=barber',wait_until='domcontentloaded')
  page.wait_for_function("document.querySelector('#graphics')?.textContent.includes('ready')")
  baseline_load=round((time.monotonic()-t)*1000,1)
  page.screenshot(path=out/(mode+'-baseline.jpg'),type='jpeg',quality=75)
  baseline_gl=getinfo(page)
  baseline_raf=page.evaluate("""async()=>{const a=[];let t=performance.now();for(let i=0;i<60;i++)await new Promise(r=>requestAnimationFrame(n=>{a.push(n-t);t=n;r()}));a.shift();a.sort((a,b)=>a-b);return {n:a.length,p50:a[Math.floor(a.length*.5)],p95:a[Math.floor(a.length*.95)],p99:a[Math.floor(a.length*.99)]}}""")
  page.goto(candidate+'/simulation-lab/');assert page.locator('a[href="/simulation-lab/barber-chair.html"]').count()==1
  t=time.monotonic();page.locator('a[href="/simulation-lab/barber-chair.html"]').click();page.wait_for_function("document.querySelector('#render-status')?.textContent.includes('event-driven')")
  candidate_load=round((time.monotonic()-t)*1000,1); canvas=page.locator('#view'); page.screenshot(path=out/(mode+'-candidate.jpg'),type='jpeg',quality=75)
  gl=getinfo(page)
  attr=lambda k:canvas.get_attribute('data-'+k)
  action=lambda k:page.locator('#'+k).tap() if mode=='mobile' else page.locator('#'+k).click()
  assert page.locator('#power').is_disabled()
  b=int(attr('frames'));page.wait_for_timeout(500);assert int(attr('frames'))==b
  action('cape');action('power')
  if mode=='desktop':
   page.locator('#position').focus()
   for _ in range(5):page.keyboard.press('ArrowRight')
  else:action('right-step')
  assert int(attr('match'))==49 # 48 crown target + one front medium patch
  action('turn-right');assert attr('powered')=='false' and attr('zone')=='1'
  page.locator('#lift').focus();page.keyboard.press('End');assert attr('height')=='4'
  page.locator('#row').select_option('3');assert attr('row')=='3'
  page.locator('#grade').select_option('1');action('left-step');action('power');action('right-step')
  assert int(attr('match'))==50
  action('crown');assert attr('powered')=='false' and attr('zone')=='4';page.screenshot(path=out/(mode+'-crown.jpg'),type='jpeg',quality=75)
  action('crown');assert attr('zone')=='1'
  page.locator('#grade').select_option('1');action('power')
  # direct range jump via trusted DOM input equivalent, rejected while engaged
  page.eval_on_selector('#position',"(el)=>{el.value='100';el.dispatchEvent(new Event('input',{bubbles:true}))}")
  assert attr('position')=='5' and 'rejected' in page.locator('#status').inner_text()
  # event-to-handler-return time, not end-to-end input latency or GPU render timing
  timings=page.evaluate("""()=>{const a=[];for(let j=0;j<24;j++){const t=performance.now();document.querySelector(j%2?'#turn-right':'#turn-left').click();a.push(performance.now()-t)}a.sort((a,b)=>a-b);return {n:a.length,p50:a[12],p95:a[22],p99:a[23]}}""")
  action('power');assert attr('powered')=='true'
  page.evaluate("window.dispatchEvent(new Event('blur'))");assert attr('powered')=='false'
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
  page.screenshot(path=out/(mode+'-indexed.jpg'),type='jpeg',quality=75)
  with page.expect_download() as d:action('export')
  payload=json.loads(Path(d.value.path()).read_text());assert payload['fictional'] and payload['totals']['match']==50 and len(payload['patches'])==5
  count_data={k:attr(k) for k in ['drawCalls','triangles','instances','quality','frames']}
  action('power');assert attr('powered')=='true'
  lost=page.evaluate("""()=>{const g=document.querySelector('#view').getContext('webgl2');window.testLose=g.getExtension('WEBGL_lose_context');if(window.testLose)window.testLose.loseContext();return !!window.testLose}""")
  assert lost;page.wait_for_function("document.querySelector('#power').disabled && document.querySelector('#view').dataset.powered==='false'")
  page.evaluate('window.testLose.restoreContext()');page.wait_for_function("document.querySelector('#render-status').textContent.includes('event-driven')",timeout=20000)
  assert attr('powered')=='false' and int(attr('match'))==50
  action('reset');assert int(attr('match'))==48
  results.append({'mode':mode,'viewport':[w,h],'emulated':mode=='mobile','reducedMotion':reduced,'baselineLoadMs':baseline_load,'candidateLoadMs':candidate_load,'baselineGL':baseline_gl,'candidateGL':gl,'baselineRafMs':baseline_raf,'candidateHandlerReturnMs':timings,'candidateDraw':count_data,'idle500msNewDraws':0,'contextLossRestore':True,'keyboardOrTouch':True,'localExport':True,'noOverflow':True,'errors':errors,'external':external})
  assert not errors and not external,(errors,external)
  ctx.close()
 browser.close()
 # Separate process with genuine WebGL disable; no fake function.
 browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-webgl','--disable-dev-shm-usage'])
 page=browser.new_page(viewport={'width':390,'height':844});page.goto(candidate+'/simulation-lab/barber-chair.html');page.wait_for_function("!document.querySelector('#fallback').hidden")
 page.locator('#cape').click();page.locator('#power').click();page.locator('#right-step').click();assert '49/240' in page.locator('#totals').inner_text()
 page.screenshot(path=out/'no-webgl.jpg',type='jpeg',quality=75);results.append({'mode':'no-webgl','controlStateUsable':True,'physicalRendering':False});browser.close()
(out/'browser-results.json').write_text(json.dumps(results,indent=2)+'\n')
