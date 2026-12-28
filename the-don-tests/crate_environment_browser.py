"""Loopback-only paired arena and playable desktop/touch test."""
import argparse,functools,json,threading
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
 window.crateAudio=()=>{if(!r)return null;const s=new Float32Array(r.analyser.fftSize);
   r.analyser.getFloatTimeDomainData(s);return {file:r.a.src.split('/').pop(),time:r.a.currentTime,rms:Math.sqrt(s.reduce((x,y)=>x+y*y,0)/s.length)}};
})()"""
fixture="""async () => {
 const T=await import('/casino-floor/three.module.js'),{WorldRenderer}=await import('/the-don/render.js'),
 {EPISODES}=await import('/the-don/campaign.js'),{createRun}=await import('/the-don/game-core.js');
 document.body.innerHTML='';document.body.style.cssText='margin:0;overflow:hidden';
 const host=document.createElement('div');host.style.cssText='width:100vw;height:100vh';document.body.append(host);
 const world=new WorldRenderer(host),ep=EPISODES[0];world.setup(ep,createRun(ep,'ally'));
 const crates=world.world.children.filter(o=>o.name==='don-cleated-cargo-crate');
 const old=world.world.children.filter(o=>o.geometry?.type==='BoxGeometry'&&o.geometry.parameters.width===1.3&&o.geometry.parameters.height===1.2&&o.geometry.parameters.depth===1.2);
 const locations=crates.length?crates.map(o=>[o.position.x,o.position.z]):old.map(o=>[o.position.x,o.position.z]);
 const allProps=crates.length?crates.flatMap(o=>o.children):world.world.children.filter(o=>o.geometry?.type==='BoxGeometry'&&((o.geometry.parameters.width===1.3&&o.geometry.parameters.height===1.2)||(o.geometry.parameters.width===1.4&&o.geometry.parameters.height===.12)));
 const uniqueGeometries=new Set(allProps.map(o=>o.geometry)).size,uniqueMaps=new Set(allProps.map(o=>o.material.map).filter(Boolean)).size;
 const center=locations[0];const selected=crates[0]||old[0];
 const props=crates.length?selected.children:[selected,...world.world.children.filter(o=>o.geometry?.type==='BoxGeometry'&&o.geometry.parameters.width===1.4&&o.geometry.parameters.height===.12&&Math.hypot(o.position.x-center[0],o.position.z-center[1])<1e-8)];
 const box=new T.Box3();
 for(const o of props)box.union(new T.Box3().setFromObject(o,true));
 const camera=world.camera;const distance=world.low?1.18:1;camera.position.set(center[0]+2.8*distance,2.3,center[1]+3.7*distance);camera.lookAt(center[0],.62,center[1]);camera.updateMatrixWorld();
 world.renderer.render(world.scene,camera);
 world.observer.disconnect();
 return {three:T.REVISION,tier:world.low?'mobile':'high',locations,meshCount:props.length,uniqueGeometries,uniqueMaps,
   triangles:props.reduce((n,o)=>n+(o.geometry.index?.count??o.geometry.attributes.position.count)/3,0),bounds:[box.min.toArray(),box.max.toArray()],
   camera:camera.position.toArray(),target:[center[0],.62,center[1]],render:world.renderer.info.render};
}"""
records=[]
profiles=[('desktop',dict(viewport={'width':1366,'height':768}),'ally'),('touch',dict(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True),'don')]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=a.chromium,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for variant,root in [('before',a.before),('after',a.after)]:
  if a.variant!='both' and variant!=a.variant:continue
  server,base=serve(root)
  try:
   for profile,opts,role in profiles:
    c=b.new_context(**opts);c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base+'/') else r.abort())
    page=c.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.add_init_script(probe)
    page.goto(base+'/the-don/index.html',wait_until='domcontentloaded',timeout=45000)
    page.wait_for_function("document.body.dataset.ready==='true'",timeout=45000)
    page.wait_for_function("document.querySelector('#sound').textContent==='Narration on'")
    page.locator('#home-narrate').click()
    page.wait_for_function("window.crateAudio()?.file==='opening.mp3'&&window.crateAudio().time>.5&&window.crateAudio().rms>.005",timeout=25000)
    audio=page.evaluate('window.crateAudio()')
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
    page.goto(base+'/the-don/README.md',wait_until='domcontentloaded');scene=page.evaluate(fixture)
    page.screenshot(path=str(a.output/f'{variant}-{profile}.jpg'),quality=83,timeout=25000)
    assert len(scene['locations'])==12 and not errors,errors
    record=dict(variant=variant,profile=profile,role=role,browser=b.version,opening=audio,movementX=moved['player']['x']-initial['player']['x'],inspection=inspected['camera']['inspectionFace'],scene=scene,errors=errors)
    records.append(record);print(json.dumps(record),flush=True)
    c.close()
  finally:server.shutdown()
 b.close()

if a.variant=='both':
 for profile,_opts,_role in profiles:
  pre,post=[r['scene'] for r in records if r['profile']==profile]
  for key in ('locations','camera','target'):assert pre[key]==post[key],(profile,key)
  assert pre['uniqueGeometries']==24 and pre['uniqueMaps']==0
  assert post['uniqueGeometries']==(2 if profile=='desktop' else 1) and post['uniqueMaps']==1
  assert abs(pre['bounds'][0][1]-.02)<1e-6 and abs(post['bounds'][0][1]+.075)<1e-6
  assert post['render']['calls']<=pre['render']['calls']
