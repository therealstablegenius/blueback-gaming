"""Paired actual Estates page using exact target sources intercepted locally.
BB_DIST, BB_WORK, CHROMIUM required. No external network or account/transaction API.
"""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
import os, json, base64, math
base=Path(os.environ['BB_DIST']).resolve()
work=Path(os.environ['BB_WORK']).resolve()
out=work/'evidence';out.mkdir(exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw): super().__init__(*a,directory=str(base),**kw)
 def log_message(self,*a): pass
 def copyfile(self,s,o):
  try: super().copyfile(s,o)
  except (BrokenPipeError,ConnectionResetError): pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler);Thread(target=server.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{server.server_port}'
results={}
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ['CHROMIUM'],args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True)
 for profile in ('desktop','touch'):
  mobile=profile=='touch'; width,height=(390,844) if mobile else (960,540)
  for ver in ('before','after'):
   c=browser.new_context(viewport={'width':width,'height':height},device_scale_factor=1,is_mobile=mobile,has_touch=mobile,reduced_motion='reduce',service_workers='block')
   def route(r):
    u=r.request.url
    if not u.startswith(origin+'/') or '/api/' in u: return r.abort()
    name=u.split('?')[0].split('/')[-1]
    if name in ('estate-world.js','estates.js'):
     f=work/(ver+('-world.js' if name=='estate-world.js' else '-estates.js'))
     return r.fulfill(path=str(f),content_type='text/javascript')
    return r.continue_()
   c.route('**/*',route)
   c.add_init_script("let seed=824911;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};window.WebSocket=class{constructor(){this.readyState=3}addEventListener(){}close(){}send(){}};")
   page=c.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   page.goto(origin+'/casino-floor/estates.html?sky=day&wx=clear&ground=dry&photo=off&quality='+('low&touch=1' if mobile else 'low'),wait_until='domcontentloaded',timeout=90000)
   page.wait_for_function('window.Estates && document.querySelector("#es-deeds button")',timeout=120000)
   go=page.locator('#es-deeds button').first
   go.tap(timeout=45000) if mobile else go.click(timeout=45000)
   page.wait_for_function("Estates.st.mode==='estate'",timeout=60000)
   story=page.locator('#es-story-go')
   if story.is_visible(): story.tap(timeout=30000) if mobile else story.click(timeout=30000)
   before=page.evaluate('()=>[Estates.me.x,Estates.me.z]')
   if mobile:
    cd=c.new_cdp_session(page)
    cd.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':70,'y':430}]})
    cd.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':70,'y':350}]})
    try: page.wait_for_function('([x,z])=>Math.hypot(Estates.me.x-x,Estates.me.z-z)>.2',arg=before,timeout=30000)
    finally: cd.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});cd.detach()
   else:
    page.keyboard.down('KeyW')
    try: page.wait_for_function('([x,z])=>Math.hypot(Estates.me.x-x,Estates.me.z-z)>.2',arg=before,timeout=30000)
    finally: page.keyboard.up('KeyW')
   moved=page.evaluate('()=>[Estates.me.x,Estates.me.z]')
   # Existing stable menu and mount/dismount API exercised in actual page.
   page.evaluate('()=>Estates.openStable()')
   page.wait_for_function('!document.getElementById("es-stable").hidden')
   horse=page.locator('#es-horses button').first
   if horse.count()==0: horse=page.locator('#es-horses .es-card').first
   if horse.count() and horse.is_visible():
    horse.tap(timeout=20000) if mobile else horse.click(timeout=20000)
   else:
    page.evaluate('()=>{document.getElementById("es-stable").hidden=true;const b=Estates.estates[Estates.st.estate];Estates.mount(b.horses[0],b)}')
   page.wait_for_function('!!Estates.me.horse',timeout=30000)
   page.evaluate('()=>Estates.dismount()')
   assert page.evaluate('!Estates.me.horse')
   # Flight entry via existing test/debug hook; test one camera control in actual flight.
   page.evaluate('()=>Estates.startFlight(Estates.st.estate,null)')
   page.wait_for_function("Estates.st.mode==='flight' && !!Estates.jet",timeout=45000)
   view=page.evaluate('Estates.st.view')
   button=page.locator('#b-view')
   button.tap(timeout=30000) if mobile else page.keyboard.press('KeyV')
   page.wait_for_function('(v)=>Estates.st.view!==v',arg=view,timeout=30000)
   data=page.evaluate("""async(ver)=>{
     const E=Estates, THREE=await import('/casino-floor/three.module.js'), W=await import('/casino-floor/estate-world.js');
     const b=E.estates[E.st.estate], sock=b.sock, mesh=ver==='after'?sock.getObjectByName('wind-cone-fabric'):sock;
     // Same deterministic condition & camera through actual installed visual object;
     // test only, not changing the game build's gameplay or weather.
     const wind=E.jet.wind, originalWind={...wind}, activeDir=wind.dir, activeKt=wind.kt;
     const camera=E.camera,r=E.renderer,gl=r.getContext();const pos=mesh.geometry.attributes.position;
     E.scene.updateMatrixWorld(true);
     function info(){
       sock.updateMatrixWorld(true);
       const corners=[];for(let i=0;i<pos.count;i++){const v=new THREE.Vector3().fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld);corners.push(v.toArray())}
       const box=new THREE.Box3().setFromObject(sock,true);
       const ring=sock.getObjectByName('wind-cone-throat-ring'),stay=sock.getObjectByName('wind-cone-stay');
       const dirVec=new THREE.Vector3(1,0,0).applyQuaternion(sock.quaternion);
       const bounds=[box.min.toArray(),box.max.toArray()];
       return {vertices:pos.count,clothTriangles:mesh.geometry.index.count/3,totalTriangles:ver==='after'?sock.children.reduce((s,m)=>s+m.geometry.index.count/3,0):mesh.geometry.index.count/3, meshes:ver==='after'?sock.children.length:1,bounds,direction:dirVec.toArray(),attachment:!!ring&&!!stay};
     }
     let live=info();
     // Check actual scene tick consuming flight wind. Exact candidate yaw applied by tick.
     if(ver==='after'){b.tick(0,0,wind); live=info();}
     if(ver==='after') W.poseEstateWindCone(sock,{dir:1.5*Math.PI,kt:15},0,true);
     else sock.rotation.x=0;
     // Use same fixed mast-relative camera for parent and candidate.
     const p=b.root.localToWorld(new THREE.Vector3(60,6.55,b.runway.z-b.e.z+36));
     camera.position.set(p.x+7.8,p.y+2.2,p.z+10);camera.lookAt(p.x+1.6,p.y-.3,p.z);camera.fov=40;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
     r.setPixelRatio(1);r.setSize(innerWidth,innerHeight);r.info.autoReset=false;
     const times=[];let draws,triangles;
     for(let i=0;i<4;i++){r.info.reset();const start=performance.now();r.render(E.scene,camera);gl.finish();times.push(performance.now()-start);draws=r.info.render.calls;triangles=r.info.render.triangles;}
     const shot=r.domElement.toDataURL('image/jpeg',.90);r.info.autoReset=true;
     const detail=info();
     return {ver,profile:innerWidth<500?'touch':'desktop',wind:originalWind,live,directionExpected:[-Math.sin(activeDir),0,Math.cos(activeDir)],full:detail,camera:camera.position.toArray(),mast:p.toArray(),sceneDraws:draws,sceneTriangles:triangles,times,shot,flightMode:E.st.mode,view:E.st.view,runway:b.runway,saveState:JSON.parse(localStorage.getItem('bb-truth-ave-v1')).estateLast,renderer:gl.getParameter(gl.RENDERER)};
   }""",ver)
   shot=data.pop('shot');(out/f'{ver}-{profile}.jpg').write_bytes(base64.b64decode(shot.split(',')[1]))
   data['moveM']=math.hypot(moved[0]-before[0],moved[1]-before[1]);data['pageErrors']=errors
   results[f'{ver}-{profile}']=data;(out/'browser-results.json').write_text(json.dumps(results,indent=2))
   print(profile,ver,data['full'],'motion',data['moveM'],'draws',data['sceneDraws'],'errors',errors,flush=True)
   assert data['flightMode']=='flight' and data['moveM']>.2
   if ver=='after':
    assert data['full']['attachment'] and data['full']['meshes']==3
    assert max(abs(a-b) for a,b in zip(data['live']['direction'],data['directionExpected']))<1e-6
   # blocked external network can expose pre-existing errors; report rather than silently declaring success
   assert not errors,errors
   c.close()
  a,b=results['before-'+profile],results['after-'+profile]
  assert a['camera']==b['camera'] and a['mast']==b['mast'] and a['runway']==b['runway']
 browser.close()
server.shutdown()
