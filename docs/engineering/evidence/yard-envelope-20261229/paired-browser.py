"""Read-only local room preview, same browser/viewport on exact source parent and candidate.
Usage: python paired-browser.py BASELINE_FLOOR CANDIDATE_FLOOR EVIDENCE_DIR
Each floor contains the original yard modules/assets plus existing pinned Three r170.
No production URLs, install, account, or feed requests. Requires existing Python Playwright/browser.
"""
import json, os, sys, time, threading, functools, statistics
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright

baseline, candidate, out = map(Path, sys.argv[1:])
out.mkdir(parents=True, exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_): pass

def quantiles(samples):
    vals=sorted(samples)
    return {"n":len(vals),**{f"p{int(q*100)}":round(vals[int(q*(len(vals)-1))],3) for q in [.5,.95,.99]}} if vals else {"n":0}
def read(page):
    return page.locator("canvas").evaluate("(c)=>({...c.dataset,width:c.width,height:c.height})")
def wait_state(page,state):
    page.wait_for_function("s=>document.querySelector('canvas').dataset.state===s",arg=state,timeout=90000)
def wait_draw(page):
    page.wait_for_function("()=>Number(document.querySelector('canvas').dataset.drawCalls)>0",timeout=40000)
def timing_begin(page):
    page.evaluate("""()=>{window.__raf=[];let last=performance.now(),start=last;function f(t){window.__raf.push(t-last);last=t;if(t-start<1500)requestAnimationFrame(f)}requestAnimationFrame(f)}""")
def save(page,name):
    page.screenshot(path=str(out/(name+".jpg")),type="jpeg",quality=69,full_page=True)
def download(page):
    with page.expect_download(timeout=10000) as d: page.locator("#export").click()
    return json.loads(Path(d.value.path()).read_text())

results={}
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH","/tmp/chromium"), args=["--no-sandbox","--disable-dev-shm-usage","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-background-networking"])
    for label,folder,tick in [("parent",baseline,880),("candidate",candidate,884)]:
        server=ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Quiet,directory=str(folder.resolve())))
        threading.Thread(target=server.serve_forever,daemon=True).start()
        origin=f"http://127.0.0.1:{server.server_port}"
        for profile,mobile in [("desktop",False),("mobile",True)]:
            c=browser.new_context(viewport={"width":390 if mobile else 1280,"height":844 if mobile else 800},device_scale_factor=2 if mobile else 1,is_mobile=mobile,has_touch=mobile,reduced_motion="reduce" if mobile else "no-preference",accept_downloads=True)
            page=c.new_page(); errors=[]; external=[]
            c.route("**/*",lambda route:route.continue_() if route.request.url.startswith(origin+"/") else (external.append(route.request.url),route.abort()))
            page.on("pageerror",lambda error:errors.append(str(error)))
            start=time.monotonic(); page.goto(origin+"/yard-clearance.html",wait_until="domcontentloaded"); wait_draw(page); load=round((time.monotonic()-start)*1000)
            assert page.locator("#start").is_enabled()
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+2")
            save(page,label+"-"+profile+"-ready")
            page.locator("#scenario").select_option("obstructed")
            if mobile:
                page.locator("#start").tap();control=page.locator("[data-key=KeyW]");control.scroll_into_view_if_needed();b=control.bounding_box()
                cdp=c.new_cdp_session(page);cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[{"x":b["x"]+b["width"]/2,"y":b["y"]+b["height"]/2}]})
            else:
                page.locator("#start").click();page.keyboard.down("w")
            timing_begin(page);wait_state(page,"CONTACT")
            if mobile:cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
            else:page.keyboard.up("w")
            page.wait_for_function("document.querySelector('canvas').dataset.witness==='true'")
            contact=read(page); assert int(contact["ticks"])>=214; assert "Previous pose held" in page.locator("#status").inner_text()
            result=download(page);assert result["hit"]["tick"]==int(contact["ticks"]) and result["sweep"]["state"]=="CONTACT"
            intervals=page.evaluate("window.__raf.slice(1)");save(page,label+"-"+profile+"-contact")
            page.locator("#reset").click();wait_state(page,"READY");assert read(page)["witness"]=="false"
            # Run full nominal gate on desktop. On mobile exercise interrupted context after touch contact.
            complete=None
            if not mobile:
                page.locator("#scenario").select_option("clear");page.locator("#start").click();page.keyboard.down("w");wait_state(page,"CLEAR");page.keyboard.up("w")
                complete=read(page);assert int(complete["ticks"])>=tick;assert "passed through the gate opening" in page.locator("#status").inner_text()
                receipt=download(page);assert receipt["ticks"]==int(complete["ticks"]) and receipt["status"]=="CLEAR"
                save(page,label+"-"+profile+"-clear")
                page.locator("#reset").click()
            page.wait_for_function("document.querySelector('canvas').dataset.state==='READY'")
            lost=page.evaluate("""()=>{const gl=document.querySelector('canvas').getContext('webgl2'),e=gl?.getExtension('WEBGL_lose_context');if(!e)return false;window.__lost=e;e.loseContext();return true;}""")
            assert lost
            page.wait_for_function("document.querySelector('#graphics').textContent.includes('interrupted')")
            assert page.locator("#start").is_disabled()
            page.evaluate("window.__lost.restoreContext()")
            page.wait_for_function("document.querySelector('#graphics').textContent.includes('ready')",timeout=30000)
            assert page.locator("#start").is_enabled()
            page.locator("#reset").click();wait_state(page,"READY");wait_draw(page)
            save(page,label+"-"+profile+"-recovered")
            assert not errors,errors;assert not external,external
            results[label+"-"+profile]={"version":browser.version,"viewport":("390x844 DPR2 cap1.5" if mobile else "1280x800 DPR1"),"firstDrawMs":load,"activeRafMs":quantiles(intervals),"contact":contact,"clear":complete,"contextLossRestoreReset":True,"pageErrors":errors,"external":external}
            print(label,profile,results[label+"-"+profile],flush=True)
            c.close()
        # Test no-WebGL fallback without external access.
        c=browser.new_context()
        c.add_init_script("""(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return t.startsWith('webgl')?null:original.call(this,t,...a)}})()""")
        page=c.new_page();page.goto(origin+"/yard-clearance.html");page.wait_for_function("document.querySelector('#graphics').textContent.includes('unavailable')");assert page.locator("#start").is_disabled();c.close()
        results[label+"-fallback"]=True
        server.shutdown();server.server_close()
    browser.close()
(out/"browser-results.json").write_text(json.dumps(results,indent=2))
