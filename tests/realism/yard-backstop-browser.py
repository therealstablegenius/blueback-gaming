"""Local paired desktop/real Chromium emulated-touch QA; no production requests."""
import argparse, functools, http.server, json, pathlib, threading
from playwright.sync_api import sync_playwright

P=argparse.ArgumentParser()
P.add_argument('parent');P.add_argument('candidate');P.add_argument('output')
args=P.parse_args()
out=pathlib.Path(args.output);out.mkdir(parents=True,exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*_): pass
    def do_GET(self):
        if self.path=='/favicon.ico':
            self.send_response(204);self.end_headers();return
        return super().do_GET()
def check(browser, label, root, touch):
    # Only test copies are instrumented for identical asset-camera rendering.
    game=pathlib.Path(root)/'court-3d.js'
    original=game.read_text()
    game.write_text(original+"""
window.__yardQA = {
  gl: () => ({ version: renderer.getContext().getParameter(renderer.getContext().VERSION), calls: renderer.info.render.calls, triangles: renderer.info.render.triangles }),
  mount: () => {
    const c = new THREE.PerspectiveCamera(43, camera.aspect, .05, 100);
    c.position.set(4.1, 4.2, -14.0); c.lookAt(0, 3.43, -14.25);
    renderer.render(scene,c);
  }
};
""")
    server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=root))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    base=f'http://127.0.0.1:{server.server_port}'
    context=browser.new_context(viewport={'width':390,'height':844} if touch else {'width':1280,'height':800},device_scale_factor=1,is_mobile=touch,has_touch=touch,reduced_motion='reduce')
    page=context.new_page(); errors=[]; http_errors=[]; external=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('response',lambda r:http_errors.append([r.status,r.url]) if r.status>=400 else None)
    def route(r):
        if r.request.url.startswith(base+'/'):r.continue_()
        else:external.append(r.request.url);r.abort()
    page.route('**/*',route)
    try:
        page.goto(base+'/court-3d.html?kit=off'+('&quality=low' if touch else ''),wait_until='load',timeout=120000)
        page.wait_for_function('!!window.YARD && !!window.__yardQA',timeout=120000)
        page.evaluate('YARD.freeze=true')
        page.wait_for_timeout(200)
        page.evaluate('YARD.step(1/60);YARD.render()')
        page.screenshot(path=str(out/f'{label}-game.png'),timeout=120000)
        page.evaluate('__yardQA.mount()')
        page.screenshot(path=str(out/f'{label}-mount.png'),timeout=120000)
        stats=page.evaluate('__yardQA.gl()')
        page.evaluate('''() => {
          YARD.render(); window.__events=[];
          YARD.bus.on("yard", e => window.__events.push(e.kind));
          // Verify only that the test listener can observe its own probe; do
          // not include the probe in actual gameplay event measurements.
          YARD.bus.emit("yard",{kind:"qa-listener-probe"});
          window.__probeSeen=window.__events.includes("qa-listener-probe");
          window.__events.length=0;
        }''')
        if touch:
            pos=page.locator('#shoot').bounding_box(); x=pos['x']+pos['width']/2;y=pos['y']+pos['height']/2
            cdp=context.new_cdp_session(page)
            cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
            assert page.locator('#meter').evaluate('(x)=>x.classList.contains("on")')
            page.evaluate('YARD.step(.9*YARD.SWEET)')
            cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        else:
            page.keyboard.down('Space')
            assert page.locator('#meter').evaluate('(x)=>x.classList.contains("on")')
            page.evaluate('YARD.step(.9*YARD.SWEET)')
            page.keyboard.up('Space')
        assert page.locator('#shots').inner_text()=='1'
        readings=page.evaluate('''() => {
          for(let i=0;i<480&&YARD.ball.live;i++) YARD.step(1/60);
          YARD.render(); return {score:{...YARD.score}, events:window.__events, probeSeen:window.__probeSeen, side:YARD.ball.side};
        }''')
        # The pinned baseline scored normally but the observation listener delivered
        # no yard tokens in the first hosted run. Preserve that evidence and
        # require exact candidate parity, rather than claiming an event gate passed.
        assert readings['score']['shots']==1 and readings['score']['home']==2,readings
        page.locator('#menu summary').click()
        page.locator('[data-cam="broadcast"]').click()
        page.evaluate('YARD.step(1/60);YARD.render()')
        page.locator('#menu summary').click()
        page.locator('#switch').click()
        assert page.evaluate('YARD.ball.side')==1
        assert not errors and not http_errors and not external,(errors,http_errors,external)
        return dict(case=label,stats=stats,readings=readings, switchedSide=1, errors=errors,http_errors=http_errors,external=external)
    finally:
        context.close();server.shutdown();server.server_close();game.write_text(original)
with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True,args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--no-sandbox'])
    data=[]
    for label,root in [('before',args.parent),('after',args.candidate)]:
        for touch in (False,True): data.append(check(browser,label+('-touch' if touch else '-desktop'),root,touch))
    result={'browser':browser.version,'cases':data}
    (out/'browser.json').write_text(json.dumps(result,indent=2))
    assert data[0]['readings']==data[2]['readings'] and data[1]['readings']==data[3]['readings'], 'score and observed yard events must match parent for each input mode'
    # These frames use identical asset camera and budgets; exact total visibility
    # may differ because the changed silhouette intersects the camera frustum.
    browser.close()
print(json.dumps(result,indent=2))
