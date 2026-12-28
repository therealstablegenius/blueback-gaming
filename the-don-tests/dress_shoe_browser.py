"""Local scoped Don role, narration, control and matched-camera dress-shoe evidence."""
import argparse, functools, json, threading
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
parser=argparse.ArgumentParser()
parser.add_argument('--before',required=True,type=Path)
parser.add_argument('--after',required=True,type=Path)
parser.add_argument('--output',required=True,type=Path)
parser.add_argument('--chromium',required=True)
parser.add_argument('--variant',choices=['both','before','after'],default='both')
args=parser.parse_args()
args.output.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_): pass
def serve(root):
    server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root.resolve())))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    return server,f'http://127.0.0.1:{server.server_port}'
audio_probe="""(() => {
 const Native=window.Audio, AC=window.AudioContext||window.webkitAudioContext; let ctx; const records=[];
 window.Audio=function(...args){
  const a=new Native(...args),rec={a};records.push(rec);
  try{ctx ||= new AC();let src=ctx.createMediaElementSource(a),analyser=ctx.createAnalyser();
   analyser.fftSize=2048;src.connect(analyser);analyser.connect(ctx.destination);rec.analyser=analyser;void ctx.resume();
  }catch(e){rec.error=String(e);}
  return a;
 };window.Audio.prototype=Native.prototype;
 window.__shoeAudio=()=>{const r=records.at(-1);if(!r)return null;const a=r.a,n=r.analyser;
  const s=new Float32Array(n?.fftSize||1);if(n)n.getFloatTimeDomainData(s);
  return {file:a.src.split('/').pop(),time:a.currentTime,rms:Math.sqrt(s.reduce((x,y)=>x+y*y,0)/s.length),paused:a.paused,error:r.error||null};
 };
})()"""
fixture="""async angle=>{
 const T=await import('/casino-floor/three.module.js'),R=await import('/the-don/character-rig.js');
 document.body.innerHTML='';document.body.style.cssText='margin:0;background:#263338;overflow:hidden';
 const scene=new T.Scene();scene.background=new T.Color(0x263338);
 scene.add(new T.HemisphereLight(0xdce6ed,0x92785b,2.05));const sun=new T.DirectionalLight(0xffe4c4,3);sun.position.set(-3,5,4);scene.add(sun);
 const floor=new T.Mesh(new T.PlaneGeometry(12,12),new T.MeshStandardMaterial({color:0x6c7778,roughness:1}));
 floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
 const actor=R.buildCharacterRig(true);const state={x:0,z:0,heading:0,hp:100};R.updateCharacterRig(actor,state,0,true);
 scene.add(actor);actor.updateMatrixWorld(true);
 // Absolute matched camera, not bounds-dependent framing.
 const target=new T.Vector3(0,.18,.035),w=innerWidth,h=innerHeight;
 const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.22;
 renderer.setSize(w,h);document.body.append(renderer.domElement);
 const camera=new T.PerspectiveCamera(32,w/h,.01,100);
 camera.position.copy(target).add(new T.Vector3(Math.sin(angle),.32,Math.cos(angle)).normalize().multiplyScalar(w<h?2.90:1.25));
 camera.lookAt(target);renderer.render(scene,camera);
 const shoes=actor.userData.legs.map(l=>l.ankle.children.find(o=>o.isMesh));
 return {meshCount:shoes.length,vertices:shoes.reduce((s,m)=>s+m.geometry.attributes.position.count,0),
   triangles:shoes.reduce((s,m)=>s+m.geometry.index.count/3,0),
   worldBounds:shoes.map(m=>{const b=new T.Box3().setFromObject(m,true);return [b.min.toArray(),b.max.toArray()]}),
   camera:camera.position.toArray(),target:target.toArray(),calls:renderer.info.render.calls,
   renderedTriangles:renderer.info.render.triangles,three:T.REVISION};
}"""
profiles=[('desktop',dict(viewport={'width':1366,'height':768}),'ally'),('touch',dict(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True),'don')]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=args.chromium,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for variant,root in [('before',args.before),('after',args.after)]:
  if args.variant!='both' and variant!=args.variant: continue
  server,base=serve(root)
  try:
   for profile,opts,mode in profiles:
    c=b.new_context(**opts);c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base+'/') else r.abort())
    page=c.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.add_init_script(audio_probe)
    page.goto(base+'/the-don/index.html?quality=low',wait_until='domcontentloaded',timeout=45000)
    page.wait_for_function("document.body.dataset.ready==='true'",timeout=45000)
    page.wait_for_function("document.querySelector('#sound').textContent==='Narration on'")
    page.locator('#home-narrate').click()
    page.wait_for_function("window.__shoeAudio()?.file==='opening.mp3'&&window.__shoeAudio().time>.5&&window.__shoeAudio().rms>.005",timeout=18000)
    opening=page.evaluate('window.__shoeAudio()')
    page.locator('#play-'+mode).click();page.locator('#continue').click();page.locator('#launch').click()
    page.wait_for_function("window.TheDon.snapshot().screen==='playing'")
    initial=page.evaluate("window.TheDon.snapshot()")
    assert initial['rig']['player']['don']==(mode=='don') and initial['rig']['ally']['don']==(mode=='ally')
    if profile=='desktop':
     page.keyboard.press('e');page.keyboard.down('d')
    else:
     page.locator('#touch-interact').tap()
     rect=page.locator('[data-key="ArrowRight"]').bounding_box();cdp=c.new_cdp_session(page)
     cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':rect['x']+rect['width']/2,'y':rect['y']+rect['height']/2}]})
    try:
     moved=page.wait_for_function("x=>{const s=window.TheDon.snapshot();return s.player.x>x+.75&&s}",arg=initial['player']['x'],timeout=30000).json_value()
    finally:
     if profile=='desktop':page.keyboard.up('d')
     else:cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    page.locator('#pause').click();paused=page.evaluate("window.TheDon.snapshot()")
    page.locator('#inspect-character').click();inspected=page.evaluate("window.TheDon.snapshot()")
    assert inspected['inspecting'] and inspected['camera']['inspectionFace']['onScreen']
    for key in ('player','ally','score','progress'): assert paused[key]==inspected[key]
    page.screenshot(path=str(args.output/f'{variant}-{profile}-play.jpg'),quality=82)
    page.locator('#pause').click();page.wait_for_function("window.TheDon.snapshot().screen==='playing'")
    geometries={}
    for view,angle in [('front',.34),('side',1.25)]:
     page.goto(base+'/the-don/README.md',wait_until='domcontentloaded')
     geometries[view]=page.evaluate(fixture,angle)
     page.screenshot(path=str(args.output/f'{variant}-{profile}-{view}.jpg'),quality=86)
    assert not errors,errors
    report=dict(variant=variant,profile=profile,role=mode,browser=b.version,opening=opening,movementX=moved['player']['x']-initial['player']['x'],inspection=inspected['camera']['inspectionFace'],views=geometries,errors=errors)
    print(json.dumps(report),flush=True)
    c.close()
  finally:server.shutdown()
 b.close()
