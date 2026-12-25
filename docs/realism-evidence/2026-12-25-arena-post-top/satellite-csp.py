"""Review-only strict-CSP smoke for the locally built MIT satellite.js transform bundle."""
import http.server, functools, threading, json, math, os, sys, shutil, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
policy="default-src 'self'; script-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; worker-src 'none'"
class H(http.server.SimpleHTTPRequestHandler):
 def end_headers(self):
  self.send_header('Content-Security-Policy',policy); super().end_headers()
 def log_message(self,*a): pass
with tempfile.TemporaryDirectory() as temp:
 root=Path(temp); shutil.copyfile(sys.argv[1],root/'transforms.mjs')
 (root/'index.html').write_text('<!doctype html><html lang="en"><meta charset="utf-8"><title>Civil Earth coordinate test</title><script type="module" src="./check.mjs"></script><body><p id="status">Waiting</p></body></html>')
 (root/'check.mjs').write_text("""import {geodeticToEcf,ecfToEci,eciToGeodetic} from './transforms.mjs';
const loc={longitude:0,latitude:Math.PI/4,height:400};
const d=eciToGeodetic(ecfToEci(geodeticToEcf(loc),.8),.8);
document.querySelector('#status').textContent=JSON.stringify(d);""")
 s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=temp))
 threading.Thread(target=s.serve_forever,daemon=True).start()
 uri=f'http://127.0.0.1:{s.server_port}'
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.getenv('CHROMIUM','/tmp/chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
  c=b.new_context(); c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(uri+'/') else r.abort())
  pg=c.new_page();e=[];pg.on('pageerror',lambda x:e.append(str(x)))
  pg.goto(uri);pg.wait_for_function("document.querySelector('#status').textContent.startsWith('{')")
  data=json.loads(pg.locator('#status').inner_text());assert abs(data['height']-400)<1e-6 and abs(data['latitude']-math.pi/4)<1e-9 and not e
  print(json.dumps({'browser':b.version,'result':data,'pageErrors':e,'policy':policy},indent=2)); b.close()
 s.shutdown()
