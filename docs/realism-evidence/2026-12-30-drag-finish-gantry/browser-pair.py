from pathlib import Path
from playwright.sync_api import sync_playwright
import json,base64,os
ROOT=Path(os.environ.get('DRAG_ROOT','/tmp/drag-realism-1247'))
PORT=int(os.environ.get('DRAG_PORT','8877'))
ORIGIN=f'http://127.0.0.1:{PORT}'
results=[]
with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=os.environ.get('DRAG_CHROMIUM','/tmp/chromium'),headless=True,args=['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio'])
  for mode in ('desktop','touch'):
    for version in ('before','after'):
      context=browser.new_context(viewport={'width':960,'height':600} if mode=='desktop' else {'width':412,'height':800},device_scale_factor=1,has_touch=mode=='touch',is_mobile=mode=='touch',reduced_motion='reduce')
      page=context.new_page();page.set_default_timeout(60000);errors=[];failed=[];external=[]
      page.on('pageerror',lambda e:errors.append(str(e)))
      page.on('response',lambda r:failed.append([r.status,r.url.replace(ORIGIN,'')]) if r.status>=400 else None)
      # Fixed, controllable callback clock; seed only the test page. No production script or timing change.
      page.add_init_script("""let next=[],tick=0,clock=null,seed=0x3937; Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};window.requestAnimationFrame=fn=>{next.push(fn);return ++tick};window.__step=(n=1)=>{if(clock===null)clock=performance.now();for(let i=0;i<n;i++){clock+=50;let q=next;next=[];for(let fn of q)fn(clock)}};""")
      source=(ROOT/version/'axiom0-casino/floor/drag.js').read_text()
      def route(r):
        url=r.request.url
        if url==f'{ORIGIN}/media/dealer-howard.jpg':r.fulfill(path=str(ROOT/'dealer-howard.jpg'),content_type='image/jpeg')
        elif url==f'{ORIGIN}/{version}/axiom0-casino/floor/drag.js':r.fulfill(body=source+'\nwindow.__dragEvidence={R,scene,cam,sign};',content_type='application/javascript')
        elif url.startswith(ORIGIN+'/'):r.continue_()
        else:external.append(url);r.abort()
      page.route('**/*',route)
      st={'mode':mode,'version':version}
      try:
        page.goto(f'{ORIGIN}/{version}/axiom0-casino/floor/drag.html?kit=off'+('&quality=low' if mode=='touch' else ''), wait_until='load')
        page.wait_for_function('window.Drag && window.__dragEvidence')
        page.evaluate('window.__step(1)')
        st['geometry']=page.evaluate("""async () => { const T=await import('./three.module.js'),{R,scene,cam,sign}=__dragEvidence,q=Drag.D.QUARTER;
          const B=new T.Box3(new T.Vector3(-.5,-.5,-.5),new T.Vector3(.5,.5,.5)),M=new T.Matrix4();let postBatch,rows;
          for(const o of scene.children){if(!o.isInstancedMesh)continue;let a=[];for(let i=0;i<o.count;i++){o.getMatrixAt(i,M);a.push(B.clone().applyMatrix4(M))}if(a.some(b=>Math.abs(b.getCenter(new T.Vector3()).y-7.8)<1e-4 && Math.abs(b.getSize(new T.Vector3()).x-14.4)<1e-4)){postBatch=o;rows=a;break}}
          const pos=b=>b.getCenter(new T.Vector3()),dim=b=>b.getSize(new T.Vector3());const beam=rows.find(b=>Math.abs(pos(b).y-7.8)<1e-4),panel=rows.find(b=>Math.abs(pos(b).y-9.6)<1e-4),mounts=rows.filter(b=>Math.abs(pos(b).y-8.2)<1e-4);const ov=(a,b)=>Math.min(...['x','y','z'].map(k=>Math.min(a.max[k],b.max[k])-Math.max(a.min[k],b.min[k])));
          return {rev:T.REVISION,webgl2:R.capabilities.isWebGL2,instances:postBatch.count,batchTriangles:postBatch.count*postBatch.geometry.index.count/3,drawCalls:R.info.render.calls,triangles:R.info.render.triangles,beamToFaceY:sign.position.y-sign.geometry.parameters.height/2-beam.max.y,panelDepth:panel?dim(panel).z:null,faceOffset:panel?panel.min.z-sign.position.z:null,supports:mounts.map(b=>({x:pos(b).x,beam:ov(b,beam),panel:panel?ov(b,panel):null})),sign:[...sign.position.toArray(),sign.geometry.parameters.width,sign.geometry.parameters.height]}; }""")
        # Same camera in the real loaded scene (not an isolated reconstruction), rendered synchronously then read.
        capture=page.evaluate("""() => {const {R,scene,cam}=__dragEvidence;const q=Drag.D.QUARTER,portrait=innerWidth<innerHeight;cam.position.set(portrait?10:10,11.5,q-(portrait?40:24));cam.lookAt(0,8.6,q);cam.fov=portrait?42:36;cam.updateProjectionMatrix();R.render(scene,cam);return {png:R.domElement.toDataURL('image/png'),camera:cam.position.toArray(),fov:cam.fov,aspect:cam.aspect,calls:R.info.render.calls,triangles:R.info.render.triangles};}""")
        (ROOT/'evidence'/f'{mode}-{version}.png').write_bytes(base64.b64decode(capture.pop('png').split(',')[1])); st['capture']=capture
        # Real events over the game's unchanged UI; accelerate deterministic simulation clock with render disabled between checkpoints.
        start=page.locator('#race');start.tap() if mode=='touch' else start.click()
        page.evaluate("""() => {const {R}=__dragEvidence; const r=R.render;R.render=()=>{};try{while(Drag.race.t<.05)window.__step(1);}finally{R.render=r;}window.__step(1);}""")
        st['green']=page.evaluate('({t:Drag.race.t,light:document.querySelector("#tree .g").classList.contains("on"),me:Drag.race.me.left})')
        if mode=='touch':page.locator('#b-go').tap()
        else:page.keyboard.press('Space')
        st['launch']=page.evaluate('({left:Drag.race.me.left,button:document.querySelector("#b-go").textContent})')
        page.evaluate("""() => {const {R}=__dragEvidence,r=R.render;R.render=()=>{};try{for(let i=0;i<160&&Drag.race.me.rpm<.94;i++)window.__step(1)}finally{R.render=r}window.__step(1);}""")
        st['preShift']=page.evaluate('({gear:Drag.race.me.gear,s:Drag.race.me.s,rpm:Drag.race.me.rpm})')
        if mode=='touch':page.locator('#b-go').tap();page.locator('#b-burst').tap()
        else:page.keyboard.press('Space');page.keyboard.press('KeyB')
        page.evaluate('window.__step(1)')
        st['postShift']=page.evaluate('({gear:Drag.race.me.gear,s:Drag.race.me.s,burst:Drag.race.me.burning,button:document.querySelector("#b-go").textContent})')
        page.evaluate("""() => {const {R}=__dragEvidence,r=R.render;R.render=()=>{};try{for(let i=0;i<2200&&!Drag.race.done;i++)window.__step(1)}finally{R.render=r}window.__step(1);}""")
        st['finish']=page.evaluate('({finished:Drag.race.done,dist:Drag.race.me.s,time:Drag.race.me.time,seen:!document.querySelector("#end").hidden,result:document.querySelector("#end-t").textContent,save:JSON.parse(localStorage.getItem("bb-drag")||"{}")})')
        assert st['geometry']['webgl2'] and st['green']['light'] and st['launch']['left']>=0 and st['preShift']['s']>0 and st['postShift']['gear']>st['preShift']['gear'] and st['finish']['finished'] and st['finish']['seen'],st
        back=page.locator('#back');back.tap() if mode=='touch' else back.click();st['menuReturn']=page.evaluate('!document.querySelector("#menu").hidden && Drag.race===null')
        assert st['menuReturn'];st['ok']=True
      except Exception as e:st['ok']=False;st['exception']=str(e)
      finally:
        st.update(pageErrors=errors,httpErrors=failed,externalBlocked=external);results.append(st); (ROOT/'evidence'/'browser-results.json').write_text(json.dumps(results,indent=2));print(json.dumps(st),flush=True);context.close()
  browser.close()
assert len(results)==4 and all(r['ok']and not r['pageErrors'] and not r['httpErrors'] and not r['externalBlocked'] for r in results)
