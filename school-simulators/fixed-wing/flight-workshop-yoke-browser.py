"""Paired local actual WebGL2 yoke support and inherited interactions; no live game or feeds."""
import json, math, os, platform, threading
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright

OUT=Path("fixed-wing-yoke-evidence"); OUT.mkdir(exist_ok=True)
PROBE=Path("school-simulators/fixed-wing/flight-workshop-yoke-geometry.mjs").read_text().replace("export function","function",1)
PROBE+="\nwindow.__yokeProbe=()=>({...measureYoke(THREE,panel,yoke),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles});\n"
class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path=="/blank.html":
            self.send_response(200);self.send_header("Content-Type","text/html");self.end_headers();self.wfile.write(b"<!doctype html><title>Local history test</title>");return
        self.path=self.path.replace("/simulation-lab/","/casino-floor/",1)
        if self.path=="/casino-floor/flight-workshop.js":
            data=(Path(self.directory)/"casino-floor/flight-workshop.js").read_bytes()+b"\n"+PROBE.encode()
            self.send_response(200);self.send_header("Content-Type","text/javascript");self.send_header("Content-Length",str(len(data)));self.end_headers();self.wfile.write(data);return
        super().do_GET()
    def log_message(self,*args):pass
def serve(d):
    s=ThreadingHTTPServer(("127.0.0.1",0),partial(Handler,directory=d))
    threading.Thread(target=s.serve_forever,daemon=True).start()
    return f"http://127.0.0.1:{s.server_port}"
parent=serve(os.environ["FW_PARENT"])
candidate=serve("dist-school-preview")
results=[]
def tick(p):return int(p.locator("#ticks").inner_text())
def active(p,code):return p.locator(f'[data-key="{code}"]').evaluate("b=>b.classList.contains('active')")
def wait_tick(p,n):p.wait_for_function("n=>Number(document.querySelector('#ticks').textContent)>n",arg=n)
def press(p,id,m):
    el=p.locator(id)
    (el.tap if m else el.click)()
def screenshot(p,n):p.screenshot(path=OUT/(n+".jpg"),quality=75,full_page=True)
def timing(p):
    return p.evaluate("""()=>new Promise(resolve=>{let prior,skip=12;const a=[];
      function f(t){if(skip-->0){requestAnimationFrame(f);return}
      if(prior!==undefined)a.push(t-prior);prior=t;
      if(a.length<30)requestAnimationFrame(f);else{a.sort((x,y)=>x-y);resolve([.5,.95,.99].map(q=>+a[Math.ceil(q*a.length)-1].toFixed(1)))}}requestAnimationFrame(f)})""")
def center(p,code):
    el=p.locator(f'[data-key="{code}"]');el.scroll_into_view_if_needed();box=el.bounding_box()
    return (box["x"]+box["width"]/2,box["y"]+box["height"]/2)
def touch_point(x,y,i):return {"x":x,"y":y,"id":i}

