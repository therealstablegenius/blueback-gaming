"""Paired actual Act I studio reel and collection regression in offline software WebGL.
Usage: python tests/realism/crossroads-reel-browser.py BASELINE_FLOOR CANDIDATE_FLOOR OUTPUT
Both trees need the scoped floor dependency closure and exact built three.module.js."""
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
from pathlib import Path
import json,time,os,sys,base64

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

def run(browser, root, grade, label, out):
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root)))
    Thread(target=server.serve_forever,daemon=True).start()
    mobile=grade=='touch'
    page=browser.new_page(viewport={'width':390,'height':844} if mobile else {'width':1100,'height':720},
                          reduced_motion='reduce',has_touch=mobile,is_mobile=mobile,device_scale_factor=1)
    url=f'http://127.0.0.1:{server.server_port}/'
    errors=[]; misses=[]; blocked=[]
    page.on('pageerror', lambda x:errors.append(str(x)))
    page.on('console',lambda x:errors.append(x.text) if x.type=='error' and ('frame failed' in x.text or 'mode step failed' in x.text) else None)
    page.on('response',lambda r: misses.append(r.url[len(url):]) if r.status>=400 and r.url.startswith(url) else None)
    def route(r):
        if r.request.url.startswith(url):r.continue_()
        else:blocked.append(r.request.url);r.abort()
    page.route('**/*',route)
    try:
        page.goto(url+'crossroads.html',wait_until='domcontentloaded')
        page.wait_for_function('!!window.crossroads',timeout=18000)
        page.evaluate("crossroads.g.fast=35; Object.defineProperty(window,'speechSynthesis',{value:undefined, configurable:true});")
        page.locator('#enter').click()
        page.locator('#sound').click()
        end=time.monotonic()+100
        while time.monotonic()<end:
            if page.locator('#talk').is_visible():
                page.locator('#picks button').first.click(force=True,timeout=3000)
            if page.evaluate("crossroads.g.spots?.[0]?.label==='Search the soundboard'"):break
            page.wait_for_timeout(75)
        else:raise AssertionError('first authored search objective did not start')
        page.wait_for_function("crossroads.g.mode?.walk && !crossroads.W.held")
        # Matched studio prop camera (fixture, not the authored camera); render one frame without overlays.
        m=page.evaluate("""() => { const {g,W,eye,scene}=crossroads; g.fast=1; W.hold=true;
          const {camera,renderer}=W; camera.position.set(-2.8,1.45,-.95); camera.lookAt(-3.6,.6,-2.6);
          renderer.render(scene,camera);
          const result={image:renderer.domElement.toDataURL('image/jpeg',.78),
            calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,
            camera:camera.position.toArray(),rotation:camera.rotation.toArray(),
            aspect:camera.aspect,fov:camera.fov,console:!!scene.getObjectByName('Crossroads studio console'),
            reel:!!scene.getObjectByName('Crossroads unlabeled reel'),stand:!!scene.getObjectByName('Crossroads reel stand'),
            goal:document.querySelector('#goal').textContent,save:localStorage.getItem(crossroads.C.SAVE),
            gl:renderer.getContext().getParameter(renderer.getContext().VERSION)};
          Object.assign(eye,{x:0,y:1.62,z:1.7,yaw:0,pitch:0,bob:0});
          W.keys.clear(); W.hold=false; return result; }""")
        (out/f'{grade}-{label}.jpg').write_bytes(base64.b64decode(m.pop('image').split(',')[1]))
        assert m['console'] is True,m
        assert m['reel']==(label=='after') and m['stand']==(label=='after'),m
        assert m['goal']=='Search the recording studio.', m
        if mobile:
            pad=page.locator('[data-k="KeyW"]');rect=pad.bounding_box();assert rect
            client=page.context.new_cdp_session(page)
            client.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':rect['x']+rect['width']/2,'y':rect['y']+rect['height']/2}]})
            page.wait_for_function('crossroads.eye.z<1.1',timeout=12000)
            client.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
            moved=page.evaluate('crossroads.eye.z')
            page.wait_for_function("crossroads.g.near?.label==='Search the soundboard'")
            page.locator('#use').tap()
        else:
            page.keyboard.down('w')
            page.wait_for_function('crossroads.eye.z<1.1',timeout=12000)
            page.keyboard.up('w');moved=page.evaluate('crossroads.eye.z')
            page.wait_for_function("crossroads.g.near?.label==='Search the soundboard'")
            page.keyboard.press('e')
        page.wait_for_function("crossroads.g.spots?.[0]?.label==='Search the tape shelf'",timeout=12000)
        # Fixture positions eye in range of this existing action; use real input
        # to search and collect (movement itself was exercised above).
        page.evaluate("Object.assign(crossroads.eye,{x:-3.5,y:1.62,z:-1.7,yaw:0,pitch:0,bob:0})")
        page.wait_for_function("crossroads.g.near?.label==='Search the tape shelf'")
        if mobile: page.locator('#use').tap()
        else: page.keyboard.press('e')
        page.wait_for_function("crossroads.g.spots?.[0]?.label==='Take the unlabeled reel'",timeout=12000)
        page.wait_for_function("crossroads.g.near?.label==='Take the unlabeled reel'")
        if mobile: page.locator('#use').tap()
        else: page.keyboard.press('e')
        page.wait_for_function("crossroads.g.spots?.[0]?.label==='Out the door to 19th Street'",timeout=12000)
        status=page.evaluate("""() => {let studio; crossroads.scene.traverse(o=>{if(o.userData?.reel&&o.userData?.leds)studio=o;});
          const stand=crossroads.scene.getObjectByName('Crossroads reel stand');
          return {reelHidden:studio?.userData.reel.visible===false,standPresent:!!stand,standVisible:stand?.visible??null}; }""")
        assert status['reelHidden'] and status['standPresent']==(label=='after'),status
        if label=='after': assert status['standVisible'],status
        assert not errors, errors
        m.update(movement_end_z=moved,next_objective='Out the door to 19th Street',collection=status,errors=errors,
                 unavailable_local_resources=sorted(set(misses)),blocked_external=sorted(set(blocked)))
        print(f'{grade} {label}: {m["calls"]} calls, {m["triangles"]} triangles, objective passed',flush=True)
        return m
    finally:
        page.close();server.shutdown()

if __name__=='__main__':
    before,after,out=map(Path,sys.argv[1:]);out.mkdir(parents=True,exist_ok=True)
    results={}
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('BLUEBACK_CHROME'),headless=True,
                                  args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
        for grade in ['desktop','touch']:
            for root,label in [(before,'before'),(after,'after')]:
                results[f'{grade}-{label}']=run(browser,root,grade,label,out)
                (out/'browser-results.json').write_text(json.dumps(results,indent=2)+'\n')
        browser.close()
