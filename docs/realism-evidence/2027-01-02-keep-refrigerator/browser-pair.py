#!/usr/bin/env python3
"""Exact-source low-tier local Chromium play and refrigerator detail tests.
Run: python browser-pair.py REPO BASE_KEEP_VIEW CANDIDATE_KEEP_VIEW OUTPUT.
The build-generated floor/three.module.js must be the repository-pinned Three 0.170.0.
No external requests or production accounts. Only localStorage's test context is seeded.
"""
import sys, json, threading, functools, os
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright

repo, base, candidate, out = map(lambda v: Path(v).resolve(), sys.argv[1:5])
out.mkdir(parents=True,exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args): pass
server = ThreadingHTTPServer(('127.0.0.1',0), functools.partial(Handler,directory=str(repo)))
threading.Thread(target=server.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{server.server_port}'
root=origin+'/axiom0-casino/floor'
geocode = """async (variant) => {
 const [{View},{level},T] = await Promise.all([import('./keep-view.js'),import('./keep-levels.js'),import('./three.module.js')]);
 const L=level(1), p=L.props.find(x=>x.kind==='fridge');
 const v=Object.create(View.prototype); v.set=new T.Group(); v.anim=[]; v.prop(p,L); v.set.updateMatrixWorld(true);
 const bounds=new T.Box3().setFromObject(v.set);
 const meshes=v.set.children.map(m=>{let b=new T.Box3().setFromObject(m);return {min:b.min.toArray(),max:b.max.toArray(),triangles:m.geometry.index.count/3};});
 const dims=bounds.max.clone().sub(bounds.min).toArray();
 const near=(a,b)=>Math.abs(a-b)<1e-6;
 const fourFeet=meshes.length===14 && meshes.slice(0,4).every(f=>near(f.min[1],0)&&near(f.max[1],meshes[4].min[1]));
 const doorSeam=meshes.length===14 ? meshes[10].min[1]-meshes[6].max[1] : null;
 const valid=fourFeet && near(doorSeam,.012);
 return {valid,fourFeet,doorSeam,dims,triangles:meshes.reduce((s,m)=>s+m.triangles,0),meshes:meshes.length};
}"""
results=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for variant, source in [('base',base),('candidate',candidate)]:
      for device in ('desktop','touch'):
        touch=device=='touch'
        ctx=browser.new_context(viewport={'width':840 if not touch else 390,'height':560 if not touch else 844},has_touch=touch,is_mobile=touch,device_scale_factor=1,reduced_motion='reduce')
        errors=[]; failed=[]; blocked=[]; warnings=[]
        ctx.add_init_script("""localStorage.setItem('twk-save', JSON.stringify({idx:0,warned:true})); localStorage.setItem('bb-narrator-off','1');""")
        def route(r):
            url=r.request.url
            if url.split('?')[0]==root+'/keep-view.js':
                r.fulfill(status=200,content_type='application/javascript',path=str(source))
            elif url.startswith(origin+'/'):
                r.continue_()
            else:
                blocked.append(url);r.abort()
        ctx.route('**/*',route)
        page=ctx.new_page()
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.on('requestfailed',lambda r: failed.append([r.url,r.failure]))
        page.on('response',lambda r: failed.append([r.url,r.status]) if r.status>=400 else None)
        page.on('console',lambda m: warnings.append(m.text) if m.type in ['warning','error'] else None)
        page.goto(root+'/the-things-we-keep.html?quality=low',wait_until='networkidle')
        page.wait_for_function("globalThis.thingsWeKeep?.mode==='home'")
        geometry=page.evaluate(geocode,variant)
        assert geometry['valid']==(variant=='candidate'),geometry
        assert all(abs(a-b)<1e-6 for a,b in zip(geometry['dims'],[.8,1.8,.7])),geometry
        page.locator('#mute').click() # explicit game mute; audio coverage not claimed
        page.locator('#go').click()
        page.wait_for_function("thingsWeKeep.view && thingsWeKeep.view.run === thingsWeKeep.run")
        page.get_by_role('button', name='Go in',exact=True).click()
        page.wait_for_function("thingsWeKeep.mode==='run' && thingsWeKeep.run.t>0.05")
        p0=page.evaluate('thingsWeKeep.run.p.x')
        t0=page.evaluate('thingsWeKeep.run.t')
        if touch:
            cdp=ctx.new_cdp_session(page)
            b=page.locator('[data-k=r]').bounding_box()
            cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':b['x']+b['width']/2,'y':b['y']+b['height']/2}]})
        else:
            page.keyboard.down('ArrowRight')
        page.wait_for_function('(x)=>thingsWeKeep.run.p.x>=x+30',arg=p0,timeout=12000)
        if touch:
            cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        else:
            page.keyboard.up('ArrowRight')
        p1=page.evaluate('thingsWeKeep.run.p.x')
        page.wait_for_function('Math.abs(thingsWeKeep.run.p.vx)<1',timeout=12000)
        page.locator('#pause').click()
        page.wait_for_function("thingsWeKeep.mode==='paused'")
        page.get_by_role('button',name='Keep working',exact=True).click()
        page.wait_for_function("thingsWeKeep.mode==='run'")
        page.screenshot(path=str(out/f'{variant}-{device}-play.jpg'),type='jpeg',quality=82)
        page.locator('#pause').click()
        page.wait_for_function("thingsWeKeep.mode==='paused'")
        # Fixed diagnostic camera and lighting in actual rendered Tale 1 scene.
        # No game source altered by the harness; this is not a gameplay-state result.
        detail=page.evaluate("""async () => {
          const T=await import('./three.module.js');const {run,view}=thingsWeKeep;
          const prop=run.L.props.find(x=>x.kind==='fridge'), x=(prop.x+prop.w*.55)/40;
          for(const id of ['card','hud','pad','line','roomcard'])document.getElementById(id).style.visibility='hidden';
          const zoom = Math.max(1, 0.82 / view.cam.aspect);
          view.cam.position.set(x+1.8*zoom,0.9+0.65*zoom,-2+3.2*zoom);view.cam.lookAt(x,0.9,-2);
          view.hemi.intensity=1.25;view.torch.intensity=0;view.halo.intensity=0;view.dread.intensity=0;
          for(const q of view.lamps)q.l.intensity=0;
          const light=new T.DirectionalLight(0xfff0d0,2.2);light.position.set(x+1,4,2);view.S.add(light);
          view.R.toneMappingExposure=1.15;view.R.render(view.S,view.cam);
          return {revision:T.REVISION,webgl2:view.R.getContext() instanceof WebGL2RenderingContext,calls:view.R.info.render.calls,triangles:view.R.info.render.triangles,camera:view.cam.position.toArray(),target:[x,.9,-2],shadow:view.R.shadowMap.enabled,house:run.n,state:{clean:run.clean,truths:run.got,idx:thingsWeKeep.state.idx}};
        }""")
        page.screenshot(path=str(out/f'{variant}-{device}-detail.jpg'),type='jpeg',quality=87)
        assert not errors and not failed and not blocked, (errors,failed,blocked,warnings)
        assert detail['webgl2'] and detail['revision']=='170' and p1>p0+25 and detail['state']['idx']==0
        record={'variant':variant,'device':device,'geometry':geometry,'movementPixels':p1-p0,'movementMetres':(p1-p0)/40,'input':'CDP touch' if touch else 'keyboard','pauseResume':True,'releaseSettled':True,'render':detail,'pageErrors':errors,'failedRequests':failed,'blockedRequests':blocked,'warnings':warnings}
        results.append(record)
        print(variant,device,'fridge',geometry['meshes'],'valid',geometry['valid'],'moved',round((p1-p0)/40,3),'calls',detail['calls'],'triangles',detail['triangles'],flush=True)
        ctx.close()
    browser.close()
server.shutdown()
for device in ['desktop','touch']:
    b,c=[x for x in results if x['device']==device]
    assert c['geometry']['triangles']-b['geometry']['triangles']==156
    assert c['geometry']['meshes']-b['geometry']['meshes']==13
    assert all(abs(a-z)<1e-6 for a,z in zip(b['geometry']['dims'],c['geometry']['dims']))
    assert b['render']['camera']==c['render']['camera']
(out/'browser.json').write_text(json.dumps(results,indent=2)+'\n')
print('PASS: 4 actual local title cases; one original refrigerator instance per device/candidate.')

