"""No WebGL and context-loss safety; local school preview only."""
import os, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright
s=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory='maritime-reserve/dist-school-preview/casino-floor'))
threading.Thread(target=s.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{s.server_port}/maritime-duo.html'
with sync_playwright() as w:
 browser=w.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE') or None,headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for no_gl in [True,False]:
  page=browser.new_page(viewport={'width':390,'height':844},reduced_motion='reduce')
  if no_gl:page.add_init_script("const old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return t.startsWith('webgl')?null:old.call(this,t,...a)};")
  page.goto(url)
  if not no_gl:
   page.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace ready'")
   page.evaluate("document.querySelector('#view').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()")
  page.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace unavailable'")
  assert page.locator('#dock').is_disabled() and page.locator('[data-input=forward]').is_disabled() and page.locator('#count').inner_text()=='0 / 2'
  print('PASS', 'no-WebGL' if no_gl else 'WebGL context lost; fail closed, reload required')
  page.close()
 browser.close()
