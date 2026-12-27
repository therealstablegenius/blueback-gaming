"""Local-only WebGL regression. Requires Playwright Python and installed Chromium.
Run from repository root with built dist-casino or SIMKIT_FIXTURE pointing at floor assets."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
import os, json, threading, time
root=Path(os.environ.get("SIMKIT_FIXTURE","dist-casino/casino-floor")).resolve()
output=Path(os.environ.get("SIMKIT_EVIDENCE","engine-study-evidence"))
output.mkdir(parents=True,exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
http=ThreadingHTTPServer(("127.0.0.1",0),partial(Handler,directory=str(root)))
threading.Thread(target=http.serve_forever,daemon=True).start()
results=[]
with sync_playwright() as p:
 options={"headless":True,"args":["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]}
 if os.environ.get("CHROMIUM_EXECUTABLE"):options["executable_path"]=os.environ["CHROMIUM_EXECUTABLE"]
 browser=p.chromium.launch(**options)
 for label,size,touch,reduce,path in [("desktop",{"width":1280,"height":800},False,"no-preference",""),("mobile",{"width":390,"height":844},True,"reduce","?quality=low")]:
  page=browser.new_page(viewport=size,has_touch=touch,is_mobile=touch,device_scale_factor=1,reduced_motion=reduce);errors=[]
  page.on("pageerror",lambda e:errors.append(str(e)))
  url=f"http://127.0.0.1:{http.server_port}/kc3d/engine-study.html{path}"
  t=time.monotonic();page.goto(url,wait_until="load");page.locator("#render-state").get_by_text("3D ready",exact=False).wait_for(timeout=25000)
  ready=round((time.monotonic()-t)*1000)
  page.wait_for_function("document.querySelector('#engine').dataset.triangles>0")
  stats=page.evaluate("""()=>{let c=document.querySelector('#engine'),gl=c.getContext('webgl2'),ex=gl.getExtension('WEBGL_debug_renderer_info');return {renderer:ex?gl.getParameter(ex.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),buffer:[c.width,c.height],draws:+c.dataset.drawCalls,triangles:+c.dataset.triangles,scroll:document.documentElement.scrollWidth,width:innerWidth,reducedMotion:matchMedia('(prefers-reduced-motion:reduce)').matches}}""")
  assert stats["triangles"]>0 and stats["scroll"]<=stats["width"],stats
  page.screenshot(path=str(output/f"{label}-overview.png"),full_page=True)
  for zone in ["shell","front","core","record"]:
   btn=page.locator(f'[data-zone="{zone}"]')
   if touch:btn.tap()
   else:btn.focus();btn.press("Enter")
   assert btn.get_attribute("aria-pressed")=="true"
   assert page.locator('[data-zone][aria-pressed="true"]').count()==1
  page.locator('[data-zone="core"]').click();page.locator('[data-view="side"]').click()
  page.screenshot(path=str(output/f"{label}-core.png"),full_page=True)
  page.locator("#reset").click();assert page.locator('[data-zone][aria-pressed="true"]').count()==0
  assert page.locator('[data-view="overview"]').get_attribute("aria-pressed")=="true"
  assert page.locator("header a").get_attribute("href")=="../kc-3d.html"
  page.locator('[data-zone="front"]').click()
  assert page.evaluate("""()=>{const ext=document.querySelector('#engine').getContext('webgl2').getExtension('WEBGL_lose_context');if(!ext)return false;window.testContext=ext;ext.loseContext();return true}""")
  page.get_by_text("Written mode · graphics interrupted").wait_for(timeout=10000)
  page.locator('[data-zone="record"]').click()
  assert page.locator("#region-name").inner_text()=="Record plate" and page.locator("#fallback").is_visible()
  page.evaluate("window.testContext.restoreContext()")
  page.locator("#render-state").get_by_text("3D ready",exact=False).wait_for(timeout=15000)
  assert page.locator('[data-zone="record"]').get_attribute("aria-pressed")=="true"
  page.locator('[data-view="side"]').click()
  assert page.locator("#engine").is_visible()
  assert not errors,errors
  results.append({"profile":label,"ready_ms":ready,"resolution":size,**stats,"checks":"keyboard/touch zone selection, camera, reset, return link attribute, no horizontal overflow/no page errors; forced WebGL context loss and restore; region selection retained"})
  page.close()
 # WebGL startup failure still permits all written prompt controls.
 page=browser.new_page(viewport={"width":390,"height":844})
 page.add_init_script("const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){if(t.includes('webgl'))return null;return get.call(this,t,...a)}")
 page.goto(f"http://127.0.0.1:{http.server_port}/kc3d/engine-study.html")
 page.get_by_text("Written mode · 3D unavailable").wait_for();page.locator('[data-zone="record"]').click()
 assert page.locator("#region-name").inner_text()=="Record plate" and page.locator("#fallback").is_visible()
 page.screenshot(path=str(output/"written-fallback.png"),full_page=True);results.append({"profile":"no-webgl","checks":"fallback + region prompt"});browser.close()
http.shutdown()
(output/"report.json").write_text(json.dumps(results,indent=2));print(json.dumps(results,indent=2))
