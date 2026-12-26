"""Source-paired, anonymous Prospect warehouse. Requires exact fixture sources + pinned Three."""
import functools, json, os, pathlib, threading, sys, time, math
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(os.environ.get('FIXTURE_ROOT','.')).resolve()
OUT=pathlib.Path(os.environ.get('EVIDENCE_DIR','evidence')).resolve()
OUT.mkdir(exist_ok=True,parents=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{server.server_port}'
profiles={'desktop':(960,540,False),'touch':(390,700,True)}
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio'])
 try:
  for profile in os.environ.get('PROFILES','desktop,touch').split(','):
   w,h,touch=profiles[profile]
   for version in ('baseline','candidate'):
    ctx=browser.new_context(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=touch,has_touch=touch,reduced_motion='no-preference',service_workers='block')
    try:
     page=ctx.new_page(); page.set_default_timeout(60000)
     errors=[]; warnings=[]; missing=[]
     page.on('pageerror',lambda e:errors.append(str(e)))
     page.on('console',lambda m:warnings.append(m.text[:500]) if any(x in m.text.lower() for x in ['shader error','webglprogram','gl_invalid','context lost']) else None)
     page.on('response',lambda r:missing.append([r.status,r.url]) if r.url.startswith(origin) and r.status>=400 and r.url.endswith(('.js','.css','.html')) else None)
     ctx.add_init_script("""let s=83713;Math.random=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
       const D=Date; window.__testTime='2026-12-25T18:00:00Z';window.Date=class extends D{constructor(...args){super(...(args.length?args:[window.__testTime]))}};
       """)
     def routed(route):
      u=route.request.url
      if not u.startswith(origin+'/') or '/api/' in u or '/ws' in u: return route.abort()
      if u.endswith('/campaign/pack.json'):return route.fulfill(json={'on':False,'signs':[],'banners':[],'videos':[]})
      if u.endswith('/prospect.js'):
       s=(ROOT/version/'axiom0-casino/floor/prospect.js').read_text()
       marker='requestAnimationFrame(loop); const raw'
       assert s.count(marker)==1
       s=s.replace(marker,'if(!window.__controlled) requestAnimationFrame(loop); const raw')
       # Disable the initial scheduling and permit deterministic source update
       # steps; rendering suppressed only during input/control operations.
       s=s.replace('requestAnimationFrame(loop);\nprospectOf_();','window.__controlled=true;\nprospectOf_();')
       s+='\nwindow.__v={THREE,renderer,scene,camera,outside,touch,step:(dt)=>loop(last+dt*1000)};'
       return route.fulfill(content_type='text/javascript',body=s)
      return route.continue_()
     page.route('**/*',routed)
     page.goto(f'{origin}/{version}/axiom0-casino/floor/prospect.html?crew=off&kit=off'+('&touch=1' if touch else ''),wait_until='domcontentloaded',timeout=90000)
     page.wait_for_function('window.Prospect&&window.__v',timeout=90000)
     print(profile,version,'ready',flush=True)
     # Hold only intermediate drawing, keeping every gameplay/update call.
     page.evaluate("""()=>{const v=__v;v.actualRender=v.renderer.render.bind(v.renderer);v.renderer.render=()=>{};}""")
     start=page.evaluate('Prospect.me.z')
     if touch:
      cdp=ctx.new_cdp_session(page)
      x,y=75,h*.55
      cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
      cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x,'y':y-44}]})
      page.evaluate('()=>{for(let i=0;i<6;i++)__v.step(.05)}')
      cdp.send('Input.dispatchTouchEvent',{'type':'touchCancel','touchPoints':[]})
      cdp.detach()
     else:
      page.keyboard.down('KeyW')
      page.evaluate('()=>{for(let i=0;i<6;i++)__v.step(.05)}')
      page.keyboard.up('KeyW')
     movement=start-page.evaluate('Prospect.me.z')
     assert movement>.2,(profile,version,movement)
     if touch:page.locator('#pr-t-board').tap()
     else:page.keyboard.press('KeyM')
     assert page.evaluate('Prospect.st.panel')
     panel=page.evaluate("""()=>({cars:document.querySelector('#pr-car').options.length,street:document.querySelectorAll('#pr-street li').length,world:document.querySelectorAll('#pr-world li').length})""")
     assert panel['cars']==8 and panel['street'] and panel['world'],panel
     page.locator('#pr-close').tap() if touch else page.locator('#pr-close').click()
     assert not page.evaluate('Prospect.st.panel')
     page.evaluate("""()=>Object.assign(Prospect.me,{x:9.4,z:16,yaw:Math.PI,pitch:0})""")
     if touch:page.locator('#pr-t-use').tap()
     else:page.keyboard.press('KeyE')
     assert page.evaluate('Prospect.st.cam')==0
     page.locator('#pr-cam-next').tap() if touch else page.locator('#pr-cam-next').click()
     assert page.evaluate('Prospect.st.cam')==1
     print(profile,version,'control pass',movement,flush=True)
     data=page.evaluate("""()=>{const v=__v,o=v.outside,T=v.THREE,r=v.renderer;
       const cars=()=>o.scene.children.filter(g=>g.isGroup&&[27.6,34.4].includes(g.position.z));
       const wheels=g=>g.children.filter(m=>m.isMesh&&m.position.y===.38);
       const cs=cars(),orig=cs.map(c=>c.position.x),phase=cs.map(c=>wheels(c)[0].rotation.z);
       // Real update from source, then restore rendering at the actual selected security camera.
       for(let i=0;i<5;i++)v.step(.05);
       const delta=cs.map((c,i)=>c.position.x-orig[i]),spins=cs.map((c,i)=>wheels(c)[0].rotation.z-phase[i]);
       const camera=o.cams[1].cam,prev=camera.aspect;camera.aspect=v.camera.aspect;camera.updateProjectionMatrix();
       const gl=r.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
       v.actualRender(o.scene,camera);gl.finish();
       const security={camera:camera.position.toArray(),quaternion:camera.quaternion.toArray(),aspect:camera.aspect,...r.info.render};
       camera.aspect=prev;camera.updateProjectionMatrix();
       return {delta,spins,vehicleX:cs.map(c=>c.position.x),lanes:cs.map(c=>c.position.z),wheelCount:cs.flatMap(wheels).length,geometryCount:new Set(cs.flatMap(wheels).map(w=>w.geometry)).size,materialCount:new Set(cs.flatMap(wheels).map(w=>w.material)).size,security,gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown'};}""")
     # source-page actual security monitor image, real software render
     page.screenshot(path=str(OUT/f'{version}-{profile}-security.jpg'),type='jpeg',quality=82,timeout=90000)
     # Isolate camera framing only, using same car and scene in both source revisions.
     detail=page.evaluate("""()=>{const v=__v,o=v.outside,T=v.THREE,r=v.renderer;
       const cars=o.scene.children.filter(g=>g.isGroup&&[27.6,34.4].includes(g.position.z));
       const c=cars[5],target=c.position.clone();
       const cam=new T.PerspectiveCamera(42,innerWidth/innerHeight,.1,150);
       cam.position.set(target.x+5.4,2.25,target.z+8.5);cam.lookAt(target.x,.73,target.z);cam.updateProjectionMatrix();
       v.actualRender(o.scene,cam);r.getContext().finish();
       return {pos:cam.position.toArray(),quaternion:cam.quaternion.toArray(),aspect:cam.aspect,...r.info.render};}""")
     page.locator('#stage canvas').screenshot(path=str(OUT/f'{version}-{profile}-wheel.jpg'),type='jpeg',quality=88,timeout=90000)
     # Live accessibility preference toggled while still in camera mode.
     page.emulate_media(reduced_motion='reduce')
     reduced=page.evaluate("""()=>{const v=__v;v.step(.05);return v.outside.scene.children.filter(g=>g.isGroup&&[27.6,34.4].includes(g.position.z)).flatMap(g=>g.children.filter(m=>m.isMesh&&m.position.y===.38)).every(w=>w.rotation.z===0)}""")
     assert reduced
     page.locator('#pr-cam-close').tap() if touch else page.locator('#pr-cam-close').click()
     assert page.evaluate('Prospect.st.cam') is None
     assert not errors and not warnings and not missing,(errors,warnings,missing)
     row={'profile':profile,'version':version,'movementM':movement,'panel':panel,'data':data,'detail':detail,'reducedMotionFrozen':reduced,'errors':errors,'warnings':warnings,'missingJS':missing}
     print(json.dumps(row),flush=True)
     with open(OUT/'browser-results.jsonl','a') as f:f.write(json.dumps(row)+'\n')
    finally:ctx.close()
 finally:browser.close();server.shutdown()
