"""Local browser check: actual rescue input and original audio, plus identical-camera pose fixture.
The fixture clusters the three already-authored survivors for inspection and removes
unrelated adversaries; actual core interactions, movement, media and renderer are retained.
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
p.add_argument('--profile',choices=['both','desktop','touch'],default='both')
a=p.parse_args();a.out.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
probe="""
window.__cluster=()=>{
 state.drones=[];state.shots=[];state.enemyShots=[];state.spawnCd=999;
 const {x,z}=state.player;
 state.objects.forEach((o,i)=>{o.x=x+(i-1)*1.5;o.z=z-3;});
};
window.__probe=()=>({screen,time:state.time,player:{...state.player},objects:world.objectiveSnapshot(),
 media:narration.active?{file:narration.activeFile,time:narration.active.currentTime,paused:narration.active.paused}:null});
window.__poseCapture=()=>{
 // Fixture-only fresh marker rigs, time-stepped without running the campaign.
 // Same ids, actual geometry, actual renderer, same camera and same frame.
 const positions=[-1.8,0,1.8],objs=state.objects.map((o,i)=>({...o,x:positions[i],z:20,heading:0}));
 const originals=objs.map(o=>world.objects.get(o.id));
 originals.forEach(r=>r.visible=false);
 const rigs=objs.map(o=>world.marker('civilian',o.id));
 rigs.forEach(r=>world.world.add(r));
 objs.forEach((o,i)=>world.positionObjective(rigs[i],o,.02,true));
 const blinks=[],distinct=[];
 for(let j=0;j<420;j++){
  objs.forEach((o,i)=>world.positionObjective(rigs[i],o,.02));
  const eyes=rigs.map(r=>r.userData.eyes[0].opening.scale.y);
  blinks.push(eyes.filter(x=>x<.25).length);
 }
 for(let j=0;j<55;j++){
  objs.forEach((o,i)=>{o.z+=.16;world.positionObjective(rigs[i],o,.02)});
  distinct.push(new Set(rigs.map(r=>r.userData.legs[0].hip.rotation.x.toFixed(4))).size);
 }
 const camera=world.camera.clone(),z=objs[0].z;
 const distance=camera.aspect<1?13.4:7.0;
 camera.position.set(0,3.2,z+distance);camera.lookAt(0,1.2,z);
 camera.updateMatrixWorld();
 world.renderer.render(world.scene,camera);
 const counts={...world.renderer.info.render};
 return {blinks:blinks.filter(n=>n>1).length,individual:blinks.filter(n=>n===1).length,
 distinct:distinct.filter(n=>n>1).length,total:distinct.length,counts,
 camera:{position:camera.position.toArray(),aspect:camera.aspect}};
};
"""
audio="""(()=>{const Native=window.Audio;let ctx;const records=[];window.Audio=function(...args){
 const el=new Native(...args),rec={el,peak:0,blocks:0};records.push(rec);
 ctx ||= new AudioContext();const source=ctx.createMediaElementSource(el),meter=ctx.createScriptProcessor(2048,1,1),silent=ctx.createGain();silent.gain.value=0;
 source.connect(ctx.destination);source.connect(meter);meter.connect(silent);silent.connect(ctx.destination);
 meter.onaudioprocess=e=>{const v=e.inputBuffer.getChannelData(0),rms=Math.sqrt(v.reduce((s,x)=>s+x*x,0)/v.length);rec.peak=Math.max(rec.peak,rms);if(rms>.005)rec.blocks++;};void ctx.resume();return el};
 window.Audio.prototype=Native.prototype;window.__audio=()=>records.map(r=>({file:r.el.src.split('/').pop(),t:r.el.currentTime,peak:r.peak,blocks:r.blocks}));})()"""
profiles=[('desktop',dict(viewport={'width':1100,'height':700})),('touch',dict(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True))]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=a.chromium,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for variant,base in [('baseline',a.before),('candidate',a.after)]:
  if a.variant not in ('both',variant):continue
  root=base.resolve()/'public'
  server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root)))
  threading.Thread(target=server.serve_forever,daemon=True).start()
  try:
   for profile,options in profiles:
    if a.profile not in ('both',profile):continue
    c=b.new_context(**options);page=c.new_page();errors=[];failures=[]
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
    click('#play-ally');click('#continue');click('#launch')
    page.wait_for_function("window.TheDon.snapshot().screen==='playing'")
    save=page.evaluate("localStorage.getItem('bb-the-don-v1')")
    memory=page.evaluate("localStorage.getItem('bb-the-don-character-v1')")
    page.evaluate('window.__cluster()')
    for _ in range(3):
     if profile=='desktop':page.keyboard.press('e')
     else:click('#touch-interact')
    page.wait_for_function("window.__probe().objects.every(o=>o.state==='following')",timeout=20000)
    page.wait_for_function("window.__audio().some(x=>x.file==='cue-0215.mp3'&&x.t>.4&&x.peak>.005&&x.blocks>0)",timeout=20000)
    media=page.evaluate("window.__audio().filter(x=>x.file==='cue-0215.mp3').at(-1)")
    initial=page.evaluate('window.__probe()')
    if profile=='desktop':page.keyboard.down('ArrowUp')
    else:
     r=page.locator('[data-key=ArrowUp]').bounding_box();cdp=c.new_cdp_session(page)
     cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':r['x']+r['width']/2,'y':r['y']+r['height']/2}]})
    try:page.wait_for_function('z=>window.__probe().player.z<z-7',arg=initial['player']['z'],timeout=30000)
    finally:
     if profile=='desktop':page.keyboard.up('ArrowUp')
     else:cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    moved=page.evaluate('window.__probe()')
    assert moved['player']['z']<initial['player']['z']-7
    assert all(x['z']<y['z']-.5 for x,y in zip(moved['objects'],initial['objects'])),(moved,initial)
    page.screenshot(path=str(a.out/f'{variant}-{profile}-playable.jpg'),type='jpeg',quality=83)
    click('#pause');assert page.evaluate('window.__probe().screen')=='paused'
    assert page.evaluate("localStorage.getItem('bb-the-don-v1')")==save
    assert page.evaluate("localStorage.getItem('bb-the-don-character-v1')")==memory
    metrics=page.evaluate('window.__poseCapture()')
    page.locator('#stage canvas').screenshot(path=str(a.out/f'{variant}-{profile}-paired.jpg'),type='jpeg',quality=88)
    if variant=='candidate':assert metrics['blinks']==0 and metrics['individual']>0 and metrics['distinct']==metrics['total'],metrics
    else:assert metrics['blinks']>0 and metrics['distinct']==0,metrics
    assert not errors and not failures,(errors,failures)
    print(json.dumps(dict(variant=variant,profile=profile,browser=b.version,metrics=metrics,
     playerTravel=moved['player']['z']-initial['player']['z'],survivorTravel=[x['z']-y['z'] for x,y in zip(moved['objects'],initial['objects'])],
     recordedMedia=media,saveUnchanged=True,memoryUnchanged=True,pageErrors=errors,requestFailures=failures)),flush=True)
    c.close()
  finally:server.shutdown()
 b.close()
