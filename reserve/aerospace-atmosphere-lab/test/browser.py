"""Loopback comparison fixture; actual Chromium keyboard/touch, no game or map loaded."""
import functools,json,os,sys,threading
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
root=Path(sys.argv[1]).resolve();out=Path(sys.argv[2]).resolve();out.mkdir(parents=True,exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
s=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=root));threading.Thread(target=s.serve_forever,daemon=True).start()
origin='http://127.0.0.1:'+str(s.server_port);results=[]
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 for mode in ('legacy','standard'):
  for device in ('desktop','touch'):
   touch=device=='touch';ctx=browser.new_context(viewport={'width':390 if touch else 980,'height':844 if touch else 870},device_scale_factor=1,has_touch=touch,is_mobile=touch)
   errors=[];fail=[];blocked=[]
   def route(r):
    if r.request.url.startswith(origin+'/'):r.continue_()
    else:blocked.append(r.request.url);r.abort()
   ctx.route('**/*',route);page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)));page.on('requestfailed',lambda r:fail.append([r.url,r.failure]));page.on('response',lambda r:fail.append([r.url,r.status]) if r.status>=400 else None)
   page.goto(origin+'/reserve/aerospace-atmosphere-lab/index.html?mode='+mode);page.wait_for_function('(m)=>document.body.dataset.ready===m',arg=mode)
   slider=page.locator('#alt');assert slider.input_value()=='40';base=page.locator('#t').inner_text()
   if touch:
    box=slider.bounding_box();page.touchscreen.tap(box['x']+box['width']-9,box['y']+box['height']/2);assert float(slider.input_value())>=76
   else:
    slider.focus();page.keyboard.press('End');assert slider.input_value()=='80'
   page.wait_for_function('Number(document.getElementById("alt").value)>=76')
   changed=page.locator('#t').inner_text();assert changed!=base
   # Reset to exactly the same diagnostic altitude and axes for paired evidence.
   slider.fill('80');page.wait_for_function('document.getElementById("altText").textContent==="80 km"')
   values={x:page.locator('#'+x).inner_text() for x in ('t','p','rho','a')}
   assert (float(values['p'].split()[0])>90 if mode=='legacy' else float(values['p'].split()[0])<2)
   assert page.evaluate('document.documentElement.scrollWidth===innerWidth');assert not errors and not fail and not blocked,(errors,fail,blocked)
   page.screenshot(path=out/f'{mode}-{device}.jpg',type='jpeg',quality=82)
   results.append({'mode':mode,'device':device,'inputChanged':True,'geometricKm':80,'values':values,'viewport':page.viewport_size,'pageErrors':errors,'failedRequests':fail,'blockedRequests':blocked});ctx.close()
 version=browser.version;browser.close()
s.shutdown();(out/'browser.json').write_text(json.dumps({'chromium':version,'cases':results},indent=2)+'\n');print('PASS',version,len(results),'actual Chromium fixture cases')
