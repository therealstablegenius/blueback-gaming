"""Paired actual browser evidence for original civilian lip contact.
Only the test harness positions participants and suppresses unrelated enemies.
Uses installed original narration and real controls; never connects to production.
"""
import argparse,json,threading
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser()
for k in ('before','after','out'):p.add_argument('--'+k,type=Path,required=True)
p.add_argument('--chromium',required=True)
p.add_argument('--variant',choices=['both','baseline','candidate'],default='both')
a=p.parse_args();a.out.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
probe="""
window.__prepare=()=>{
 state.drones=[];state.shots=[];state.enemyShots=[];state.spawnCd=999;
 Object.assign(state.objects[0],{x:state.player.x,z:state.player.z-2});
};
window.__probe=()=>({screen,time:state.time,player:{...state.player},objects:world.objectiveSnapshot()});
"""
fixture="""async ({civilian,angle})=>{
 const T=await import('/casino-floor/three.module.js'),R=await import('/the-don/character-rig.js');
 document.body.replaceChildren();document.body.style.cssText='margin:0;background:#313d40;overflow:hidden';
 const scene=new T.Scene();scene.background=new T.Color(0x313d40);
 scene.add(new T.HemisphereLight(0xdce6ed,0x92785b,2.05));
 const sun=new T.DirectionalLight(0xffe4c4,3);sun.position.set(-3,5,4);scene.add(sun);
 const floor=new T.Mesh(new T.PlaneGeometry(12,12),new T.MeshStandardMaterial({color:0x6c7778,roughness:1}));
 floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
 const actor=R.buildCharacterRig(false,civilian);R.updateCharacterRig(actor,{x:0,z:0,heading:0,hp:100},0,true);
 scene.add(actor);actor.updateMatrixWorld(true);
 const w=innerWidth,h=innerHeight,renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;
 renderer.toneMappingExposure=1.22;renderer.setSize(w,h);document.body.append(renderer.domElement);
 const head=actor.userData.head;
 const target=head.localToWorld(new T.Vector3(0,.10,.015)),camera=new T.PerspectiveCamera(38,w/h,.01,100);
 camera.position.copy(target).add(new T.Vector3(Math.sin(angle),.13,Math.cos(angle)).normalize().multiplyScalar(w<h?1.65:1.12));
 camera.lookAt(target);renderer.render(scene,camera);
 const u=actor.userData,parts=[u.upperLip,u.lowerLip,u.mouth,...u.corners].filter(m=>m.isMesh);
 const result={civilian,angle,camera:camera.position.toArray(),target:target.toArray(),
  dimensions:[w,h],meshCount:parts.length,vertices:parts.reduce((s,m)=>s+m.geometry.attributes.position.count,0),
  triangles:parts.reduce((s,m)=>s+m.geometry.index.count/3,0),worldBounds:parts.map(m=>{const b=new T.Box3().setFromObject(m,true);return [b.min.toArray(),b.max.toArray()]}),
  drawCalls:renderer.info.render.calls,renderedTriangles:renderer.info.render.triangles,three:T.REVISION};
 renderer.dispose();return result;
}"""
audio="""(()=>{const Native=window.Audio;let ctx;const records=[];window.Audio=function(...args){
 const el=new Native(...args),rec={el,peak:0,blocks:0};records.push(rec);
 ctx ||= new AudioContext();const source=ctx.createMediaElementSource(el),meter=ctx.createScriptProcessor(2048,1,1),silent=ctx.createGain();silent.gain.value=0;
 source.connect(ctx.destination);source.connect(meter);meter.connect(silent);silent.connect(ctx.destination);
 meter.onaudioprocess=e=>{const v=e.inputBuffer.getChannelData(0),rms=Math.sqrt(v.reduce((s,x)=>s+x*x,0)/v.length);rec.peak=Math.max(rec.peak,rms);if(rms>.005)rec.blocks++;};void ctx.resume();return el};
 window.Audio.prototype=Native.prototype;window.__audio=()=>records.map(r=>({file:r.el.src.split('/').pop(),t:r.el.currentTime,peak:r.peak,blocks:r.blocks}));})()"""
