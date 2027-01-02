from playwright.sync_api import sync_playwright
from pathlib import Path
import json, base64, time, mimetypes, os
from urllib.parse import urlparse
out=Path(os.environ.get('FLOOR_EVIDENCE','docs/realism-evidence/2027-01-02-limestone-floor'));out.mkdir(parents=True,exist_ok=True)
result=[]
def run(browser,version,mode,game='slaughterhaus-8'):
    mobile=mode=='touch'
    ctx=browser.new_context(viewport={'width':390 if mobile else 960,'height':844 if mobile else 540},has_touch=mobile,is_mobile=mobile,reduced_motion='reduce',device_scale_factor=1)
    page=ctx.new_page(); errors=[]; console=[]; external=[]; missing=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:console.append(m.text) if m.type=='error' else None)
    def route(r):
        u=urlparse(r.request.url)
        if u.netloc!='127.0.0.1:8765': external.append(r.request.url);r.abort()
        elif u.path.startswith('/api/'): missing.append(u.path); r.fulfill(status=404,body='offline fixture')
        else:
            f=Path(u.path.lstrip('/'))
            if f.is_file(): r.fulfill(status=200,body=f.read_bytes(),content_type='text/javascript' if f.suffix=='.js' else mimetypes.guess_type(f.name)[0] or 'application/octet-stream')
            else: missing.append(u.path);r.fulfill(status=404,body='not in sparse fixture')
    page.route('**/*',route)
    chapter=6 if game=='slaughterhaus-8' else 1
    page.add_init_script(f'''localStorage.setItem('{game}.chapter','{chapter}');localStorage.setItem('misfits.saga',JSON.stringify({{crossroads:{{choice:'remember'}}}}));let seed=793;Math.random=()=>{{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}};''')
    path='before/floor' if version=='before' else 'axiom0-casino/floor'
    page.goto(f'http://127.0.0.1:8765/{path}/{game}.html?kit=off',wait_until='domcontentloaded',timeout=30000)
    page.wait_for_function('window.misfits && misfits.g',timeout=30000)
    page.evaluate('misfits.g.fast=40')
    assert page.locator('#resume').is_visible()
    page.locator('#resume').click()
    page.wait_for_function("document.querySelector('#sound').getAttribute('aria-pressed')==='true'",timeout=12000)
    page.locator('#sound').click()
    slug='LIMESTONE COMPLEX' if game=='slaughterhaus-8' else 'ART CORNER'
    page.wait_for_function(f"document.querySelector('#slug').textContent.includes('{slug}')",timeout=30000)
    page.evaluate('misfits.g.fast=1')
    if game=='slaughterhaus-8':
        assert 'Remember' in page.locator('#carried').text_content()
        snap=page.evaluate('''() => {
           const {W,scene,g,eye}=misfits;
           W.hold=true; let lining=scene.getObjectByName('slaughterhaus8-limestone-lining');
           let group=lining?.parent; if(!group) scene.traverse(q=>{if(q.isGroup&&q.children.filter(m=>m.isMesh&&m.geometry?.parameters?.width===.5&&m.geometry?.parameters?.height===.32).length===30) group=q;});
           if(!group) throw Error('room not found');
           const details=lining?lining.children:group.children.filter(m=>m.isMesh&&m.geometry?.parameters?.width===.5&&m.geometry?.parameters?.height===.32);
           const floor=group.children[0]; W.camera.position.set(0,1.62,3);W.camera.lookAt(0,0,-1);
           W.renderer.render(scene,W.camera);
           return {floorName:floor.name,floorMap:!!floor.material.map,floorRoughnessMap:!!floor.material.roughnessMap,floorTriangles:floor.geometry.index.count/3,jpg:W.renderer.domElement.toDataURL('image/jpeg',.87).split(',')[1],tier:lining?.userData.tier??'placeholder',detailMeshes:details.length,triangles:details.reduce((s,m)=>s+(m.geometry.index?.count || m.geometry.attributes.position.count)/3,0),calls:W.renderer.info.render.calls,sceneTriangles:W.renderer.info.render.triangles,seededChapter:g.chapter};
        }''')
        assert snap['floorMap']==(version=='after') and snap['floorRoughnessMap']==(version=='after'),snap
        assert snap['floorTriangles']==12 and snap['detailMeshes']==4,snap
        if version=='after': assert snap['floorName']=='slaughterhaus8-limestone-floor'
        (out/f'{mode}-{version}.jpg').write_bytes(base64.b64decode(snap.pop('jpg')))
        page.evaluate('misfits.W.hold=false')
        # Accelerate only the authored waits; click actual dialogue cards; move test eye
        # to the first existing objective marker to isolate USE interaction.
        page.evaluate('misfits.g.fast=25')
        deadline=time.time()+35
        while time.time()<deadline:
            if page.locator('#goal').text_content().strip():break
            b=page.locator('#picks button').first
            if b.is_visible(): b.click(timeout=3000)
            page.wait_for_timeout(100)
        first=page.locator('#goal').text_content().strip()
        assert first.startswith('Keep the portable radio'),first
        page.wait_for_function('misfits.target && misfits.g.spots?.length',timeout=14000)
        page.evaluate('misfits.g.fast=1')
        page.wait_for_function('misfits.g.mode?.walk && !misfits.W.held',timeout=10000)
        page.evaluate('''() => {const {W,eye}=misfits; Object.assign(eye,{x:0,z:3.5,y:1.62,yaw:0,pitch:0});W.hold=false;W.held=false;}''')
        # Input is real through Chromium, not a fake position delta.
        start=page.evaluate('misfits.eye.z')
        if mobile:
            b=page.locator('[data-k="KeyW"]').bounding_box()
            cdp=ctx.new_cdp_session(page); xy={'x':b['x']+b['width']/2,'y':b['y']+b['height']/2}
            cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[xy]})
            page.wait_for_function("misfits.W.keys.has('KeyW')",timeout=4000)
            page.wait_for_timeout(800)
            cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        else:
            page.keyboard.down('KeyW'); page.wait_for_timeout(800); page.keyboard.up('KeyW')
        end=page.evaluate('misfits.eye.z')
        assert end < start-0.05,(start,end)
        boundary=page.evaluate('''() => {const {g,eye}=misfits; const old={...eye}; eye.x=10.45;eye.z=0;g.mode.update(.05,2,0);const x=eye.x;Object.assign(eye,old);return x;}''')
        assert abs(boundary-10.45)<1e-8,boundary
        page.evaluate('''()=>{const t=misfits.target;misfits.eye.x=t.x;misfits.eye.z=t.z;misfits.g.fast=1;}''')
        page.wait_for_function('misfits.g.near',timeout=10000)
        if mobile: page.locator('#use').tap()
        else: page.keyboard.press('KeyE')
        page.wait_for_function("document.querySelector('#goal').textContent.startsWith('Find protective routes')",timeout=20000)
        snap.update({'movementDeltaM':round(start-end,3),'blockedBoundaryX':boundary,'objectiveTransition':'Keep portable radio → Find protective routes','saveChapter':page.evaluate("localStorage.getItem('slaughterhaus-8.chapter')")})
    else:
        snap=page.evaluate('''()=>{const {scene}=misfits;let a=[];scene.traverse(m=>{if(m.name.startsWith('doobe-classroom-'))a.push([m.name,m.count]);});return {classBatches:a.sort(),limestone:!!scene.getObjectByName('slaughterhaus8-limestone-lining')};}''')
        assert len(snap['classBatches'])==6 and not snap['limestone'],snap
    assert not errors,errors
    assert not [m for m in console if '404 (Not Found)' not in m],console
    assert not external,external
    row={'game':game,'version':version,'mode':mode,**snap,'pageErrors':errors,'consoleErrors':console[:12],'externalRequests':external,'offlineOrMissingPaths':sorted(set(missing))}
    print(json.dumps(row),flush=True);result.append(row);(out/'browser-results.json').write_text(json.dumps(result,indent=2))
    ctx.close()
with sync_playwright() as p:
 for mode,v,game in [(m,v,'slaughterhaus-8') for m in ['desktop','touch'] for v in ['before','after']]+[('desktop',v,'doobeflunkin') for v in ['before','after']]:
  b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--no-zygote','--single-process','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio'])
  run(b,v,mode,game)
  b.close()
 assert len(result)==6 and result[-1]['classBatches']==result[-2]['classBatches']
 for i in (0,2):
  assert result[i]['detailMeshes']==result[i+1]['detailMeshes'] and result[i]['triangles']==result[i+1]['triangles']

