"""Verify unavailable WebGL fails closed in the school-only preview."""
import os, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
s=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory='dump-reserve/dist-school-preview/casino-floor'))
threading.Thread(target=s.serve_forever,daemon=True).start()
out=Path(os.getenv('DUMP_EVIDENCE','dump-evidence'));out.mkdir(exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE') or None,headless=True,args=['--no-sandbox','--disable-webgl'])
 page=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True,reduced_motion='reduce')
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(f'http://127.0.0.1:{s.server_port}/dump-practice.html')
 page.wait_for_function("document.querySelector('#graphics').textContent.includes('unavailable')")
 assert page.locator('#parking').is_disabled()
 assert all(x.is_disabled() for x in page.locator('[data-input]').all())
 assert not errors,errors
 page.screenshot(path=out/'mobile-no-webgl.jpg',quality=80,full_page=True)
 (out/'fallback.txt').write_text('Mobile reduced-motion emulation, WebGL disabled: UI reports unavailable, motion/parking controls disabled, zero page errors.\n')
 b.close()
