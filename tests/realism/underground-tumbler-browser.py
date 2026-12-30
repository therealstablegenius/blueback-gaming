"""Exact Burning Spear source, loopback only; the temporary test hook exposes the actual renderer."""
import json, pathlib, sys, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright
root=pathlib.Path(sys.argv[1]).resolve()
out=pathlib.Path(sys.argv[2]).resolve();out.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
    def do_GET(self):
        if self.path=='/favicon.ico':
            self.send_response(204);self.end_headers();return
        super().do_GET()
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{srv.server_port}'
report=[]
def actual(browser,variant,touch):
    label=f'{variant}-{"touch" if touch else "desktop"}'
    ctx=browser.new_context(viewport={'width':390,'height':844} if touch else {'width':1280,'height':800},
        device_scale_factor=1,is_mobile=touch,has_touch=touch,reduced_motion='reduce')
    errors=[];bad=[];external=[]
    ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin+'/') else (external.append(r.request.url),r.abort()))
    p=ctx.new_page()
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    p.on('response',lambda r:bad.append([r.status,r.url]) if r.status>=400 else None)
    p.goto(f'{origin}/{variant}/underground.html?quality={"low" if touch else "high"}',wait_until='domcontentloaded')
    p.wait_for_function('window.UG && window.__ugTest?.renderer.info.render.frame>2',timeout=90000)
    assert p.evaluate('!__ugTest.renderer.getContext().isContextLost()')
    before=p.evaluate('UG.camera.position.z')
    if touch:
        p.locator('[data-move="w"]').tap()
    else:
        p.keyboard.press('w')
    p.wait_for_function('(z)=>UG.camera.position.z<z-.4',arg=before,timeout=20000)
    displacement=before-p.evaluate('UG.camera.position.z')
    p.get_by_role('button',name='Doors',exact=True).click()
    p.locator('#panel').wait_for(state='visible')
    links=p.locator('#panel a').evaluate_all('(links)=>links.map(a=>a.getAttribute("href"))')
    assert len(links)==9 and '/prison-sim' in links and '/cave-kit' in links and links[-1]=='/casino-floor/truth-ave.html?city=kc'
    p.get_by_role('button',name='Doors',exact=True).click()
    p.get_by_role('button',name='Roster',exact=True).click()
    assert p.locator('#panel .cells').count()==2
    p.get_by_role('button',name='Roster',exact=True).click()
    p.screenshot(path=str(out/f'{label}-play.png'))
    p.evaluate('__ugTest.setView()')
    p.wait_for_function('Math.abs(UG.camera.position.x-1.25)<1e-6 && Math.abs(UG.camera.rotation.x+.48)<1e-6')
    p.wait_for_timeout(400)
    metrics=p.evaluate('''()=>{
        const {scene,renderer}=__ugTest;
        const cup=scene.children.find(m=>m.isInstancedMesh&&m.material.color?.getHex()===0x5f9397);
        const c=cup.geometry; c.computeBoundingBox();
        return {cupInstances:cup.count,geometry:c.type,localHeight:c.boundingBox.max.y-c.boundingBox.min.y,
        cupTriangles:c.index.count/3,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,
        camera:[...UG.camera.position.toArray(),UG.camera.rotation.x,UG.camera.rotation.y],
        webgl:renderer.getContext().getParameter(renderer.getContext().VERSION)};
    }''')
    assert metrics['cupInstances']==3
    assert metrics['geometry']==('CylinderGeometry' if variant=='before' else 'LatheGeometry'),metrics
    p.screenshot(path=str(out/f'{label}-counter.png'))
    assert not errors,errors
    assert not bad,bad
    assert not external,external
    report.append({'variant':variant,'touch':touch,'movement':displacement,'doors':links,'rosterGrids':2,'metrics':metrics,'pageErrors':errors,'httpErrors':bad,'external':external})
    (out/'browser.json').write_text(json.dumps(report,indent=2))
    ctx.close()
with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio'])
    print('Chromium',browser.version,flush=True)
    for touch in (False,True):
        for variant in ('before','after'):actual(browser,variant,touch)
    browser.close()
for touch in (False,True):
    a,b=[r for r in report if r['touch']==touch]
    assert a['metrics']['camera']==b['metrics']['camera']
    assert a['doors']==b['doors']
    assert a['metrics']['cupTriangles']<b['metrics']['cupTriangles']
print(json.dumps(report,indent=2))
srv.shutdown()
