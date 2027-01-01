"""Actual desktop and emulated-touch rescue controls, original audio and fixed-camera formation evidence.
Only the fixture co-locates survivors and suppresses unrelated adversaries.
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
 // Test-only co-located survivors reproduce the observed overlap while
 // retaining actual interaction and movement in the existing fictional arena.
 const {x,z}=state.player;
 state.objects.forEach(o=>{o.x=x;o.z=z-1.5;});
};
window.__probe=()=>({screen,time:state.time,player:{...state.player},objects:world.objectiveSnapshot(),
 media:narration.active?{file:narration.activeFile,time:narration.active.currentTime,paused:narration.active.paused}:null});
window.__formationCapture=()=>{
 // Test-only, identical camera and exact initial core state for each arm.
 const fixture=createRun(EPISODES[0],'ally');
 fixture.drones=[];fixture.spawnCd=999;
 Object.assign(fixture.player,{x:0,z:22,heading:Math.PI});
 fixture.objects.forEach(o=>{o.x=0;o.z=23.5;});
 fixture.objects.forEach(()=>interact(fixture));
 for(let j=0;j<50;j++)step(fixture,.04);
 world.update(fixture,.04,true);
 const camera=world.camera.clone(),z=fixture.player.z;
 const dist=camera.aspect<1?11.8:8.3;
 camera.position.set(0,5.2,z+dist);camera.lookAt(0,1,z+1.7);
 camera.updateMatrixWorld();
 world.renderer.render(world.scene,camera);
 const positions=fixture.objects.map(({id,x,z})=>({id,x,z}));
 const gap=Math.min(...positions.flatMap((o,i)=>positions.slice(i+1).map(p=>Math.hypot(o.x-p.x,o.z-p.z))));
 return {positions,gap,counts:{...world.renderer.info.render},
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
    metrics=page.evaluate('window.__formationCapture()')
    page.locator('#stage canvas').screenshot(path=str(a.out/f'{variant}-{profile}-paired.jpg'),type='jpeg',quality=88)
    if variant=='candidate':assert metrics['gap']>2.7,metrics
    else:assert metrics['gap']==0,metrics
    assert not errors and not failures,(errors,failures)
    print(json.dumps(dict(variant=variant,profile=profile,browser=b.version,metrics=metrics,
     playerTravel=moved['player']['z']-initial['player']['z'],survivorTravel=[x['z']-y['z'] for x,y in zip(moved['objects'],initial['objects'])],
     recordedMedia=media,saveUnchanged=True,memoryUnchanged=True,pageErrors=errors,requestFailures=failures)),flush=True)
    c.close()
  finally:server.shutdown()
 b.close()
