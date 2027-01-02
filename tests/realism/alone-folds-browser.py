"""Run on a sparse offline fixture with exact baseline at before/floor and
candidate at axiom0-casino/floor (both with npm three 0.170.0 build file).
Run from repository/fixture root; no network or live account access.
"""
from playwright.sync_api import sync_playwright
from pathlib import Path
from urllib.parse import urlparse
import json,base64,time,mimetypes,os
out=Path(os.environ.get('ALONE_EVIDENCE','docs/realism-evidence/2027-01-02-alone-folds/browser'))
out.mkdir(parents=True,exist_ok=True)
results=[]
def run(browser,version,mode,game):
    mobile=mode=='touch'
    ctx=browser.new_context(viewport={'width':390 if mobile else 960,'height':844 if mobile else 540},has_touch=mobile,is_mobile=mobile,reduced_motion='reduce',device_scale_factor=1)
    page=ctx.new_page(); errors=[];console=[];external=[];missing=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:console.append(m.text) if m.type=='error' else None)
    def route(r):
        u=urlparse(r.request.url)
        if u.netloc!='127.0.0.1:8765':external.append(r.request.url);r.abort()
        elif u.path.startswith('/api/'):missing.append(u.path);r.fulfill(status=404,body='offline fixture')
        else:
            f=Path(u.path.lstrip('/'))
            if f.is_file():r.fulfill(status=200,body=f.read_bytes(),content_type='text/javascript' if f.suffix=='.js' else mimetypes.guess_type(f.name)[0] or 'application/octet-stream')
            else:missing.append(u.path);r.fulfill(status=404,body='not in sparse fixture')
    page.route('**/*',route)
    chapter=2 if game=='alone' else 1
    page.add_init_script(f"""localStorage.setItem('{game}.chapter','{chapter}');let seed=793;Math.random=()=>{{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}};""")
    base='before/floor' if version=='before' else 'axiom0-casino/floor'
    page.goto(f'http://127.0.0.1:8765/{base}/{game}.html?kit=off',wait_until='domcontentloaded',timeout=30000)
    page.wait_for_function('window.misfits && misfits.g',timeout=30000)
    page.evaluate('misfits.g.fast=25')
    assert page.locator('#resume').is_visible()
    page.locator('#resume').click()
    page.wait_for_function("document.querySelector('#sound').getAttribute('aria-pressed')==='true'",timeout=12000)
    page.locator('#sound').click()
    slug='MEDICAL ROOM' if game=='alone' else 'ART CORNER'
    deadline=time.time()+40
    while time.time()<deadline:
        if slug in page.locator('#slug').text_content():break
        b=page.locator('#picks button').first
        if b.is_visible():b.click(timeout=3000)
        page.wait_for_timeout(100)
    assert slug in page.locator('#slug').text_content(),page.locator('#slug').text_content()
    page.evaluate('misfits.g.fast=1')
    if game=='alone':
        snap=page.evaluate("""async () => {
          const {W,scene,g}=misfits;
          const T=await import(location.pathname.replace(/[^/]+$/, 'three.module.js'));
          W.hold=true;
          let bed=scene.getObjectByName('alone-medical-bed');
          if(!bed)throw Error('Medical room prop absent');let prop=bed;
          const cover=bed.getObjectByName('alone-bed-blanket');if(!cover)throw Error('Cover absent');
          // Exact same player-height camera and target in both versions.
          W.camera.position.set(.0,1.65,-1.65);W.camera.lookAt(-3,.55,-4.4);
          W.renderer.render(scene,W.camera);
          const mainJpg=W.renderer.domElement.toDataURL('image/jpeg',.88).split(',')[1];
          const originalCamera=W.camera.position.toArray();
          const originalCalls=W.renderer.info.render.calls, originalTriangles=W.renderer.info.render.triangles;
          const cb=new T.Box3().setFromObject(cover);
          W.camera.position.set(-.92,1.67,-3.15);W.camera.lookAt(-2.66,.82,-4.4);
          W.renderer.render(scene,W.camera);
          const closeJpg=W.renderer.domElement.toDataURL('image/jpeg',.88).split(',')[1];
          let meshes=0,detailTriangles=0;prop.traverse(m=>{if(m.isMesh){meshes++;detailTriangles+=(m.geometry.index?.count||m.geometry.attributes.position.count)/3*(m.isInstancedMesh?m.count:1)}});
          const bounds=new T.Box3().setFromObject(prop);
          let grounded=0;const wheels=scene.getObjectByName('alone-bed-wheels');
          if(wheels){wheels.geometry.computeBoundingBox();for(let i=0;i<wheels.count;i++){let mx=new T.Matrix4();wheels.getMatrixAt(i,mx);mx.premultiply(wheels.matrixWorld);let b=wheels.geometry.boundingBox.clone().applyMatrix4(mx);if(Math.abs(b.min.y)<1e-5)grounded++}}
          return {jpg:mainJpg,closeJpg,coverMaxY:cb.max.y,closeCamera:W.camera.position.toArray(),
            tier:bed?.userData.tier??'placeholder',meshBatches:meshes,detailTriangles,groundedWheels:grounded,
            bounds:{min:bounds.min.toArray(),max:bounds.max.toArray()},calls:originalCalls,
            sceneTriangles:originalTriangles,chapter:g.chapter,camera:originalCamera};
        }""")
        (out/f'{mode}-{version}.jpg').write_bytes(base64.b64decode(snap.pop('jpg')))
        (out/f'{mode}-{version}-close.jpg').write_bytes(base64.b64decode(snap.pop('closeJpg')))
        assert snap['chapter']==2,snap
        assert snap['tier']==('mobile' if mobile else 'medium'),snap
        assert snap['groundedWheels']==4 and snap['meshBatches']==8,snap
        assert abs(snap['bounds']['min'][1])<1e-5,snap
        assert snap['bounds']['min'][0]>=-4.0 and snap['bounds']['max'][0]<=-2.0,snap
        if version=='before':
            assert snap['detailTriangles']==(912 if mobile else 1616),snap
            assert abs(snap['coverMaxY']-.826)<1e-5,snap
        else:
            assert snap['detailTriangles']==(1788 if mobile else 3364),snap
            assert .854<snap['coverMaxY']<.865,snap
        page.evaluate('misfits.W.hold=false;misfits.g.fast=25')
        deadline=time.time()+40
        while time.time()<deadline:
            if page.locator('#goal').text_content().strip():break
            b=page.locator('#picks button').first
            if b.is_visible():b.click(timeout=3000)
            page.wait_for_timeout(100)
        first=page.locator('#goal').text_content().strip()
        assert first.startswith('Learn accessible one-finger'),first
        page.wait_for_function('misfits.target && misfits.g.spots?.length',timeout=10000)
        page.evaluate('misfits.g.fast=1')
        page.wait_for_function('misfits.g.mode?.walk && !misfits.W.held',timeout=10000)
        page.evaluate("Object.assign(misfits.eye,{x:0,z:3.5,y:1.62,yaw:0,pitch:0});misfits.W.held=false")
        start=page.evaluate('misfits.eye.z')
        if mobile:
            b=page.locator('[data-k="KeyW"]').bounding_box();cdp=ctx.new_cdp_session(page)
            xy={'x':b['x']+b['width']/2,'y':b['y']+b['height']/2}
            cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[xy]})
            page.wait_for_function("misfits.W.keys.has('KeyW')",timeout=4000);page.wait_for_timeout(700)
            cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        else:
            page.keyboard.down('KeyW');page.wait_for_timeout(700);page.keyboard.up('KeyW')
        finish=page.evaluate('misfits.eye.z')
        assert finish<start-.05,(start,finish)
        boundary=page.evaluate("""()=>{const {g,eye}=misfits;const old={...eye};eye.x=6.45;eye.z=0;g.mode.update(.05,2,0);let x=eye.x;Object.assign(eye,old);return x}""")
        assert abs(boundary-6.45)<1e-8,boundary
        # Existing interaction marker positioning only, not a claimed accessibility implementation.
        page.evaluate("const t=misfits.target;misfits.eye.x=t.x;misfits.eye.z=t.z;")
        page.wait_for_function('misfits.g.near',timeout=10000)
        if mobile:page.locator('#use').tap()
        else:page.keyboard.press('KeyE')
        page.wait_for_function("document.querySelector('#goal').textContent.startsWith('Select yes/no')",timeout=20000)
        snap.update({'movementDeltaM':round(start-finish,3),'boundaryX':boundary,'objectiveTransition':'Learn accessible one-finger → Select yes/no','savedChapter':page.evaluate("localStorage.getItem('alone.chapter')")})
    else:
        snap=page.evaluate("""()=>{let a=[];misfits.scene.traverse(m=>{if(m.name.startsWith('doobe-classroom-'))a.push([m.name,m.count]);});return {classBatches:a.sort(),bed:!!misfits.scene.getObjectByName('alone-medical-bed')};}""")
        assert len(snap['classBatches'])==6 and not snap['bed'],snap
    assert not errors,errors
    assert not [m for m in console if '404 (Not Found)' not in m],console
    assert not external,external
    row={'game':game,'version':version,'mode':mode,**snap,'pageErrors':errors,'consoleErrors':console[:20],'externalRequests':external,'offlineOrMissingPaths':sorted(set(missing))}
    print(json.dumps(row),flush=True);results.append(row);(out/'browser-results.json').write_text(json.dumps(results,indent=2))
    ctx.close()
with sync_playwright() as p:
    for game,mode,v in [(g,m,v) for g,m in [('alone','desktop'),('alone','touch'),('doobeflunkin','desktop')] for v in ['before','after']]:
        if os.environ.get('ONLY') and os.environ['ONLY']!=f'{game}:{mode}:{v}':continue
        b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio'])
        run(b,v,mode,game)
        b.close()
    if len(results)==6:
        assert results[-1]['classBatches']==results[-2]['classBatches']
        for i in [0,2]:
            base,candidate=results[i],results[i+1]
            assert base['camera']==candidate['camera']
            assert candidate['sceneTriangles']-base['sceneTriangles']==candidate['detailTriangles']-base['detailTriangles']
            assert candidate['calls']==base['calls']
            assert candidate['closeCamera']==base['closeCamera']
            assert base['objectiveTransition']==candidate['objectiveTransition'] and base['savedChapter']==candidate['savedChapter']
