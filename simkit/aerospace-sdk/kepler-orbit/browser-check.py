"""Loopback-only qualification. Usage: python browser-check.py <three.module.js> <evidence_dir>."""
import argparse, functools, hashlib, http.server, json, pathlib, shutil, tempfile, threading
from playwright.sync_api import sync_playwright

parser=argparse.ArgumentParser()
parser.add_argument("three",type=pathlib.Path)
parser.add_argument("evidence",type=pathlib.Path)
parser.add_argument("--chromium",default="/usr/bin/chromium")
args=parser.parse_args()
args.evidence.mkdir(parents=True,exist_ok=True)
assert hashlib.sha256(args.three.read_bytes()).hexdigest()=="ce1fa418de16a19495a9f72495580e3015d7745c296d3ce0485897f902ddedfb", "expected pinned Three r170 build"
src=pathlib.Path(__file__).resolve().parent
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*_): pass
data=[]
with tempfile.TemporaryDirectory() as tmp:
    stage=pathlib.Path(tmp)
    for name in ["fixture.html","fixture.mjs","orbit.mjs"]:
        shutil.copy(src/name,stage/name)
    shutil.copytree(src/"vendor",stage/"vendor")
    shutil.copy(args.three,stage/"three.module.js")
    server=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Quiet,directory=tmp))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    base=f"http://127.0.0.1:{server.server_port}"
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=args.chromium,headless=True,args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        for kind,mobile,size in [("desktop",False,{"width":1100,"height":760}),("touch",True,{"width":390,"height":844})]:
            pair=[]
            for mode in ["circle","ellipse"]:
                context=browser.new_context(viewport=size,is_mobile=mobile,has_touch=mobile,device_scale_factor=1,reduced_motion="reduce")
                page=context.new_page()
                errors=[]; outside=[]
                page.on("pageerror",lambda e:errors.append(str(e)))
                page.on("console",lambda msg: errors.append(msg.text) if msg.type=="error" else None)
                def route(r):
                    if r.request.url.startswith(base+"/"): r.continue_()
                    else: outside.append(r.request.url);r.abort()
                page.route("**/*",route)
                tier="low" if mobile else "high"
                page.goto(f"{base}/fixture.html?model={mode}&tier={tier}")
                page.wait_for_function("() => window.__orbitFixture?.drawCalls > 0")
                page.wait_for_function("() => window.__orbitFixture.cameraProjection?.length === 16")
                page.wait_for_timeout(120)
                def state(): return page.evaluate("window.__orbitFixture")
                start=state(); assert start["phase"]==0 and not start["fallback"]
                assert start["three"]=="170" and start["segments"]==(64 if mobile else 256)
                assert start["lines"]==start["segments"]+2 and start["drawCalls"]==4
                assert all(abs(x-y)<1e-12 for x,y in zip(start["marker"],[start["positionMeters"][0]/1e8,start["positionMeters"][2]/1e8,-start["positionMeters"][1]/1e8]))
                for selector in ["#back","#next","#reset"]:
                    b=page.locator(selector).bounding_box()
                    assert b["width"]>=48 and b["height"]>=48
                assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
                if mobile:
                    page.locator("#next").tap()
                else:
                    page.locator("#next").focus();page.keyboard.press("Enter")
                assert state()["phase"]==1
                if mobile: page.locator("#next").tap()
                else: page.keyboard.press("Enter")
                assert state()["phase"]==2
                at_half=state()
                expected=1e9 if mode=="circle" else 1.38e9
                assert abs(at_half["radiusMeters"]-expected)<.001
                # Capture the same time, camera, focus, viewport and tier.
                page.locator("#next").blur()
                page.screenshot(path=str(args.evidence/f"{kind}-{mode}.jpg"),type="jpeg",quality=85)
                if mobile: page.locator("#back").tap();page.locator("#reset").tap()
                else: page.locator("#back").focus();page.keyboard.press("Enter");page.locator("#reset").focus();page.keyboard.press("Enter")
                assert state()["phase"]==0 and state()["positionMeters"]==start["positionMeters"]
                assert not errors,errors
                assert not outside,outside
                entry={"device":kind,"mode":mode,"start":start,"half":at_half,"errors":errors,"outsideRequests":outside}
                pair.append(entry);data.append(entry);context.close()
            assert pair[0]["half"]["cameraProjection"]==pair[1]["half"]["cameraProjection"]
            assert pair[0]["half"]["camera"]==pair[1]["half"]["camera"]
            assert pair[0]["half"]["drawCalls"]==pair[1]["half"]["drawCalls"]
        # Independently exercise medium tier, explicit context loss, numeric
        # continuity, and a clean reload of the lab (not game-state recovery).
        page=browser.new_page(viewport={"width":800,"height":700})
        page.goto(f"{base}/fixture.html?model=ellipse&tier=medium")
        page.wait_for_function("() => window.__orbitFixture?.drawCalls > 0")
        medium=page.evaluate("window.__orbitFixture")
        assert medium["segments"]==128 and medium["lines"]==130
        page.locator("#next").click()
        page.evaluate("document.querySelector('canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()")
        page.wait_for_function("() => window.__orbitFixture?.fallback === true")
        assert page.locator("#fallback").is_visible()
        assert not page.locator("canvas").is_visible()
        page.locator("#next").click()
        assert page.evaluate("window.__orbitFixture.phase")==2
        assert page.evaluate("window.__orbitFixture.drawCalls") is None
        page.reload()
        page.wait_for_function("() => window.__orbitFixture?.drawCalls > 0")
        assert page.evaluate("window.__orbitFixture.phase")==0
        data.append({"mode":"ellipse","device":"medium desktop context-loss/reload","initial":medium,"numericFallbackPhase":2,"reloadPhase":0})
        browser.close()
        browser=pw.chromium.launch(executable_path=args.chromium,headless=True,args=["--no-sandbox","--disable-webgl"])
        page=browser.new_page(viewport={"width":390,"height":844},has_touch=True)
        page.goto(f"{base}/fixture.html?model=ellipse&tier=low")
        page.wait_for_function("() => window.__orbitFixture?.fallback === true")
        page.locator("#next").tap();assert page.evaluate("window.__orbitFixture.phase")==1
        assert page.locator("#fallback").is_visible()
        data.append({"mode":"ellipse","device":"no-WebGL emulated touch","fallback":True,"phase":1})
        browser.close()
    server.shutdown()
(args.evidence/"browser-results.json").write_text(json.dumps(data,indent=2)+"\n")
print("6/6 local Chromium checks: 4 desktop/touch WebGL comparison cases, medium context-loss/reload, and touch numeric fallback.")
