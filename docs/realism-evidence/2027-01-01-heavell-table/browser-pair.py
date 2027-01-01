#!/usr/bin/env python3
"""Actual loopback Heavell title, paired original table geometry and keyboard/touch.
Arguments: repo, baseline heavell-kit.js, candidate heavell-kit.js, output dir.
Requires pinned Three 0.170.0 and existing dark_brick/limestone textures.
"""
import os, sys, json, threading, functools
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
repo,base,candidate,out=map(lambda s:Path(s).resolve(),sys.argv[1:5])
out.mkdir(parents=True,exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
s=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=repo))
threading.Thread(target=s.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{s.server_port}'
root=origin+'/axiom0-casino/floor'
measure="""async () => {
 const T=await import('./three.module.js'); const {zone,game,renderer}=Heavell;
 zone.g.updateMatrixWorld(true); zone.base.g.updateMatrixWorld(true);
 const tiles=zone.base.tiles, entry=tiles.sets.find(({ids})=>ids.length===1&&tiles.solids[ids[0]].look==='table');
 const proxy=entry.t, transform=new T.Matrix4(); proxy.getMatrixAt(0,transform);
 proxy.geometry.computeBoundingBox();
 const p=proxy.geometry.boundingBox.clone().applyMatrix4(transform).applyMatrix4(proxy.matrixWorld);
 const rows=zone.g.children.filter(m=>m.isMesh&&m.name.startsWith('home-table-'));
 const bounds=m=>{const b=new T.Box3().setFromObject(m);return {min:b.min.toArray(),max:b.max.toArray(),triangles:m.geometry.index.count/3,roughness:m.material.roughness,metalness:m.material.metalness};};
 const boxes=Object.fromEntries(rows.map(m=>[m.name.slice(11),bounds(m)]));
 const box=bounds(zone.box);
 const legs=Object.entries(boxes).filter(([k])=>k.startsWith('leg-')).map(([k,v])=>({k,...v}));
 const aprons=Object.entries(boxes).filter(([k])=>k.includes('apron')).map(([k,v])=>({k,...v}));
 const top=boxes.top, e=1e-5, near=(a,b)=>Math.abs(a-b)<e;
 const contacts=top? {feet:legs.filter(l=>near(l.min[1],0)).length,
   tops:legs.filter(l=>near(l.max[1],top.min[1])).length,
   aprons:aprons.filter(a=>near(a.max[1],top.min[1])&&legs.filter(l=>
       [0,1,2].every(i=>a.max[i]>=l.min[i]-e&&l.max[i]>=a.min[i]-e)).length===2).length,
   clueGap:box.min[1]-top.max[1]}:null;
 return {boxes,proxy:{min:p.min.toArray(),max:p.max.toArray(),visible:proxy.visible},contacts,
    box,triangleCount:rows.length?Object.values(boxes).reduce((sum,b)=>sum+b.triangles,0):proxy.geometry.index.count/3,
    meshCount:rows.length,low:zone.low,three:T.REVISION,webgl2:renderer.getContext() instanceof WebGL2RenderingContext,stage:zone.set,
    story:{chapter:game.level.id,goal:game.play.goal().text,ledger:game.ledger.pack(),solids:game.play.stage.solids}};
}"""
detail="""() => {
 const h=Heavell,c=h.camera;
 h.auto=false;c.position.set(2.1,1.42,2.0);c.lookAt(0,.48,-.6);
 h.renderer.render(h.scene,c);
 return {camera:c.position.toArray(),target:[0,.48,-.6],calls:h.renderer.info.render.calls,triangles:h.renderer.info.render.triangles,shadow:h.renderer.shadowMap.enabled};
}"""
results=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for label,source in [('base',base),('candidate',candidate)]:
      for device in ['desktop','touch']:
        touch=device=='touch'
        ctx=browser.new_context(viewport={'width':390 if touch else 840,'height':844 if touch else 560},has_touch=touch,is_mobile=touch,device_scale_factor=1,reduced_motion='reduce')
        errors=[]; failed=[]; warnings=[]; blocked=[]
        def route(r):
            url=r.request.url
            if url==root+'/heavell-kit.js':r.fulfill(status=200,content_type='application/javascript',path=source)
            elif url.startswith(origin+'/') or url.startswith('blob:'):r.continue_()
            else:blocked.append(url);r.abort()
        ctx.route('**/*',route)
        page=ctx.new_page()
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('requestfailed',lambda r:failed.append([r.url,r.failure]))
        page.on('response',lambda r:failed.append([r.url,r.status]) if r.status>=400 else None)
        page.on('console',lambda m:warnings.append(m.text) if m.type in ['warning','error'] else None)
        page.goto(root+'/heavell.html'+('?quality=low' if touch else ''),wait_until='networkidle')
        page.wait_for_function('window.Heavell?.renderer')
        page.locator('#sound').click()
        page.locator('#go').click()
        page.wait_for_function('Heavell.zone?.set==="home" && Heavell.game && !Heavell.paused')
        page.wait_for_timeout(500)
        metrics=page.evaluate(measure)
        assert metrics['stage']=='home' and metrics['webgl2'] and metrics['three']=='170'
        assert metrics['low']==touch
        assert metrics['proxy']['visible']==(label=='base'),metrics
        assert metrics['meshCount']==(0 if label=='base' else 9),metrics
        assert metrics['triangleCount']==(12 if label=='base' else 108)
        if label=='candidate':
            assert metrics['contacts']['feet']==4 and metrics['contacts']['tops']==4 and metrics['contacts']['aprons']==4,metrics
            assert abs(metrics['contacts']['clueGap'])<1e-5,metrics
            assert all(abs(a-b)<1e-5 for a,b in zip(metrics['boxes']['top']['max'],metrics['proxy']['max'])),metrics
            assert all(abs(metrics['boxes']['top']['min'][i]-metrics['proxy']['min'][i])<1e-5 for i in [0,2]),metrics
        initial=page.evaluate('Heavell.game.play.p.z')
        if touch:
            box=page.locator('#stick').bounding_box(); assert box
            cdp=ctx.new_cdp_session(page)
            cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':box['x']+box['width']/2,'y':box['y']+box['height']/2-35}]})
        else:page.keyboard.down('KeyW')
        page.wait_for_function('(z)=>Heavell.game.play.p.z<z-.25',arg=initial,timeout=20000)
        if touch:cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        else:page.keyboard.up('KeyW')
        final=page.evaluate('Heavell.game.play.p.z')
        page.wait_for_function('Math.abs(Heavell.game.play.p.vz)<.1',timeout=15000)
        if touch: page.locator('#pause').tap()
        else: page.keyboard.press('Escape')
        page.wait_for_function('Heavell.paused')
        page.locator('#resume').click()
        page.wait_for_function('!Heavell.paused')
        page.screenshot(path=out/f'{label}-{device}-play.jpg',type='jpeg',quality=78)
        # identical fixed camera in original scene; no game mutation beyond diagnostic render.
        page.evaluate("Heavell.auto=false; for(const e of document.querySelectorAll('body > :not(canvas)'))if(e.tagName!=='SCRIPT')e.style.visibility='hidden'")
        rendered=page.evaluate(detail)
        page.screenshot(path=out/f'{label}-{device}-detail.jpg',type='jpeg',quality=84)
        assert not errors and not failed and not blocked,(errors,failed,blocked,warnings)
        result={'variant':label,'device':device,'geometry':metrics,'movementMetres':initial-final,'releaseSettled':True,'pauseResume':True,'detail':rendered,'pageErrors':errors,'failedRequests':failed,'blockedRequests':blocked,'warnings':warnings}
        results.append(result)
        print(label,device,'contacts',metrics['contacts'],'triangles',metrics['triangleCount'],'moved',initial-final,'calls',rendered['calls'],flush=True)
        ctx.close()
    print('Chromium',browser.version,flush=True)
    browser.close()
s.shutdown()
for device in ['desktop','touch']:
    b,c=[r for r in results if r['device']==device]
    assert b['geometry']['story']==c['geometry']['story']
    assert b['geometry']['box']==c['geometry']['box']
    assert b['detail']['camera']==c['detail']['camera']
    assert all(b['geometry']['proxy'][k]==c['geometry']['proxy'][k] for k in ['min','max'])
(out/'browser.json').write_text(json.dumps(results,indent=2)+'\n')
print('PASS: all four actual local title cases; contact, input, story/box/collider invariants and renderer checks.')
