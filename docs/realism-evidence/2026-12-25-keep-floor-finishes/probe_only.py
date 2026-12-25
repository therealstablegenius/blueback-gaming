from pathlib import Path
from functools import partial
import http.server,threading,json,os
from playwright.sync_api import sync_playwright
root=Path(__file__).parent
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_address[1]}'
out={}
with sync_playwright() as p:
 for version in ('parent','candidate'):
  for profile,opts in [('touch',dict(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True,reduced_motion='reduce')),('desktop',dict(viewport={'width':960,'height':540},device_scale_factor=1))]:
   print('START',version,profile,flush=True)
   try:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM',p.chromium.executable_path),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox'])
    page=browser.new_page(**opts); page.set_default_timeout(25000); errors=[]; page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(f'{base}/{version}/axiom0-casino/floor/probe.html?quality=low',wait_until='domcontentloaded');page.wait_for_function('window.ready===true')
    print('view ready',flush=True)
    shot=page.evaluate('shot(3,1880)')
    page.screenshot(path=str(root/f'{version}-{profile}.jpg'),type='jpeg',quality=78,animations='disabled',timeout=25000)
    out[version+'-'+profile]={'shot':shot,'pageErrors':errors}
    print('done',version,profile,shot['snapshot'],errors,flush=True)
   except Exception as e: out[version+'-'+profile]={'error':str(e)}; print(str(e)[:300],flush=True)
   finally:
    try: browser.close()
    except: pass
(root/'probe-results.json').write_text(json.dumps(out,indent=2))
