"""Local Chromium WebGL, interaction, and fallback; no real site traffic.
Run with built dist-casino/casino-floor, or set SIMKIT_FIXTURE to an isolated fixture.
Requires Python Playwright and installed Chromium (CHROMIUM_EXECUTABLE optional)."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
import os, json, threading, time
root=Path(os.environ.get("SIMKIT_FIXTURE","dist-casino/casino-floor")).resolve()
output=Path(os.environ.get("SIMKIT_EVIDENCE","preflight-study-evidence"))
output.mkdir(parents=True,exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
http=ThreadingHTTPServer(("127.0.0.1",0),partial(Handler,directory=str(root)))
threading.Thread(target=http.serve_forever,daemon=True).start()
results=[]
with sync_playwright() as p:
 options={"headless":True,"args":["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]}
 if os.environ.get("CHROMIUM_EXECUTABLE"):options["executable_path"]=os.environ["CHROMIUM_EXECUTABLE"]
 browser=p.chromium.launch(**options)
 for label,size,touch,reduce,path in [("desktop",{"width":1280,"height":800},False,"no-preference",""),("mobile",{"width":390,"height":844},True,"reduce","?quality=low")]:
  page=browser.new_page(viewport=size,has_touch=touch,is_mobile=touch,device_scale_factor=1,reduced_motion=reduce)
  errors=[];console_errors=[]
  page.on("pageerror",lambda e:errors.append(str(e)))
  page.on("console",lambda msg:console_errors.append(msg.text) if msg.type=="error" else None)
  url=f"http://127.0.0.1:{http.server_port}/kc3d/preflight-study.html{path}"
  t=time.monotonic();page.goto(url,wait_until="load")
  page.locator("#render-state").get_by_text("3D ready",exact=True).wait_for(timeout=25000)
  page.wait_for_function("document.querySelector('#airframe').dataset.triangles>0")
  ready=round((time.monotonic()-t)*1000)
  stats=page.evaluate("""()=>{let c=document.querySelector('#airframe'),gl=c.getContext('webgl2'),ex=gl.getExtension('WEBGL_debug_renderer_info');return {renderer:ex?gl.getParameter(ex.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),buffer:[c.width,c.height],draws:+c.dataset.drawCalls,triangles:+c.dataset.triangles,scroll:document.documentElement.scrollWidth,width:innerWidth,reducedMotion:matchMedia('(prefers-reduced-motion:reduce)').matches}}""")
  assert stats["triangles"]>0 and stats["scroll"]<=stats["width"],stats
  page.screenshot(path=str(output/f"{label}-overview.png"),full_page=True)
  def act(selector):
   btn=page.locator(selector)
   if touch:btn.tap()
   else:btn.focus();btn.press("Enter")
  def idle():
   page.wait_for_function("document.querySelector('#airframe').dataset.animating==='false'",timeout=10000)
  motion_started=page.evaluate('''()=>{document.querySelector('[data-region="wing"]').click();return document.querySelector('#airframe').dataset.animating==='true'}''')
  assert motion_started==(reduce=="no-preference"),(label,motion_started)
  idle()
  page.locator('[data-region="overview"]').click();idle()
  act('[data-region="wing"]');idle()
  selected=page.evaluate("()=>{let c=document.querySelector('#airframe');return {draws:+c.dataset.drawCalls,triangles:+c.dataset.triangles}}")
  assert selected["draws"]>=stats["draws"],selected
  assert page.locator('[data-mode="reference"]').get_attribute("aria-pressed")=="true"
  assert page.locator('[data-answer="different"]').is_disabled()
  assert "Two raised" in page.locator("#evidence").inner_text()
  page.screenshot(path=str(output/f"{label}-wing-reference.png"),full_page=True)
  act('[data-mode="sample"]');assert "One raised" in page.locator("#evidence").inner_text()
  assert page.locator('[data-answer="different"]').is_enabled()
  act('[data-answer="different"]')
  assert "no pass, score or clearance" in page.locator("#record-note").inner_text()
  page.screenshot(path=str(output/f"{label}-wing-sample.png"),full_page=True)
  # All four actual regions and both versions via keyboard or touch.
  for region,expected in [("tail","Two raised"),("gear","One raised"),("nose","unavailable")]:
   act(f'[data-region="{region}"]');idle();act('[data-mode="sample"]')
   assert expected in page.locator("#evidence").inner_text()
  act('[data-region="wing"]');idle()
  assert page.locator('[data-answer="different"]').get_attribute("aria-pressed")=="true"
  # Count finite frame scheduling only, not FPS.
  before=int(page.locator("#airframe").get_attribute("data-frames"))
  page.wait_for_timeout(450)
  after=int(page.locator("#airframe").get_attribute("data-frames"))
  assert after==before,(before,after)
  assert page.evaluate("""()=>{const ext=document.querySelector('#airframe').getContext('webgl2').getExtension('WEBGL_lose_context');if(!ext)return false;window.testContext=ext;ext.loseContext();return true}""")
  page.get_by_text("Written mode · graphics interrupted").wait_for(timeout=10000)
  act('[data-region="nose"]');act('[data-mode="sample"]')
  assert page.locator("#fallback").is_visible() and "unavailable" in page.locator("#evidence").inner_text()
  page.evaluate("window.testContext.restoreContext()")
  page.locator("#render-state").get_by_text("3D ready",exact=True).wait_for(timeout=15000)
  assert page.locator('[data-region="nose"]').get_attribute("aria-pressed")=="true"
  assert page.locator('[data-mode="sample"]').get_attribute("aria-pressed")=="true"
  act("#reset");idle()
  assert page.locator('[data-region="overview"]').get_attribute("aria-pressed")=="true"
  act('[data-region="wing"]');idle()
  assert page.locator('[data-answer="different"]').is_disabled()
  assert page.locator('[data-answer="different"]').get_attribute("aria-pressed")=="false"
  assert page.locator("header a").get_attribute("href")=="../kc-3d.html"
  # Context-loss warning is expected; shader errors or uncaught failures are not.
  unexpected=[e for e in console_errors if "CONTEXT_LOST_WEBGL" not in e and "context lost" not in e.lower()]
  assert not errors and not unexpected,(errors,unexpected)
  results.append({"profile":label,"ready_ms":ready,"resolution":size,**stats,"idle_frames_after_450ms":after-before,"selected_tag":selected,"camera_motion_started":motion_started,"checks":"keyboard/touch, all four comparisons, local record/reset, no idle rendering, no overflow, context loss+restore, state retained, return link attribute, no unexpected errors"})
  page.close()
 page=browser.new_page(viewport={"width":390,"height":844})
 page.add_init_script("const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){if(t.includes('webgl'))return null;return get.call(this,t,...a)}")
 page.goto(f"http://127.0.0.1:{http.server_port}/kc3d/preflight-study.html")
 page.get_by_text("Written mode · 3D unavailable").wait_for();page.locator('[data-region="nose"]').click();page.locator('[data-mode="sample"]').click()
 assert page.locator("#fallback").is_visible() and "unavailable" in page.locator("#evidence").inner_text()
 page.screenshot(path=str(output/"written-fallback.png"),full_page=True)
 results.append({"profile":"no-webgl","checks":"written comparison works without graphics"})
 browser.close()
http.shutdown();(output/"report.json").write_text(json.dumps(results,indent=2));print(json.dumps(results,indent=2))
