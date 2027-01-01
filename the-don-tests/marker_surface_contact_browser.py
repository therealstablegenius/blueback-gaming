"""Paired actual browser evidence for existing fictional arena marker contact.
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
window.__recovery=()=>{Object.assign(state.ally,{x:state.player.x+3.4,z:state.player.z,hp:0,reviveProgress:39});};
window.__recoveryState=()=>({hp:state.ally.hp,progress:state.ally.reviveProgress,ring:world.recoveryRing.visible});
window.__surfaceCapture=async(kind)=>{
 const T=await import('../casino-floor/three.module.js');
 const fixture=createRun(EPISODES[6],'ally');
 fixture.drones=[];fixture.spawnCd=999;fixture.shots=[];fixture.enemyShots=[];
 const edge=kind==='edge',x=edge?5.2:12,z=20;
 Object.assign(fixture.player,{x:x+1.8,z:z+1.0,heading:Math.PI});
 Object.assign(fixture.ally,{x:x+1,z:z+3,hp:0,heading:Math.PI});
 Object.assign(fixture.objects[0],{x,z,heading:Math.PI,state:'following'});
 fixture.objects.slice(1).forEach(o=>o.state='secured');
 world.setup(fixture.episode,fixture);
 const original=JSON.stringify(fixture);
 for(let j=0;j<48;j++)world.update(fixture,.04,false);
 const camera=world.camera.clone();
 const distance=camera.aspect<1?10.5:8.8;
 camera.position.set(x+1.2,7.5,z-distance);camera.lookAt(x+.7,.2,z+1.4);
 camera.updateMatrixWorld();
 world.renderer.render(world.scene,camera);
 const floorAt=(a,b)=>((Math.abs(a)<=4.5&&Math.abs(b)<=51)||(Math.abs(a)<=51&&Math.abs(b-8)<=3.5))?.045:-.06;
 const objective=world.objects.get(fixture.objects[0].id);
 const rings=[['gold',objective.children.find(o=>o.geometry?.type==='RingGeometry')],['recovery',world.recoveryRing]].map(([name,ring])=>{
   ring.updateWorldMatrix(true,false);const p=ring.geometry.attributes.position,values=[];
   for(let i=0;i<p.count;i++){
     const v=new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(ring.matrixWorld);
     values.push(v.y-floorAt(v.x,v.z));
   }
   return {name,min:Math.min(...values),max:Math.max(...values),buried:values.filter(v=>v<0).length,radius:ring.geometry.parameters.outerRadius,visible:ring.visible};
 });
 return {kind,rings,counts:{...world.renderer.info.render},camera:{position:camera.position.toArray(),aspect:camera.aspect},stateUnchanged:JSON.stringify(fixture)===original};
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
    click('#play-ally');click('#choose')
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
    page.screenshot(path=str(a.out/f'{variant}-{profile}-playable.jpg'),type='jpeg',quality=83)
    page.evaluate('window.__recovery()')
    page.wait_for_function("window.__recoveryState().ring && window.__recoveryState().progress===39")
    if profile=='desktop':page.keyboard.down('ArrowRight')
    else:
     r=page.locator('[data-key=ArrowRight]').bounding_box();cdp=c.new_cdp_session(page)
     cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':r['x']+r['width']/2,'y':r['y']+r['height']/2}]})
    try:page.wait_for_function('window.__recoveryState().hp>=40 && !window.__recoveryState().ring',timeout=30000)
    finally:
     if profile=='desktop':page.keyboard.up('ArrowRight')
     else:cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    recovery=page.evaluate('window.__recoveryState()')
    click('#pause');assert page.evaluate('window.__probe().screen')=='paused' 
    assert page.evaluate("localStorage.getItem('bb-the-don-v1')")==save
    assert page.evaluate("localStorage.getItem('bb-the-don-character-v1')")==memory
    metrics=[]
    for kind in ('edge','sand'):
     m=page.evaluate('kind=>window.__surfaceCapture(kind)',kind);metrics.append(m)
     rect=page.locator('#stage canvas').bounding_box(timeout=60000)
     assert rect and rect['width']>0 and rect['height']>0
     page.screenshot(path=str(a.out/f'{variant}-{profile}-{kind}.jpg'),clip=rect,type='jpeg',quality=90,timeout=90000)
     assert m['stateUnchanged']
     gold,recoveryRing=m['rings']
     assert gold['radius']==1.35 and recoveryRing['radius']==3 and all(q['visible'] for q in m['rings'])
     if variant=='candidate':
      assert all(abs(q['min']-.03)<1e-6 and q['buried']==0 for q in m['rings']),m
      assert all(abs(q['max']-(.135 if kind=='edge' else .03))<1e-6 for q in m['rings']),m
     elif kind=='edge':
      assert gold['min']<-.07 and gold['buried']>0 and abs(recoveryRing['min']-.045)<1e-6,m
     else:
      assert abs(recoveryRing['min']-.15)<1e-6,m
    assert not errors and not failures,(errors,failures)
    print(json.dumps(dict(variant=variant,profile=profile,browser=b.version,metrics=metrics,
     playerTravel=moved['player']['z']-initial['player']['z'],survivorTravel=moved['objects'][0]['z']-initial['objects'][0]['z'],
     recordedMedia=media,recovery=recovery,saveUnchanged=True,memoryUnchanged=True,pageErrors=errors,requestFailures=failures)),flush=True)
    c.close()
  finally:server.shutdown()
 b.close()
