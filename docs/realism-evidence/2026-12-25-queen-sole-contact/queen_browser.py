import os, json, pathlib, threading, http.server, functools, traceback
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(os.environ.get("PAIR_ROOT",".")).resolve()
CHROMIUM=os.environ.get("CHROMIUM","/tmp/chromium")
class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*_): pass
server=http.server.ThreadingHTTPServer(("127.0.0.1",0), functools.partial(Handler,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f"http://127.0.0.1:{server.server_port}"
args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox','--single-process','--no-zygote']
results=[]
with sync_playwright() as p:
 for rev in ['parent','candidate']:
  for profile in ['desktop','touch']:
   try:
    browser=p.chromium.launch(executable_path=CHROMIUM,args=args,headless=True)
    touch=profile=='touch'; size={'width':390 if touch else 640,'height':600 if touch else 420}
    page=browser.new_page(viewport=size,device_scale_factor=1,is_mobile=touch,has_touch=touch)
    errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto(f'{url}/{rev}/fixture.html',wait_until='load',timeout=15000)
    page.wait_for_function('window.result',timeout=20000)
    data=page.evaluate('window.result'); page.screenshot(path=str(ROOT/f'fixture-{rev}-{profile}.jpg'),type='jpeg',quality=81,timeout=15000)
    assert data['low']==touch and not errors,errors
    results.append(dict(revision=rev,profile=profile,**data,errors=errors)); print(results[-1],flush=True)
   except Exception as e:
    results.append(dict(revision=rev,profile=profile,error=str(e)));print(results[-1],flush=True)
   finally:
    try: browser.close()
    except: pass
(ROOT/'fixture-results.json').write_text(json.dumps(results,indent=2)+'\n')
