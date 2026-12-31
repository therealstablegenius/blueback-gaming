"""Paired loopback-only software WebGL evidence; original recording and real controls."""
import argparse,base64,json,os,threading
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright

p=argparse.ArgumentParser()
for k in ('parent-render','out','chromium'):p.add_argument('--'+k,required=True)
p.add_argument('--variant',choices=['both','baseline','candidate'],default='both')
a=p.parse_args()
out=Path(a.out);out.mkdir(parents=True,exist_ok=True)
parent=Path(a.parent_render).read_text()
root=Path(__file__).resolve().parents[1]/'public'
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}'
audio="""(()=>{
 const Native=window.Audio;let ctx,last;
 window.Audio=function(...a){const el=new Native(...a);ctx ||= new AudioContext();
 const src=ctx.createMediaElementSource(el),ana=ctx.createAnalyser();
 src.connect(ana);ana.connect(ctx.destination);void ctx.resume();
 last={el,ana};return el};
 window.Audio.prototype=Native.prototype;
 window.probeAudio=()=>{if(!last)return null;const {el,ana}=last,v=new Float32Array(ana.fftSize);
 ana.getFloatTimeDomainData(v);return {file:el.src.split('/').pop(),time:el.currentTime,rms:Math.sqrt(v.reduce((s,n)=>s+n*n,0)/v.length)}};
})()"""
fixed="""async ({episode,id})=>{
 const T=await import('/casino-floor/three.module.js'),{WorldRenderer}=await import('/the-don/render.js'),
 {EPISODES}=await import('/the-don/campaign.js'),{createRun}=await import('/the-don/game-core.js');
 document.body.innerHTML='';document.body.style.cssText='margin:0;overflow:hidden';
 const host=document.createElement('div');host.style.cssText='width:100vw;height:100vh';document.body.append(host);
 const ep=EPISODES[episode-1],state=createRun(ep,'ally'),world=new WorldRenderer(host);world.setup(ep,state);
 const ob=state.objects.find(o=>o.id===id),obj=world.objects.get(id);
 const body=obj.children.find(m=>m.geometry?.type==='BoxGeometry'&&m.geometry.parameters.width===.95);
 const ring=obj.children.find(m=>m.geometry?.type==='RingGeometry');
 world.world.updateMatrixWorld(true);
 const floors=world.world.children.filter(o=>o.geometry?.type==='PlaneGeometry'&&o.geometry.parameters.width===190||
  o.geometry?.type==='BoxGeometry'&&o.geometry.parameters.height===.08&&[9,102].includes(o.geometry.parameters.width));
 const hits=new T.Raycaster(new T.Vector3(ob.x,10,ob.z),new T.Vector3(0,-1,0)).intersectObjects(floors);
 const ground=hits[0].point.y;
 const bodyBounds=new T.Box3().setFromObject(body,true),ringBounds=new T.Box3().setFromObject(ring,true);
 const camera=world.camera,dist=world.low?1.3:1;
 camera.position.set(ob.x+2.5*dist,1.05,ob.z+3.5*dist);
 camera.lookAt(ob.x,.35,ob.z);camera.updateMatrixWorld();world.observer.disconnect();
 world.renderer.render(world.scene,camera);
 const count=o=>o.geometry.index?.count??o.geometry.attributes.position.count;
 return {episode,id,three:T.REVISION,low:world.low,ground,caseBottom:bodyBounds.min.y,
  gap:bodyBounds.min.y-ground,ringClearance:ringBounds.min.y-ground,position:[ob.x,ob.z],
  camera:camera.position.toArray(),target:[ob.x,.35,ob.z],markerTriangles:obj.children.reduce((n,o)=>n+count(o)/3,0),
  markerMeshes:obj.children.length,render:{...world.renderer.info.render},
  objectivePositions:state.objects.map(o=>[o.id,o.x,o.z]),obstacles:state.obstacles};
}"""
def capture(page,context,name):
 shot=context.new_cdp_session(page).send('Page.captureScreenshot',{'format':'jpeg','quality':82,'fromSurface':True,'captureBeyondViewport':False})
 (out/(name+'.jpg')).write_bytes(base64.b64decode(shot['data']))
