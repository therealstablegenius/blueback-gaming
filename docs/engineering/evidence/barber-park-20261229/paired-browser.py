"""Paired exact-preview evidence, local-only; screenshot inspection still required."""
import json, os, threading
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright

out=Path(os.environ.get("BARBER_PARK_OUT","barber-park-evidence"))
out.mkdir(parents=True,exist_ok=True)
def serve(folder):
    class Handler(SimpleHTTPRequestHandler):
        def log_message(self,*args): pass
    server=ThreadingHTTPServer(("127.0.0.1",0),partial(Handler,directory=folder))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    return "http://127.0.0.1:"+str(server.server_port)

urls=[("parent",serve(os.environ["BASELINE_PREVIEW"])),("candidate",serve(os.environ["CANDIDATE_PREVIEW"]))]
results=[]
with sync_playwright() as pw:
    args=["--no-sandbox","--use-angle=swiftshader","--enable-unsafe-swiftshader"]
    browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_EXECUTABLE") or None,args=args)
    for label,url in urls:
        for mode,w,h,dpr,reduced in [("desktop",1280,800,1,"no-preference"),("mobile",390,844,2,"reduce")]:
            ctx=browser.new_context(viewport={"width":w,"height":h},device_scale_factor=dpr,has_touch=mode=="mobile",is_mobile=mode=="mobile",reduced_motion=reduced,accept_downloads=True)
            page=ctx.new_page();errors=[];external=[]
            page.on("pageerror",lambda e:errors.append(str(e)))
            def route_request(route):
                if route.request.url.startswith(url+"/"): route.continue_()
                else: external.append(route.request.url);route.abort()
            page.route("**/*",route_request)
            page.goto(url+"/casino-floor/barber-chair.html",wait_until="domcontentloaded")
            page.wait_for_function("document.querySelector('#render-status').textContent.includes('event-driven')")
            canvas=page.locator("#view")
            attr=lambda name:canvas.get_attribute("data-"+name)
            action=lambda id:page.locator("#"+id).tap() if mode=="mobile" else page.locator("#"+id).click()
            def shot(label2): canvas.screenshot(path=out/(label+"-"+mode+"-"+label2+".png"))
            shot("parked-start")
            assert attr("powered")=="false"
            page.wait_for_timeout(250);f0=int(attr("frames"));page.wait_for_timeout(500)
            idle=int(attr("frames"))-f0
            assert idle==0,("unexpected idle draws",idle)
            action("cape")
            for grade in ["1","2","3"]:
                page.locator("#grade").select_option(grade);assert attr("powered")=="false"
                action("power");assert attr("powered")=="true";shot("engaged-"+grade)
                action("power");assert attr("powered")=="false";shot("parked-"+grade)
            page.locator("#grade").select_option("2");action("power");action("right-step")
            assert attr("match")=="49"
            action("turn-right");assert attr("powered")=="false";shot("parked-indexed")
            page.locator("#lift").focus();page.keyboard.press("End");assert attr("height")=="4"
            action("crown");action("power");assert attr("powered")=="true"
            page.evaluate("window.dispatchEvent(new Event('blur'))");assert attr("powered")=="false"
            # Explicitly park when graphics context is lost; state survives renderer reinitialization.
            action("power");page.evaluate("""()=>{const gl=document.querySelector('#view').getContext('webgl2');window.__barberLose=gl.getExtension('WEBGL_lose_context');if(!window.__barberLose)throw Error('context-loss extension unavailable');window.__barberLose.loseContext()}""")
            page.wait_for_function("document.querySelector('#render-status').textContent.includes('interrupted')")
            assert attr("powered")=="false"
            page.wait_for_timeout(200);page.evaluate("window.__barberLose.restoreContext()")
            page.wait_for_function("document.querySelector('#render-status').textContent.includes('event-driven')",timeout=15000)
            assert attr("powered")=="false" and attr("match")=="49";shot("parked-recovered")
            with page.expect_download() as download:
                action("export")
            log=json.loads(Path(download.value.path()).read_text())
            assert log["fictional"] is True and log["totals"]["match"]==49 and len(log["patches"])==5
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
            graphics=page.evaluate("""()=>{const gl=document.querySelector('#view').getContext('webgl2');const e=gl.getExtension('WEBGL_debug_renderer_info');return {renderer:e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight]}}""")
            assert not errors and not external,(errors,external)
            results.append({"build":label,"mode":mode,"viewport":[w,h],"dpr":dpr,"reducedMotion":reduced,"graphics":graphics,"idleDraws500ms":idle,"triangles":attr("triangles"),"instances":attr("instances"),"calls":attr("draw-calls"),"contextRecovery":True,"localExport":True,"errors":errors,"externalRequests":external})
            (out/"results.json").write_text(json.dumps(results,indent=2))
            ctx.close()
    browser.close()
    # No-WebGL fallback is explicitly not 3D. No real tool or student data.
    browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_EXECUTABLE") or None,args=["--no-sandbox","--disable-webgl"])
    p=browser.new_page(viewport={"width":390,"height":844})
    url=urls[1][1]
    p.route("**/*",lambda r:r.continue_() if r.request.url.startswith(url+"/") else r.abort())
    p.goto(url+"/casino-floor/barber-chair.html")
    p.wait_for_function("document.querySelector('#render-status').textContent.includes('3D unavailable')")
    assert p.locator("#fallback").is_visible()
    p.screenshot(path=out/"candidate-no-webgl.png")
    browser.close()