with sync_playwright() as w:
    exe=os.environ.get("CHROMIUM_EXECUTABLE")
    browser=w.chromium.launch(executable_path=exe,headless=True,ignore_default_args=["--disable-back-forward-cache"],args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
    for mobile in (False,True):
        profile="mobile-reduced-motion" if mobile else "desktop"
        size={"width":390,"height":844} if mobile else {"width":1280,"height":800}
        for is_candidate,url in ((False,parent),(True,candidate)):
            label=profile+("-candidate" if is_candidate else "-parent")
            ctx=browser.new_context(viewport=size,device_scale_factor=1,has_touch=mobile,is_mobile=mobile,reduced_motion="reduce" if mobile else "no-preference",accept_downloads=True)
            p=ctx.new_page();p.set_default_timeout(20000);errors=[];external=[]
            p.on("pageerror",lambda e:errors.append(str(e)))
            p.on("request",lambda r:external.append(r.url) if not r.url.startswith((parent,candidate,"blob:","data:")) else None)
            p.add_init_script("window.__historyProbe={id:Math.random(),persisted:false};addEventListener('pageshow',e=>{window.__historyProbe.persisted=e.persisted;});")
            p.goto(url+"/simulation-lab/flight-workshop.html");p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace ready'")
            renderer=p.locator("#view").evaluate("c=>{const gl=c.getContext('webgl2');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}")
            geom=p.evaluate("window.__yokeProbe()")
            assert geom["samples"]==81 and geom["contact"]==(81 if is_candidate else 0),geom
            assert geom["meshes"]==(17 if is_candidate else 16),geom
            if is_candidate:assert geom["minContain"]>=.012-1e-7 and geom["minScreen"]>.046 and geom["gripGap"]>.16,geom
            idle=timing(p);screenshot(p,label+"-idle")
            press(p,"#start",mobile);wait_tick(p,3)
            row={"profile":profile,"variant":"candidate" if is_candidate else "parent","browser":browser.version,"os":platform.platform(),"viewport":size,"dpr":1,"renderer":renderer,"idleRafMs":idle,"sampleCount":30,"geometry":geom}
            if not mobile:
                x,y=center(p,"KeyR");p.mouse.move(x,y);p.mouse.down(button="right");row["rightActive"]=active(p,"KeyR");p.mouse.up(button="right")
                p.mouse.move(x,y);p.mouse.down(button="left");p.mouse.down(button="right");p.mouse.up(button="left");p.mouse.move(x+1,y)
                row["chordLeftReleasedActive"]=active(p,"KeyR");p.mouse.up(button="right")
                b=p.locator('[data-key="KeyR"]');b.focus();p.keyboard.down("Space");p.keyboard.down("Enter");p.keyboard.up("Space")
                row["enterStillOwns"]=active(p,"KeyR");p.keyboard.up("Enter");assert not active(p,"KeyR")
                if True:assert not row["rightActive"] and not row["chordLeftReleasedActive"] and row["enterStillOwns"],row
                p.locator("#view").focus();p.keyboard.down("KeyS");p.wait_for_timeout(400);p.keyboard.up("KeyS")
            else:
                # two real CDP contacts, two axes; no synthetic event objects
                center(p,"KeyS");center(p,"KeyD")
                x,y=center(p,"KeyS");u,v=center(p,"KeyD")
                assert 0<=y<size["height"] and 0<=v<size["height"]
                cdp=ctx.new_cdp_session(p)
                cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[touch_point(x,y,1)]})
                cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[touch_point(x,y,1),touch_point(u,v,2)]})
                p.wait_for_timeout(350)
                row["twoTouchAxes"]=active(p,"KeyS") and active(p,"KeyD");assert row["twoTouchAxes"]
                cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
                assert not active(p,"KeyS") and not active(p,"KeyD");cdp.detach()
            # Freeze receipt, allow reference to evolve, then recover a latest delivered sample.
            press(p,"#freeze",mobile);old=p.locator("#sample-tick").inner_text()
            wait_tick(p,tick(p)+10);assert p.locator("#sample-tick").inner_text()==old
            assert "SIMULATED STALE" in p.locator("#fault").inner_text()
            screenshot(p,label+"-held");press(p,"#restore",mobile);assert int(p.locator("#sample-tick").inner_text())>int(old)
            row["activeRafMs"]=timing(p)
            # Deterministic lifecycle boundary in actual rendering context. Synthetic events
            # exercise listeners; actual navigation is a separate observed test below.
            p.evaluate("dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}))")
            hiddenTick=tick(p);p.wait_for_timeout(200)
            row["syntheticHidePaused"]="Paused" in p.locator("#mode").inner_text()
            p.evaluate("dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}))")
            p.wait_for_timeout(150);row["syntheticShowTickUnchanged"]=tick(p)==hiddenTick
            row["syntheticShowResumeEnabled"]=p.locator("#resume").is_enabled()
            if True:
                assert row["syntheticHidePaused"] and row["syntheticShowTickUnchanged"] and row["syntheticShowResumeEnabled"],row
                press(p,"#resume",mobile);wait_tick(p,hiddenTick+2)
                press(p,"#pause",mobile)
                with p.expect_download() as dl:press(p,"#export",mobile)
                receipt=json.loads(Path(dl.value.path()).read_text())
                assert receipt["mode"]=="paused" and receipt["source"]=="synthetic"
                assert receipt["tick"]==tick(p) and receipt["instrument"]["sequence"]>0
                assert receipt["eventHistoryComplete"] and receipt["traceDropped"]==0
                row["receiptTick"]=receipt["tick"]
                # Separate actual history navigation; BFCache eligibility is browser dependent.
                before=p.evaluate("window.__historyProbe.id");beforeTick=tick(p);p.goto(url+"/blank.html")
                p.go_back();p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace ready'")
                probe=p.evaluate("window.__historyProbe")
                row["actualHistoryPersisted"]=probe["persisted"] and probe["id"]==before
                if row["actualHistoryPersisted"]:
                    assert tick(p)==beforeTick and p.locator("#resume").is_enabled()
                    press(p,"#resume",mobile);wait_tick(p,beforeTick)
                else:
                    # A reload isn't a BFCache recovery; verify fresh entry, don't count it.
                    assert p.locator("#start").is_enabled(),probe
                    press(p,"#start",mobile);wait_tick(p,3)
                p.locator("#camera").select_option("chase");screenshot(p,label+"-exterior")
                assert p.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
                p.locator("#camera").select_option("cockpit")
                p.locator("#view").evaluate("c=>c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()")
                p.wait_for_function("document.querySelector('#graphics').textContent.startsWith('3D unavailable')")
                assert p.locator("#resume").is_disabled() and p.locator("#export").is_disabled()
                row["contextLossFailClosed"]=True
                p.reload();p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace ready'")
                assert p.locator("#start").is_enabled() and tick(p)==0
                row["reloadFresh"]=True
            row["errors"]=errors;row["external"]=external;assert not errors and not external,row
            results.append(row);(OUT/"results.json").write_text(json.dumps(results,indent=2))
            print(label,json.dumps(row),flush=True);ctx.close()
    browser.close()
