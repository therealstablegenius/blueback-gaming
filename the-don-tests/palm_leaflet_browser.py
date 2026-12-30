"""Loopback-only paired original palm detail + playable desktop/touch test."""
import argparse,base64,functools,json,threading
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser()
for key in ('before','after','output'): p.add_argument('--'+key,type=Path,required=True)
p.add_argument('--chromium',required=True)
p.add_argument('--variant',choices=['both','before','after'],default='both')
a=p.parse_args();a.output.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
def serve(root):
 server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root.resolve())))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 return server,f'http://127.0.0.1:{server.server_port}'
probe="""(() => {
 const Real=window.Audio, AC=window.AudioContext||window.webkitAudioContext; let ctx,r;
 window.Audio=function(...args){let a=new Real(...args);ctx ||= new AC();
   const source=ctx.createMediaElementSource(a),analyser=ctx.createAnalyser();
   source.connect(analyser);analyser.connect(ctx.destination);ctx.resume();r={a,analyser};return a;};
 window.Audio.prototype=Real.prototype;
 window.palmAudio=()=>{if(!r)return null;const s=new Float32Array(r.analyser.fftSize);
   r.analyser.getFloatTimeDomainData(s);return {file:r.a.src.split('/').pop(),time:r.a.currentTime,rms:Math.sqrt(s.reduce((x,y)=>x+y*y,0)/s.length)}};
})()"""
fixture="""async ({low,width,height}) => {
 const T=await import('/casino-floor/three.module.js'),{buildPalm}=await import('/the-don/environment-palm.js');
 document.body.innerHTML='';document.body.style.cssText='margin:0;overflow:hidden';
 const scene=new T.Scene();scene.background=new T.Color(0x263847);
 const ambient=new T.HemisphereLight(0xdce6ed,0x9b825d,2.05),sun=new T.DirectionalLight(0xffb570,3);
 sun.position.set(-26,54,24);scene.add(ambient,sun);
 const ground=new T.Mesh(new T.PlaneGeometry(25,25),new T.MeshStandardMaterial({color:0x9b825d,roughness:.95}));
 ground.rotation.x=-Math.PI/2;ground.position.y=-.06;scene.add(ground);
 const palm=buildPalm({x:0,z:0,low});scene.add(palm);
 const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.22;
 renderer.setPixelRatio(1);renderer.setSize(width,height);document.body.append(renderer.domElement);
 const camera=new T.PerspectiveCamera(42,width/height,.01,100);
 const render=(pos,target)=>{camera.position.set(...pos);camera.lookAt(...target);renderer.render(scene,camera);
   return {camera:pos,target,render:{...renderer.info.render},jpeg:renderer.domElement.toDataURL('image/jpeg',.82).split(',')[1]};};
 const whole=render([8,5,11],[0,2.9,0]),detail=render([2.7,6.05,3.2],[.25,5,-.1]);
 const model=palm.children.reduce((n,o)=>n+o.geometry.index.count/3,0);
 return {three:T.REVISION,tier:low?'mobile':'high',modelTriangles:model,meshCount:palm.children.length,whole,detail};
}"""
profiles=[('desktop',dict(viewport={'width':1366,'height':768}),'ally'),('touch',dict(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True),'don')]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=a.chromium,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for variant,root in [('before',a.before),('after',a.after)]:
  if a.variant!='both' and variant!=a.variant:continue
  server,base=serve(root)
  try:
   for profile,opts,role in profiles:
    print('begin',variant,profile,flush=True,file=__import__('sys').stderr)
    c=b.new_context(**opts);c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base+'/') else r.abort())
    page=c.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.add_init_script(probe)
    http_errors=[];page.on('response',lambda r:http_errors.append([r.status,r.url]) if r.status>=400 else None)
    page.goto(base+'/the-don/index.html',wait_until='domcontentloaded',timeout=45000)
    page.wait_for_function("document.body.dataset.ready==='true'",timeout=45000)
    page.wait_for_function("document.querySelector('#sound').textContent==='Narration on'")
    page.locator('#home-narrate').click()
    page.wait_for_function("window.palmAudio()?.file==='opening.mp3'&&window.palmAudio().time>.5&&window.palmAudio().rms>.005",timeout=25000)
    audio=page.evaluate('window.palmAudio()');print('audio',variant,profile,flush=True,file=__import__('sys').stderr)
    page.locator('#play-'+role).click();page.locator('#continue').click();page.locator('#launch').click()
    page.wait_for_function("window.TheDon.snapshot().screen==='playing'",timeout=45000)
    initial=page.evaluate('window.TheDon.snapshot()')
    assert initial['rig']['player']['don']==(role=='don')
    if profile=='desktop':page.keyboard.down('d')
    else:
     rect=page.locator('[data-key="ArrowRight"]').bounding_box();cdp=c.new_cdp_session(page)
     cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':rect['x']+rect['width']/2,'y':rect['y']+rect['height']/2}]})
    try:moved=page.wait_for_function("x=>{const s=window.TheDon.snapshot();return s.player.x>x+.75&&s}",arg=initial['player']['x'],timeout=30000).json_value()
    finally:
     if profile=='desktop':page.keyboard.up('d')
     else:cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    page.locator('#pause').click();paused=page.evaluate('window.TheDon.snapshot()')
    page.locator('#inspect-character').click();inspected=page.evaluate('window.TheDon.snapshot()')
    assert inspected['inspecting'] and inspected['camera']['inspectionFace']['onScreen']
    for key in ('player','ally','score','progress'):assert paused[key]==inspected[key]
    page.locator('#pause').click();page.wait_for_function("window.TheDon.snapshot().screen==='playing'")
    print('play ok',variant,profile,flush=True,file=__import__('sys').stderr)
    assert not errors and not http_errors,(errors,http_errors)
    c.close() # release gameplay context before creating the separate render fixture
    c=b.new_context(**opts);c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base+'/') else r.abort())
    page=c.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('response',lambda r:http_errors.append([r.status,r.url]) if r.status>=400 else None)
    page.route(base+'/fixture.html',lambda route:route.fulfill(content_type='text/html',body='<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Original palm fixture</title>'))
    page.goto(base+'/fixture.html',wait_until='domcontentloaded',timeout=45000)
    scene=page.evaluate(fixture,dict(low=profile=='touch',width=opts['viewport']['width'],height=opts['viewport']['height']))
    for view in ('whole','detail'):
     (a.output/f'{variant}-{profile}-{view}.jpg').write_bytes(base64.b64decode(scene[view].pop('jpeg')))
    assert scene['meshCount']==2 and not errors and not http_errors,(errors,http_errors)
    print(json.dumps(dict(variant=variant,profile=profile,role=role,browser=b.version,opening=audio,movementX=moved['player']['x']-initial['player']['x'],inspection=inspected['camera']['inspectionFace'],scene=scene,errors=errors,http_errors=http_errors)),flush=True)
    c.close()
  finally:server.shutdown()
 b.close()
