"""Uninstrumented native Chromium playable smoke, using the actual wall-clock animation."""
import argparse,json,pathlib,threading
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser()
for k in ('before','after','out'):p.add_argument('--'+k,type=pathlib.Path,required=True)
p.add_argument('--chromium',required=True)
a=p.parse_args()
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
records=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=a.chromium,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for revision,root in [('before',a.before),('after',a.after)]:
  server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root.resolve())))
  threading.Thread(target=server.serve_forever,daemon=True).start()
  url=f'http://127.0.0.1:{server.server_port}/'
  try:
   for profile,options in [('desktop',{'viewport':{'width':1100,'height':750}}),('touch',{'viewport':{'width':390,'height':844},'device_scale_factor':1,'is_mobile':True,'has_touch':True})]:
    c=b.new_context(**options);page=c.new_page();errors=[];failed=[];external=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('response',lambda r:failed.append([r.status,r.url]) if r.status>=400 and not r.url.endswith('/favicon.ico') else None)
    page.on('requestfailed',lambda r:failed.append([r.failure,r.url]) if r.failure!='net::ERR_ABORTED' else None)
    def route(r):
     if not r.request.url.startswith(url):external.append(r.request.url);r.abort()
     else:r.continue_()
    c.route('**/*',route)
    page.goto(url+'cave-kit.html?quality='+('low' if profile=='touch' else 'high'),wait_until='domcontentloaded',timeout=60000)
    page.locator('canvas').wait_for(timeout=60000)
    page.wait_for_function("document.querySelector('#mode-badge').textContent==='MODE: ON FOOT'",timeout=60000)
    cdp=c.new_cdp_session(page) if profile=='touch' else None
    def hold(code):
     if profile=='desktop':page.keyboard.down({'KeyW':'w','KeyS':'s'}[code])
     else:
      r=page.locator(f'[data-code={code}]').bounding_box();cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':r['x']+r['width']/2,'y':r['y']+r['height']/2}]})
    def release(code):
     if profile=='desktop':page.keyboard.up({'KeyW':'w','KeyS':'s'}[code])
     else:cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    def toggle():
     if profile=='desktop':page.keyboard.press('e')
     else:page.locator('[data-code=KeyE]').tap()
    hold('KeyW')
    try:page.locator('#prompt').wait_for(state='visible',timeout=30000)
    finally:release('KeyW')
    toggle();page.wait_for_function("document.querySelector('#mode-badge').textContent==='MODE: RAPPELLING'",timeout=30000)
    hold('KeyS');page.wait_for_timeout(500);release('KeyS')
    assert 'RAPPELLING' in page.locator('#mode-badge').inner_text()
    toggle();page.wait_for_function("document.querySelector('#mode-badge').textContent==='MODE: ON FOOT'",timeout=30000)
    assert not errors and not failed and not external,(errors,failed,external)
    row=dict(revision=revision,profile=profile,browser=b.version,entered=True,attached=True,descendedInput=True,detached=True,errors=errors,failures=failed,external=external)
    print(json.dumps(row),flush=True);records.append(row);c.close()
  finally:server.shutdown()
 b.close()
(a.out/'realtime-results.json').write_text(json.dumps(records,indent=2))
