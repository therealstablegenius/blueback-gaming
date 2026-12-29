"""Actual Chromium software-WebGL recovery on an isolated school build; no production or feeds."""
import json, os, threading, time
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory='dist-school-preview/casino-floor'))
threading.Thread(target=s.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{s.server_port}'
out=[]
def snapshot(page):
 with page.expect_download() as event:page.locator('#export').click()
 return json.loads(Path(event.value.path()).read_text())
with sync_playwright() as w:
 browser=w.chromium.launch(headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for mobile in (False,True):
  ctx=browser.new_context(viewport={'width':390,'height':844} if mobile else {'width':960,'height':720},device_scale_factor=1,has_touch=mobile,is_mobile=mobile,reduced_motion='reduce' if mobile else 'no-preference',accept_downloads=True)
  page=ctx.new_page();page.set_default_timeout(30000)
  errors=[];external=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('request',lambda r:external.append(r.url) if not r.url.startswith(base) else None)
  page.goto(base+'/maritime-duo.html');page.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace ready'")
  # Exercise real keyboard or touchscreen input rather than direct state mutation.
  cdp=ctx.new_cdp_session(page) if mobile else None
  def forward(on):
   if mobile:
    if on:
     btn=page.locator('[data-input=forward]');btn.scroll_into_view_if_needed();bb=btn.bounding_box()
     cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':bb['x']+bb['width']/2,'y':bb['y']+bb['height']/2}]})
    else:cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
   elif on:page.locator('#view').focus();page.keyboard.down('w')
   else:page.keyboard.up('w')
  forward(True);page.wait_for_function("Number(document.querySelector('#speed').textContent)>.15")
  forward(False)
  page.evaluate("""() => {const c=document.querySelector('#view');window.__testLose=c.getContext('webgl2').getExtension('WEBGL_lose_context');window.__testLose.loseContext()}""")
  page.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace unavailable'")
  assert page.locator('#dock').is_disabled() and page.locator('[data-input=forward]').is_disabled()
  before=snapshot(page);assert before['tick']>0 and before['ships']['cargo']['z']<12
  page.wait_for_timeout(1200)
  page.evaluate('window.__testLose.restoreContext()')
  page.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace restored — paused'")
  assert page.locator('#resume').is_enabled() and page.locator('#dock').is_disabled()
  # Restoration and attempted keyboard input cannot grant motion or task credit.
  page.locator('#view').focus();page.keyboard.down('w');page.wait_for_timeout(350);page.keyboard.up('w')
  after=snapshot(page);assert after==before,(before,after)
  page.locator('#resume').click();page.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace ready'")
  assert page.locator('[data-input=forward]').is_enabled() and not page.locator('#resume').is_visible()
  forward(True);page.wait_for_function("Number(document.querySelector('#speed').textContent)>.4");forward(False)
  moved=snapshot(page);assert moved['tick']>before['tick'] and moved['ships']['cargo']['z']<before['ships']['cargo']['z']
  assert not moved['completed'] and not errors and not external,(errors,external)
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  result={'profile':'mobile touch emulation' if mobile else 'desktop keyboard','browser':browser.version,'heldTick':before['tick'],'resumedTick':moved['tick'],'heldPose':before['ships']['cargo'],'resumedPose':moved['ships']['cargo'],'contextRecovery':True,'externalRequests':external,'pageErrors':errors};out.append(result);print(json.dumps(result),flush=True)
  ctx.close()
 # Software WebGL withheld completely: no recovery action or task credit.
 page=browser.new_page();page.add_init_script("const old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return t.startsWith('webgl')?null:old.call(this,t,...a)};")
 page.goto(base+'/maritime-duo.html');page.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace unavailable'")
 assert page.locator('#dock').is_disabled() and not page.locator('#resume').is_visible() and page.locator('#count').inner_text()=='0 / 2'
 out.append({'noWebGLFailsClosed':True});print('No WebGL: fail closed',flush=True)
 browser.close()
Path('maritime-recovery-evidence.json').write_text(json.dumps(out,indent=2))
