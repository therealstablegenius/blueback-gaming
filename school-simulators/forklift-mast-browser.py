"""Run from directory containing parent/ and candidate/ school-only preview builds."""
import json, os, time, threading
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright

out=Path(os.getenv("MAST_EVIDENCE","evidence"));out.mkdir(exist_ok=True)
server=ThreadingHTTPServer(("127.0.0.1",0),SimpleHTTPRequestHandler)
threading.Thread(target=server.serve_forever,daemon=True).start()
origin=f"http://127.0.0.1:{server.server_port}"
records=[]
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_EXECUTABLE"),args=["--no-sandbox","--disable-dev-shm-usage","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
 for mobile in [False,True]:
  profile="touch" if mobile else "desktop"
  viewport={"width":390,"height":844} if mobile else {"width":1280,"height":800}
  ctx=browser.new_context(viewport=viewport,device_scale_factor=1,is_mobile=mobile,has_touch=mobile,reduced_motion="reduce" if mobile else "no-preference",accept_downloads=True)
  p=ctx.new_page();errors=[];external=[]
  p.on("pageerror",lambda err:errors.append(str(err)))
  p.on("request",lambda req:external.append(req.url) if not req.url.startswith(origin+"/") else None)
  def enter(v):
   p.goto(f"{origin}/{v}/dist-school-preview/casino-floor/practice3d.html?lab=forklift")
   p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace ready'")
   p.get_by_role("link",name="Pallet lift exercise").click()
   p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace ready'")
  def raf():
   return p.evaluate("""() => new Promise(resolve=>{let prev,a=[];function f(t){if(prev!==undefined)a.push(t-prev);prev=t;if(a.length<45)requestAnimationFrame(f);else{a.sort((x,y)=>x-y);resolve(Object.fromEntries([.5,.95,.99].map(q=>['p'+Math.round(q*100),a[Math.ceil(q*a.length)-1]])))} }requestAnimationFrame(f)})""")
  def act(direction,n=1):
   b=p.locator(f'[data-move="{direction}"]')
   for _ in range(n):
    if mobile:b.tap()
    else:b.press("Enter")
  def export():
   with p.expect_download() as d:p.locator("#export").click()
   return json.loads(Path(d.value.path()).read_text())["run"]
  def shot(name):
   p.locator("#focus").click()
   p.evaluate("scrollTo(0,0)")
   p.screenshot(path=out/f"{profile}-{name}.png")
  enter("parent");before=raf();shot("before")
  enter("candidate");after=raf();shot("after")
  act("forward",21);held=export();act("forward");blocked=export()
  assert blocked["clearance"]["part"]=="chassis"
  assert blocked["clearance"]["fixture"]=="pallet"
  assert blocked["objects"]==held["objects"] and blocked["distance"]==held["distance"]
  p.locator("#action").click();attached=export();assert attached["cargo"]=="pallet" and attached["objects"]["pallet"]==held["objects"]["pallet"]
  act("up",3);shot("raised")
  act("back",6);act("rightTurn",10);act("forward",22);act("leftTurn",10);act("forward",7);act("down",3)
  prev=export();p.locator("#action").click();deposited=export()
  assert deposited["cargo"] is None and deposited["objects"]["pallet"]=={**prev["objects"]["pallet"],"y":0}
  act("forward");blocked=export();assert blocked["clearance"]["fixture"]=="pallet" and blocked["objects"]==deposited["objects"]
  act("back",19);p.locator("#action").click();assert export()["completed"]
  assert p.evaluate("document.documentElement.scrollWidth<=innerWidth+1") and not errors and not external,(errors,external)
  renderer=p.locator("#view").evaluate("""c=>{const gl=c.getContext('webgl2'),e=gl.getExtension('WEBGL_debug_renderer_info');return {renderer:e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):'unknown',width:c.width,height:c.height}}""")
  rec={"profile":profile,"browser":browser.version,"viewport":viewport,"renderer":renderer,"beforeRafMs":before,"afterRafMs":after,"rafSampleCount":45,"complete":True,"pickupAndDepositNoSnap":True,"collisionPoseHeld":True,"noOverflow":True,"errors":errors,"external":external,"reducedMotion":mobile}
  if not mobile:
   lost=p.evaluate("()=>{const e=document.querySelector('#view').getContext('webgl2').getExtension('WEBGL_lose_context');if(!e)return false;e.loseContext();return true}")
   if lost:
    p.wait_for_function("document.querySelector('#graphics').textContent.includes('interrupted')")
    assert p.locator("#action").is_disabled();p.reload();p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace ready'")
    rec["contextRecovery"]="reload resets exercise; no state restoration claim"
  records.append(rec);print(json.dumps(rec),flush=True);ctx.close()
 browser.close()
(out/"mast-browser.json").write_text(json.dumps(records,indent=2)+"\n")
