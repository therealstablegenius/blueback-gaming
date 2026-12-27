"""Serve a folder with baseline/ and candidate/ exact school source fixtures."""
import os, json, threading
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright

out = Path(os.getenv("FORK_EVIDENCE", "evidence"))
out.mkdir(exist_ok=True)
server = ThreadingHTTPServer(("127.0.0.1", 0), SimpleHTTPRequestHandler)
threading.Thread(target=server.serve_forever, daemon=True).start()
base = f"http://127.0.0.1:{server.server_port}"
records = []
with sync_playwright() as playwright:
 browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_EXECUTABLE"), headless=True,
  args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
 for mobile in [False,True]:
  profile = "mobile" if mobile else "desktop"
  viewport = {"width":390,"height":844} if mobile else {"width":1280,"height":800}
  ctx = browser.new_context(viewport=viewport, device_scale_factor=1, is_mobile=mobile, has_touch=mobile,
                           reduced_motion="reduce" if mobile else "no-preference", accept_downloads=True)
  page = ctx.new_page()
  errors = []
  external = []
  page.on("pageerror",lambda err:errors.append(str(err)))
  page.on("request",lambda request:external.append(request.url) if not request.url.startswith(base) else None)
  def enter(variant):
   page.goto(base+f"/{variant}/axiom0-casino/floor/practice3d.html?lab=forklift")
   page.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace ready'")
  def timing():
   return page.evaluate("""() => new Promise(resolve => {let p, a=[];function f(t){if(p)a.push(t-p);p=t;if(a.length<45)requestAnimationFrame(f);else{a.sort((x,y)=>x-y);resolve(Object.fromEntries([.5,.95,.99].map(q=>['p'+Math.round(q*100),+a[Math.floor(q*(a.length-1))].toFixed(1)])));}}requestAnimationFrame(f);})""")
  enter("baseline")
  baseline=timing()
  page.locator('#focus').click()
  page.evaluate('scrollTo(0,0)')
  page.screenshot(path=out/f"{profile}-baseline.png")
  enter("candidate")
  page.get_by_role("link",name="Pallet lift exercise").click()
  page.wait_for_function("document.querySelector('#view').dataset.forkHeight==='0.180'")
  candidate=timing()
  def act(direction, count=1):
   button=page.locator(f'[data-move="{direction}"]')
   for i in range(count):
    if mobile: button.tap()
    else: button.press("Enter")
  def perform():
   page.locator("#action").click()
  perform()
  assert page.locator("#progress").get_attribute("value")=="0"
  act("forward",21);perform()
  assert page.locator("#progress").get_attribute("value")=="1"
  act("back")
  assert "travel band" in page.locator("#feedback").inner_text()
  act("up",3)
  assert float(page.locator("#view").get_attribute("data-fork-height")) > .5
  page.locator('#focus').click()
  page.evaluate("scrollTo(0,0)")
  page.screenshot(path=out/f"{profile}-lift.png")
  act("back",6);act("rightTurn",10);act("forward",22);act("leftTurn",10);act("forward",7)
  perform()
  assert page.locator("#progress").get_attribute("value")=="1"
  act("down",3);perform()
  assert page.locator("#progress").get_attribute("value")=="2",page.locator("#feedback").inner_text()
  act("back",19);perform()
  assert page.locator("#progress").get_attribute("value")=="3"
  with page.expect_download() as dl:
   page.locator("#export").click()
  payload=json.loads(Path(dl.value.path()).read_text())
  assert payload["trainingOnly"] and payload["run"]["completed"] and payload["run"]["collisions"]==0
  assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
  page.locator("#reset").click()
  assert page.locator("#progress").get_attribute("value")=="0"
  assert not errors and not external,(errors,external)
  renderer=page.locator("#view").evaluate("c=>{const gl=c.getContext('webgl2');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}")
  records.append({"profile":profile,"browser":browser.version,"viewport":viewport,"renderer":renderer,"baselineRafMs":baseline,"candidateRafMs":candidate,"samplesPerScene":45,"completed":True,"touch":mobile,"noOverflow":True,"errors":errors,"externalRequests":external})
  print(records[-1],flush=True)
  ctx.close()
 ctx=browser.new_context()
 page=ctx.new_page()
 page.add_init_script("const orig=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return /^webgl/.test(t)?null:orig.call(this,t,...a)}")
 page.goto(base+"/candidate/axiom0-casino/floor/practice3d.html?lab=forklift&exercise=lift")
 page.wait_for_function("document.querySelector('#graphics').textContent.includes('unavailable')")
 assert page.locator("#action").is_disabled()
 records.append({"profile":"no-WebGL","actionDisabled":True})
 ctx.close()
 browser.close()
(out/"report.json").write_text(json.dumps(records,indent=2))
