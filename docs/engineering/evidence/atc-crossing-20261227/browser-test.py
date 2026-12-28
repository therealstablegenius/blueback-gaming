"""Reproduction gate for real local Chromium WebGL; not executed successfully on 27 Dec."""
import os, threading, json
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
from playwright.sync_api import sync_playwright
out=Path(__file__).parent
class Handler(SimpleHTTPRequestHandler):
 def do_GET(self):
  self.path=self.path.replace('/simulation-lab/','/casino-floor/',1)
  super().do_GET()
 def log_message(self,*args): pass
def serve(folder):
 s=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=folder))
 threading.Thread(target=s.serve_forever,daemon=True).start()
 return f'http://127.0.0.1:{s.server_port}'
base=serve(os.environ['BASELINE_PREVIEW']); cand=serve('dist-school-preview')
results=[]
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for mode,width,height,reduced in [('desktop',1280,800,'no-preference'),('mobile-reduced',390,844,'reduce')]:
  context=browser.new_context(viewport={'width':width,'height':height},device_scale_factor=1,has_touch=mode!='desktop',is_mobile=mode!='desktop',reduced_motion=reduced)
  page=context.new_page();errors=[];external=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.route('**/*',lambda route:route.continue_() if route.request.url.startswith((base,cand)) else (external.append(route.request.url),route.abort()))
  page.goto(base+'/simulation-lab/practice3d.html?lab=atc');page.wait_for_function("document.querySelector('#graphics').textContent.includes('ready')")
  page.screenshot(path=out/(mode+'-baseline.jpg'))
  page.goto(cand+'/simulation-lab/');page.locator('a[href="/simulation-lab/atc-crossing.html"]').click();page.wait_for_function("document.querySelector('#graphics').textContent.includes('ready')")
  page.screenshot(path=out/(mode+'-candidate.jpg'))
  canvas=page.locator('#view');canvas.focus()
  action=lambda id:page.locator('#'+id).tap() if mode!='desktop' else page.locator('#'+id).click()
  if mode=='desktop':page.keyboard.press('a');page.keyboard.press('d')
  else:action('amber-request');action('azure-request')
  for _ in range(5):action('step')
  assert canvas.get_attribute('data-owner')=='amber';assert canvas.get_attribute('data-azure')=='-24'
  action('amber-link');old=canvas.get_attribute('data-amber');action('step');action('step')
  assert canvas.get_attribute('data-amber')==old and canvas.get_attribute('data-owner')=='amber'
  assert 'stale' in page.locator('#amber-state').inner_text()
  page.screenshot(path=out/(mode+'-fault.jpg'))
  action('amber-link');action('step');assert canvas.get_attribute('data-amber')==old
  action('amber-request')
  for _ in range(30):
   if page.locator('#step').is_disabled():break
   action('step')
  assert 'reached the end' in page.locator('#result').inner_text()
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
  if mode!='desktop':assert page.locator('#run').is_disabled()
  action('reset');assert canvas.get_attribute('data-tick')=='0'
  lost=page.evaluate("()=>{const g=document.querySelector('#view').getContext('webgl2');const e=g?.getExtension('WEBGL_lose_context');if(e)e.loseContext();return !!e;}")
  assert lost;page.wait_for_function("document.querySelector('#step').disabled")
  assert not errors and not external,(errors,external)
  results.append({'mode':mode,'resolution':[width,height],'render_calls':canvas.get_attribute('data-calls'),'triangles':canvas.get_attribute('data-triangles'),'context_loss':lost})
  context.close()
 browser.close()
(out/'browser-results.json').write_text(json.dumps(results,indent=2))