profiles=[('desktop',dict(viewport={'width':1100,'height':700})),('touch',dict(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True))]
pairs={}
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=a.chromium,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for variant,base in [('baseline',a.before),('candidate',a.after)]:
  if a.variant not in ('both',variant):continue
  root=base.resolve()/'public'
  server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root)))
  threading.Thread(target=server.serve_forever,daemon=True).start()
  try:
   for profile,options in profiles:
    c=b.new_context(**options);page=c.new_page();errors=[];failures=[];external=[]
    def loopback(route):
     if route.request.url.startswith(f'http://127.0.0.1:{server.server_port}/'):route.continue_()
     else:external.append(route.request.url);route.abort()
    c.route('**/*',loopback)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('response',lambda r:failures.append([r.status,r.url]) if r.status>=400 else None)
    page.on('requestfailed',lambda r:failures.append([r.failure,r.url]) if r.failure!='net::ERR_ABORTED' else None)
    page.add_init_script(audio)
    src=(root/'the-don/game.js').read_text()+probe
    c.route('**/the-don/game.js',lambda route:route.fulfill(status=200,content_type='application/javascript',body=src))
    url=f'http://127.0.0.1:{server.server_port}/the-don/index.html'
    def click(sel):
     loc=page.locator(sel)
     if profile=='touch':loc.tap(timeout=20000)
     else:loc.click(timeout=20000)
    page.goto(url,wait_until='domcontentloaded',timeout=60000)
    page.wait_for_function("document.body.dataset.ready==='true'",timeout=45000)
    page.wait_for_function("document.querySelector('#sound').textContent==='Narration on'",timeout=20000)
    click('#play-ally' if profile=='desktop' else '#play-don');click('#choose')
    if profile=='touch':page.locator('#episode-grid button').nth(6).tap()
    else:page.locator('#episode-grid button').nth(6).click()
    click('#launch')
    page.wait_for_function("window.TheDon.snapshot().screen==='playing' && window.TheDon.snapshot().episode===7")
    save=page.evaluate("localStorage.getItem('bb-the-don-v1')")
    memory=page.evaluate("localStorage.getItem('bb-the-don-character-v1')")
    page.evaluate('window.__prepare()')
    if profile=='desktop':page.keyboard.press('e')
    else:click('#touch-interact')
    page.wait_for_function("window.__probe().objects[0].state==='following'",timeout=20000)
    page.wait_for_function("window.__audio().some(x=>x.file==='cue-0215.mp3'&&x.t>.4&&x.peak>.005&&x.blocks>0)",timeout=20000)
    media=page.evaluate("window.__audio().filter(x=>x.file==='cue-0215.mp3').at(-1)")
    initial=page.evaluate('window.__probe()')
    if profile=='desktop':page.keyboard.down('ArrowUp')
    else:
     r=page.locator('[data-key=ArrowUp]').bounding_box();cdp=c.new_cdp_session(page)
     cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':r['x']+r['width']/2,'y':r['y']+r['height']/2}]})
    try:page.wait_for_function('z=>window.__probe().player.z<z-6',arg=initial['player']['z'],timeout=30000)
    finally:
     if profile=='desktop':page.keyboard.up('ArrowUp')
     else:cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    moved=page.evaluate('window.__probe()')
    assert moved['player']['z']<initial['player']['z']-6
    assert moved['objects'][0]['z']<initial['objects'][0]['z']-.5
    page.screenshot(path=str(a.out/f'{variant}-{profile}-playable.jpg'),type='jpeg',quality=83,timeout=90000)
    click('#pause');paused=page.evaluate("window.TheDon.snapshot()")
    assert paused['screen']=='paused'
    assert page.evaluate("localStorage.getItem('bb-the-don-v1')")==save
    assert page.evaluate("localStorage.getItem('bb-the-don-character-v1')")==memory
    assert paused['rig']['player']['don']==(profile=='touch')
    assert paused['rig']['ally']['don']==(profile=='desktop')
    # Fixed, isolated native WebGL fixture. Exact same role, camera, lights and viewport across pairs.
    metrics=[]
    for angle,kind in [(0.,'front'),(.95,'oblique')]:
     civilian=True
     page.goto(url.replace('index.html','the-don.css'),wait_until='domcontentloaded')
     m=page.evaluate(fixture,{'civilian':civilian,'angle':angle});metrics.append(m)
     assert m['meshCount']==(3 if variant=='candidate' else 5),m
     assert m['triangles']==(480 if variant=='candidate' else 1760),m
     assert m['vertices']==(325 if variant=='candidate' else 1105),m
     page.screenshot(path=str(a.out/f'{variant}-{profile}-{kind}.jpg'),type='jpeg',quality=90,timeout=90000)
    if variant=='baseline':pairs[profile]=metrics
    elif profile in pairs:
     for old,new in zip(pairs[profile],metrics):
      assert old['camera']==new['camera'] and old['target']==new['target'] and old['dimensions']==new['dimensions']
      assert new['drawCalls']==old['drawCalls']-2,(old,new)
      assert new['renderedTriangles']==old['renderedTriangles']-1280,(old,new)
    assert not errors and not failures and not external,(errors,failures,external)
    print(json.dumps(dict(variant=variant,profile=profile,browser=b.version,metrics=metrics,
     playerTravel=moved['player']['z']-initial['player']['z'],survivorTravel=moved['objects'][0]['z']-initial['objects'][0]['z'],
     recordedMedia=media,saveUnchanged=True,memoryUnchanged=True,pageErrors=errors,requestFailures=failures,externalRequests=external)),flush=True)
    c.close()
  finally:server.shutdown()
 b.close()