results=[]
profiles=[('desktop',dict(viewport={'width':1100,'height':700})),('touch',dict(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True))]
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=a.chromium,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  for variant in ('baseline','candidate'):
   if a.variant not in ('both',variant):continue
   for profile,opts in profiles:
    c=b.new_context(**opts);page=c.new_page();errors=[];failed=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('response',lambda r:failed.append([r.status,r.url]) if r.status>=400 else None)
    page.on('requestfailed',lambda r:failed.append([r.failure,r.url]) if r.failure!='net::ERR_ABORTED' else None)
    if variant=='baseline':
     c.route('**/the-don/render.js',lambda r:r.fulfill(status=200,content_type='application/javascript',body=parent))
    page.add_init_script(audio)
    page.goto(base+'/the-don/index.html',wait_until='domcontentloaded')
    page.wait_for_function("document.body.dataset.ready==='true'",timeout=45000)
    page.wait_for_function("document.querySelector('#sound').textContent==='Narration on'")
    def click(sel):
     loc=page.locator(sel)
     if profile=='touch':loc.tap(timeout=20000)
     else:loc.click(timeout=20000)
    click('#home-narrate')
    page.wait_for_function("window.probeAudio()?.file==='opening.mp3'&&window.probeAudio().time>.4&&window.probeAudio().rms>.005",timeout=25000)
    voice=page.evaluate('window.probeAudio()')
    click('#choose');click('#episode-grid button:nth-child(5)');click('#launch')
    page.wait_for_function("window.TheDon.snapshot().screen==='playing'&&window.TheDon.snapshot().episode===5",timeout=30000)
    initial=page.evaluate('window.TheDon.snapshot()');save=page.evaluate("localStorage.getItem('bb-the-don-v1')")
    if profile=='desktop':page.keyboard.down('ArrowUp')
    else:
     rect=page.locator('[data-key=ArrowUp]').bounding_box();cdp=c.new_cdp_session(page)
     cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':rect['x']+rect['width']/2,'y':rect['y']+rect['height']/2}]})
    try:
     moved=page.wait_for_function("z=>{let s=window.TheDon.snapshot();return s.player.z<z-.75&&s}",arg=initial['player']['z'],timeout=30000).json_value()
    finally:
     if profile=='desktop':page.keyboard.up('ArrowUp')
     else:cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    click('#pause');page.wait_for_function("window.TheDon.snapshot().screen==='paused'")
    paused=page.evaluate('window.TheDon.snapshot()')
    assert initial['objectives']==paused['objectives'] and initial['progress']==paused['progress']==0
    assert page.evaluate("localStorage.getItem('bb-the-don-v1')")==save
    capture(page,c,f'{variant}-{profile}-game')
    click('#pause');page.wait_for_function("window.TheDon.snapshot().screen==='playing'")
    print(json.dumps(dict(variant=variant,profile=profile,browser=b.version,voice=voice,movement=moved['player']['z']-initial['player']['z'],pauseResume=True,saveUnchanged=True,objectivesUnchanged=True)),flush=True)
    for ep,ident in [(3,'o0'),(5,'o1')]:
     page.goto(base+'/the-don/README.md',wait_until='domcontentloaded')
     scene=page.evaluate(fixed,{'episode':ep,'id':ident})
     capture(page,c,f'{variant}-{profile}-ep{ep}')
     assert scene['markerTriangles']==84 and scene['markerMeshes']==3,scene
     if variant=='candidate':
      assert abs(scene['gap'])<1e-6 and abs(scene['ringClearance']-.03)<1e-6,scene
     else:
      assert abs(scene['gap']-(.125 if ep==3 else .02))<1e-6,scene
      assert abs(scene['ringClearance']-(.09 if ep==3 else -.015))<1e-6,scene
     rec=dict(variant=variant,profile=profile,scene=scene);results.append(rec);print(json.dumps(rec),flush=True)
    assert not errors and not failed,(errors,failed)
    print(json.dumps(dict(variant=variant,profile=profile,pageErrors=errors,requestFailures=failed)),flush=True)
    c.close()
  b.close()
 if a.variant=='both':
  for profile,_ in profiles:
   for ep in (3,5):
    pre,post=[x['scene'] for x in results if x['profile']==profile and x['scene']['episode']==ep]
    for key in ('position','camera','target','markerTriangles','markerMeshes','objectivePositions','obstacles'):
     assert pre[key]==post[key],(profile,ep,key)
finally:server.shutdown()
