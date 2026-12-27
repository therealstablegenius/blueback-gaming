"""Paired loopback actual-source tests. Manual frame hook added only to temporary test copies.
No Internet requests or production services. Requires Three 0.170.0, Playwright and Chromium.
Run from repository root: python tools/realism/check-crossing-ferry.py --three /path/to/three/build/three.module.js --base BASE_SHA --out docs/realism-evidence/2026-12-27-crossing-ferry
"""
import argparse, functools, http.server, json, pathlib, shutil, subprocess, tempfile, threading
from playwright.sync_api import sync_playwright

p=argparse.ArgumentParser()
p.add_argument('--three',type=pathlib.Path,required=True)
p.add_argument('--base',required=True)
p.add_argument('--out',type=pathlib.Path,required=True)
p.add_argument('--chromium',default='/usr/bin/chromium')
a=p.parse_args()
root=pathlib.Path.cwd()
out=a.out.resolve(); out.mkdir(parents=True,exist_ok=True)
floor='axiom0-casino/floor/'
def blob(path): return subprocess.check_output(['git','show',a.base+':'+floor+path],cwd=root)
hook=r"""
window.FERRY_FIXTURE={
 step(n,dt){for(let i=0;i<n;i++)simulateFrame(dt);},
 rebuild(){let expected=0,disposed=0;hazMeshes.forEach(m=>m.traverse(o=>{if(o.isInstancedMesh){expected++;o.addEventListener('dispose',()=>disposed++);}}));resetWorld();return {expected,disposed};},
 prepare(){
   const ships=swim.hazards.map((h,i)=>[h,i]).filter(([h])=>h.kind==='boat').slice(0,2);
   swim.x=0;swim.d=0;swim.t=0;swim.hazards.forEach(h=>{h.d=1000;h.x=100;});
   ships.forEach(([h,i],j)=>{h.x=j===0?-5:5;h.d=j===0?18:28;h.vx=j===0?10:-10;h.vd=0;h.lane=j===0;});
   simulateFrame(0);return this.measure();
 },
 measure(){
   const ships=swim.hazards.map((h,i)=>[h,i]).filter(([h])=>h.kind==='boat').slice(0,2);
   return ships.map(([h,i])=>{
     const g=hazMeshes[i],hu=g.children[0];g.updateMatrixWorld(true);
     const bow=new THREE.Vector3(0,0,-1).transformDirection(hu.matrixWorld);
     const boxes=g.children.map(m=>{const b=new THREE.Box3().setFromObject(m);const instances=[];if(m.isInstancedMesh){m.geometry.computeBoundingBox();for(let j=0;j<m.count;j++){const local=new THREE.Matrix4();m.getMatrixAt(j,local);const ib=m.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(m.matrixWorld,local));instances.push({min:ib.min.toArray(),max:ib.max.toArray()});}}return {min:b.min.toArray(),max:b.max.toArray(),instances,count:m.isInstancedMesh?m.count:1,material:m.material.type,triangles:(m.geometry.index?.count??m.geometry.attributes.position.count)/3*(m.isInstancedMesh?m.count:1)};});
     const b=new THREE.Box3().setFromObject(g);
     return {vx:h.vx,heading:bow.x,dot:Math.sign(h.vx)*bow.x,boxCount:g.children.length,boxes,worldSize:b.getSize(new THREE.Vector3()).toArray(),triangles:boxes.reduce((s,x)=>s+x.triangles,0)};
   });
 },
 reverse(){swim.hazards.filter(h=>h.kind==='boat').slice(0,2).forEach(h=>h.vx=-h.vx);simulateFrame(0);return this.measure();},
 stationary(){swim.hazards.filter(h=>h.kind==='boat').slice(0,2).forEach(h=>h.vx=0);simulateFrame(0);return this.measure();},
 inspect(){camera.position.set(0,8,4);camera.lookAt(0,2,-22);renderer.render(scene,camera);return this.stats();},
 dense(){
   swim.hazards.forEach(h=>{h.d=1000;h.x=100;});
   swim.hazards.filter(h=>h.kind==='boat').forEach((h,i)=>{h.x=(i%5-2)*15;h.d=32+Math.floor(i/5)*10;h.vx=i%2?10:-10;});
   simulateFrame(0);camera.position.set(0,16,14);camera.lookAt(0,1,-60);
   renderer.render(scene,camera);gl.finish();const ms=[];for(let i=0;i<5;i++){const t=performance.now();renderer.render(scene,camera);gl.finish();ms.push(performance.now()-t);}
   return {...this.stats(),fixtureBoats:30,softwareSynchronousRenderMs:ms};
 },
 stats(){return {calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,camera:camera.position.toArray(),fov:camera.fov,renderer:gl.getParameter(debug?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)};}
};
"""
# copy exact dependencies from baseline git; candidate changes only crossing.js
with tempfile.TemporaryDirectory() as temp:
    temp=pathlib.Path(temp)
    for version in ['before','after','live-before','live-after']:
        dest=temp/version;dest.mkdir()
        for name in ['crossing.html','crossing.css','crossing-core.js','truth-ave-radio.js','bb-store.js']:
            (dest/name).write_bytes(blob(name))
        (dest/'three.module.js').symlink_to(a.three.resolve())
        source=blob('crossing.js').decode() if version.endswith('before') else (root/floor/'crossing.js').read_text()
        if not version.startswith('live'):
            needle='resetWorld(); frame();'
            assert source.count(needle)==1
            source=source.replace(needle,'resetWorld();')+hook
        (dest/'crossing.js').write_text(source)
    server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(temp)))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    base=f'http://127.0.0.1:{server.server_port}/'
    records=[]
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=a.chromium,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'])
        for tier,form,width,height in [('high','desktop',960,680),('medium','desktop',960,680),('low','touch',390,844)]:
            for version in ['before','after']:
                page=browser.new_page(viewport={'width':width,'height':height},has_touch=form=='touch',is_mobile=form=='touch',device_scale_factor=1,reduced_motion='reduce')
                errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
                page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
                page.add_init_script('Math.random=()=>.314159')
                page.goto(base+version+'/crossing.html?quality='+tier)
                page.wait_for_function('!!window.FERRY_FIXTURE',timeout=60000)
                page.locator('#start').click()
                rebuild=page.evaluate('FERRY_FIXTURE.rebuild()')
                assert rebuild['expected']==rebuild['disposed']==(60 if version=='after' else 0),rebuild
                before=page.evaluate('FERRY_FIXTURE.prepare()')
                stats=page.evaluate('FERRY_FIXTURE.stats()')
                page.screenshot(path=str(out/f'{tier}-{version}-play.jpg'),type='jpeg',quality=87)
                inspect=page.evaluate('FERRY_FIXTURE.inspect()')
                page.screenshot(path=str(out/f'{tier}-{version}-inspect.jpg'),type='jpeg',quality=87)
                reverse=page.evaluate('FERRY_FIXTURE.reverse()')
                stationary=page.evaluate('FERRY_FIXTURE.stationary()')
                if version=='after':
                    assert all(x['dot']>.999999 for x in before+reverse),(tier,before,reverse)
                    assert [x['heading'] for x in stationary]==[x['heading'] for x in reverse]
                    for boat in before:
                        hull,main,bridgeBatch,panes=boat['boxes']
                        bridge,roof=bridgeBatch['instances']
                        assert abs(main['max'][1]-bridge['min'][1])<1e-6,boat
                        assert abs(bridge['max'][1]-roof['min'][1])<1e-6,boat
                        assert abs(hull['max'][1]-main['min'][1]-.20)<1e-6,boat
                        assert bridge['min'][0]>=main['min'][0]-1e-6 and bridge['max'][0]<=main['max'][0]+1e-6
                        assert panes['count']==7 and boat['boxCount']==4
                    old=next(x for x in records if x['tier']==tier and x['version']=='before')
                    assert all(abs(x['worldSize'][0]-y['worldSize'][0])<1e-6 and abs(x['worldSize'][2]-y['worldSize'][2])<1e-6 for x,y in zip(before,old['initial']))
                else:
                    assert [round(x['dot']) for x in before]==[-1,1] and [round(x['dot']) for x in reverse]==[1,-1]
                dense=page.evaluate('FERRY_FIXTURE.dense()')
                # Restore deterministic pose and exercise real UI keyboard or touch events.
                page.evaluate('FERRY_FIXTURE.prepare()')
                d0=page.evaluate('CROSS.swim.d')
                if form=='desktop':
                    page.keyboard.down('KeyW');page.evaluate('FERRY_FIXTURE.step(6,.05)');page.keyboard.up('KeyW')
                    page.keyboard.down('Space');page.evaluate('FERRY_FIXTURE.step(2,.05)');assert page.evaluate('CROSS.swim.diving');page.keyboard.up('Space')
                else:
                    cdp=page.context.new_cdp_session(page)
                    for sel in ['[data-key="KeyW"]','[data-key="Space"]']:
                        r=page.locator(sel).bounding_box();x=r['x']+r['width']/2;y=r['y']+r['height']/2
                        cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
                        page.evaluate('FERRY_FIXTURE.step(6,.05)')
                        if 'Space' in sel:assert page.evaluate('CROSS.swim.diving')
                        cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
                page.evaluate('FERRY_FIXTURE.step(2,.05)')
                assert not page.evaluate('CROSS.swim.diving')
                progress=page.evaluate('CROSS.swim.d')-d0
                assert progress>0 and not errors,(progress,errors)
                records.append(dict(tier=tier,version=version,form=form,initial=before,reversed=reverse,stationary=stationary,playStats=stats,inspectStats=inspect,denseStats=dense,rebuild=rebuild,progress=progress,errors=errors))
                print(tier,version,'heading', [round(x['dot']) for x in before], 'draws',stats['calls'],'triangles',stats['triangles'],'progress',progress,flush=True)
                (out/'browser-results.json').write_text(json.dumps(records,indent=2)+'\n')
                page.close()
        # Uninstrumented source smoke for each control form. Real RAF, no protected audio or external content.
        for version,form,width,height in [('live-before','desktop',960,680),('live-after','desktop',960,680),('live-before','touch',390,844),('live-after','touch',390,844)]:
            page=browser.new_page(viewport={'width':width,'height':height},has_touch=form=='touch',is_mobile=form=='touch',device_scale_factor=1)
            errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
            page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
            page.goto(base+version+'/crossing.html?quality=low');page.wait_for_function('!!window.CROSS',timeout=60000);page.locator('#start').click()
            d=page.evaluate('CROSS.swim.d')
            if form=='desktop':
                page.keyboard.down('KeyW');page.wait_for_function(f'CROSS.swim.d>{d+.1}',timeout=20000);page.keyboard.up('KeyW')
            else:
                cdp=page.context.new_cdp_session(page);r=page.locator('[data-key="KeyW"]').bounding_box()
                cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':r['x']+r['width']/2,'y':r['y']+r['height']/2}]})
                page.wait_for_function(f'CROSS.swim.d>{d+.1}',timeout=20000)
                cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
            assert not errors,errors
            records.append(dict(version=version,form=form,progress=page.evaluate('CROSS.swim.d')-d,errors=errors))
            print(version,form,'real RAF progress',records[-1]['progress'],flush=True)
            page.close()
            (out/'browser-results.json').write_text(json.dumps(records,indent=2)+'\n')
        browser.close()
    server.shutdown()
