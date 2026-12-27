"""Actual level-3 saved-resume route; offline software WebGL. Both trees need pinned Three + floor dependency closure.
BLUEBACK_CHROME=/usr/bin/chromium python tests/realism/doobe-cafeteria-browser.py BEFORE_FLOOR AFTER_FLOOR OUTPUT
"""
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
from pathlib import Path
import json,time,os,sys,base64

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
def run(browser,root,grade,phase,out):
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root)))
    Thread(target=server.serve_forever,daemon=True).start()
    mobile=grade=='touch'; url=f'http://127.0.0.1:{server.server_port}/'
    page=browser.new_page(viewport={'width':390,'height':844} if mobile else {'width':1100,'height':720},
                          reduced_motion='reduce',has_touch=mobile,is_mobile=mobile,device_scale_factor=1)
    errors=[]; misses=[]; blocked=[]
    page.on('pageerror',lambda x:errors.append(str(x)))
    page.on('console',lambda x:errors.append(x.text) if x.type=='error' and any(q in x.text for q in ['frame failed','mode step failed','fade step failed','frame job failed']) else None)
    page.on('response',lambda r:misses.append(r.url[len(url):]) if r.status>=400 and r.url.startswith(url) else None)
    def route(r):
        if r.request.url.startswith(url):r.continue_()
        else:blocked.append(r.request.url);r.abort()
    page.route('**/*',route)
    page.add_init_script("""localStorage.setItem('doobeflunkin.chapter','2'); Object.defineProperty(window,'speechSynthesis',{value:undefined, configurable:true});""")
    try:
        page.goto(url+'doobeflunkin.html',wait_until='domcontentloaded')
        page.wait_for_function('!!window.misfits',timeout=20000)
        page.evaluate('misfits.g.fast=30')
        assert 'LUNCH' in page.locator('#resume').inner_text().upper()
        page.locator('#resume').click()
        page.locator('#sound').click()
        end=time.monotonic()+100
        while time.monotonic()<end:
            if page.locator('#talk').is_visible():
                if page.locator('#picks button').count():
                    page.locator('#picks button').first.click(force=True,timeout=3000)
            if page.evaluate("misfits.g.spots?.[0]?.label==='Put four napkins on each table.'"):break
            page.wait_for_timeout(75)
        else:raise AssertionError('first authored cafeteria objective did not start: '+page.locator('#act').inner_text())
        page.wait_for_function("misfits.g.mode?.walk && !misfits.W.held")
        # Pair the exact camera for close-up and wide shots; do not change the saved state.
        m=page.evaluate("""(mobile) => {const {g,W,eye,scene}=misfits;g.fast=1;W.hold=true;
          const {camera,renderer}=W; const frames={};
          for(const [name,pos,target] of [
            ['close',mobile?[-5,1.62,.70]:[-5,1.45,-1.05],[-5,.58,-3]],
            ['wide',mobile?[-5,3.10,6.35]:[0,3.10,6.35],mobile?[-5,.45,-1.1]:[0,.45,-1.1]]]){
            camera.position.set(...pos);camera.lookAt(...target);
            renderer.render(scene,camera);
            frames[name]={image:renderer.domElement.toDataURL('image/jpeg',.8),
              calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,
              camera:camera.position.toArray(),rotation:camera.rotation.toArray(),aspect:camera.aspect,fov:camera.fov}
          }
          const prop=scene.getObjectByName('Doobe fictional cafeteria');
          const result={frames,prop:!!prop,labels:prop?.children.filter(x=>x.name.startsWith('doobe-table-label-')).length||0,
            batches:prop?.children.filter(x=>x.isInstancedMesh).map(x=>[x.name,x.count])||[],
            goal:document.querySelector('#goal').textContent,save:localStorage.getItem('doobeflunkin.chapter'),
            gl:renderer.getContext().getParameter(renderer.getContext().VERSION),spawn:{x:eye.x,z:eye.z},spot:g.spots[0]};
          W.keys.clear();W.hold=false;return result;}""",mobile)
        for name,frame in m['frames'].items():
            (out/f'{grade}-{phase}-{name}.jpg').write_bytes(base64.b64decode(frame.pop('image').split(',')[1]))
        assert m['prop']==(phase=='after'),m
        assert m['labels']==(3 if phase=='after' else 0),m
        assert m['goal']=='Put four napkins on each table.' and m['save']=='2',m
        # Same saved-state spawn. Walk towards the existing marker with keyboard or emulated native touch.
        pos=m['spawn'];spot=m['spot'];print(grade,phase,'spawn',pos,'spot',spot,flush=True)
        assert abs(pos['x']-spot['x'])<.1 and spot['z']>pos['z']
        if mobile:
            pad=page.locator('[data-k="KeyS"]');rect=pad.bounding_box();assert rect
            c=page.context.new_cdp_session(page)
            c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':rect['x']+rect['width']/2,'y':rect['y']+rect['height']/2}]})
            page.wait_for_function(f"misfits.eye.z>{pos['z']+.25}",timeout=12000)
            c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
            page.wait_for_function("misfits.g.near?.label==='Put four napkins on each table.'")
            page.locator('#use').tap()
        else:
            page.keyboard.down('s')
            page.wait_for_function(f"misfits.eye.z>{pos['z']+.25}",timeout=12000)
            page.keyboard.up('s')
            page.wait_for_function("misfits.g.near?.label==='Put four napkins on each table.'")
            page.keyboard.press('e')
        page.wait_for_function("misfits.g.spots?.[0]?.label==='Count repeated groups: 4 + 4 + 4 = 12.'",timeout=12000)
        assert not errors,errors
        m.update(movement_end_z=page.evaluate('misfits.eye.z'),next_objective='Count repeated groups: 4 + 4 + 4 = 12.',
                 errors=errors,unavailable_local_resources=sorted(set(misses)),blocked_external=sorted(set(blocked)))
        print(f"{grade} {phase}: {m['frames']['close']['calls']} calls / {m['frames']['close']['triangles']} triangles; objective passed",flush=True)
        return m
    finally:
        page.close();server.shutdown()

if __name__=='__main__':
    before,after,out=map(Path,sys.argv[1:]);out.mkdir(parents=True,exist_ok=True)
    results={}
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ['BLUEBACK_CHROME'],headless=True,
          args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
        for grade in ('desktop','touch'):
            for root,phase in [(before,'before'),(after,'after')]:
                results[f'{grade}-{phase}']=run(browser,root,grade,phase,out)
                (out/'browser-results.json').write_text(json.dumps(results,indent=2)+'\n')
        browser.close()
