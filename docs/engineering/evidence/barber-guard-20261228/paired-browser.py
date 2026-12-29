"""Local-only paired visual evidence; requires Playwright + Chromium. Not executed in connector pass."""
import os, json, threading
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
from playwright.sync_api import sync_playwright
out=Path(os.environ.get("BARBER_GUARD_OUT","barber-guard-evidence"))
out.mkdir(parents=True,exist_ok=True)
def serve(folder):
 class Handler(SimpleHTTPRequestHandler):
  def log_message(self,*args): pass
 server=ThreadingHTTPServer(("127.0.0.1",0),partial(Handler,directory=folder))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 return "http://127.0.0.1:"+str(server.server_port)
base=serve(os.environ.get("BASELINE_PREVIEW","baseline-school-preview"))
candidate=serve(os.environ.get("CANDIDATE_PREVIEW","dist-school-preview"))
results=[]
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_EXECUTABLE") or None,args=["--no-sandbox","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
 for label,url in [("parent",base),("candidate",candidate)]:
  for mode,w,h,reduced in [("desktop",1280,800,"no-preference"),("mobile",390,844,"reduce")]:
   ctx=browser.new_context(viewport={"width":w,"height":h},device_scale_factor=1,has_touch=mode=="mobile",is_mobile=mode=="mobile",reduced_motion=reduced)
   page=ctx.new_page();errors=[];external=[]
   page.on("pageerror",lambda e:errors.append(str(e)))
   page.route("**/*",lambda route:route.continue_() if route.request.url.startswith(url+"/") else (external.append(route.request.url),route.abort()))
   page.goto(url+"/casino-floor/barber-chair.html",wait_until="domcontentloaded")
   page.wait_for_function("document.querySelector('#render-status').textContent.includes('event-driven')")
   canvas=page.locator("#view")
   attr=lambda name:canvas.get_attribute("data-"+name)
   action=lambda id:page.locator("#"+id).tap() if mode=="mobile" else page.locator("#"+id).click()
   action("cape");grade_evidence=[]
   for g,clearance in [(1,.038),(2,.088),(3,.15)]:
    page.locator("#grade").select_option(str(g))
    assert attr("powered")=="false"
    action("power");assert attr("powered")=="true"
    if label=="candidate":
     assert attr("grade")==str(g) and abs(float(attr("guard-clearance"))-clearance)<1e-12
    assert attr("match")=="48" and attr("short")=="0"
    canvas.screenshot(path=out/(label+"-"+mode+"-grade"+str(g)+".png"))
    grade_evidence.append({"grade":g,"declaredClearance":attr("guard-clearance"),"triangles":attr("triangles"),"instances":attr("instances")})
    action("power")
   page.locator("#grade").select_option("2");action("power");action("right-step");assert attr("match")=="49"
   page.locator("#grade").select_option("1");assert attr("powered")=="false" and attr("match")=="49"
   action("turn-right");page.locator("#lift").focus();page.keyboard.press("End");action("crown")
   action("power");assert attr("powered")=="true"
   page.evaluate("window.dispatchEvent(new Event('blur'))");assert attr("powered")=="false"
   assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
   gl=page.evaluate("""()=>{const gl=document.querySelector('#view').getContext('webgl2');const e=gl.getExtension('WEBGL_debug_renderer_info');return {renderer:e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight]}}""")
   assert not errors and not external
   results.append({"build":label,"mode":mode,"resolution":[w,h],"reducedMotion":reduced,"graphics":gl,"grades":grade_evidence,"errors":errors,"externalRequests":external})
   ctx.close()
 browser.close()
(out/"browser-results.json").write_text(json.dumps(results,indent=2))
# Inspect paired images by hand; dataset values alone do not certify visual correctness.
