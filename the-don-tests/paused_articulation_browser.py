"""Loopback desktop/touch checks of original media and pause pose.
A test-only hook suppresses unrelated adversaries and schedules the actual
pause button's click in the same animation frame as an energetic mouth sample.
No media clock or production code is replaced, except the explicit baseline
three-file route and appended observation/eligibility hooks. Real keyboard/touch
starts the check-in, resumes playback, and moves the player.
"""
import argparse, json, os, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser()
p.add_argument('--parent',required=True,type=Path)
p.add_argument('--out',required=True,type=Path)
p.add_argument('--chromium',required=True)
p.add_argument('--variant',choices=['baseline','candidate','both'],default='both')
p.add_argument('--profile',choices=['desktop','touch','both'],default='both')
a=p.parse_args()
a.out.mkdir(parents=True,exist_ok=True)
root=Path(__file__).resolve().parents[1]/'public'
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}'
observe="""
window.__pauseFixture=()=>{state.drones=[];state.shots=[];state.enemyShots=[];state.spawnCd=999;return window.TheDon.snapshot()};
window.__pauseProbe=()=>({screen,caption:captions.active?.text,suspended:captions.suspended?.text,context:captions.active?.context,
 time:state.time,progress:state.progress,player:{...state.player},ally:{...state.ally},rig:world.characterSnapshot(),camera:world.cameraSnapshot(),
 media:narration.active?{file:narration.activeFile,time:narration.active.currentTime,paused:narration.active.paused}:null,
 speech:narration.speechLevel(captions.active?.text)});
window.__armSpeechPause=()=>new Promise((resolve,reject)=>{
 const until=performance.now()+14000;
 const check=()=>{
  if(screen==='playing'&&narration.activeFile==='line-0020.mp3'&&narration.isSpeakingCaption(captions.active?.text)&&world.ally.userData.mouth.scale.y>.007){
    const b=window.__pauseProbe();
    document.querySelector('#pause').click();resolve({before:b,after:window.__pauseProbe()});
  }else if(performance.now()>until)reject(Error('No advancing, energetic original sample: '+JSON.stringify({probe:window.__pauseProbe(),audio:window.__audio()})));else requestAnimationFrame(check);
 };requestAnimationFrame(check);
});
"""
audio="""(()=>{const Native=window.Audio;let ctx;const records=[];window.Audio=function(...args){
 const el=new Native(...args),rec={el,peak:0,blocks:0};records.push(rec);
 ctx ||= new AudioContext();const source=ctx.createMediaElementSource(el),meter=ctx.createScriptProcessor(2048,1,1),silent=ctx.createGain();silent.gain.value=0;
 source.connect(ctx.destination);source.connect(meter);meter.connect(silent);silent.connect(ctx.destination);
 meter.onaudioprocess=e=>{const v=e.inputBuffer.getChannelData(0),rms=Math.sqrt(v.reduce((s,x)=>s+x*x,0)/v.length);rec.peak=Math.max(rec.peak,rms);if(rms>.005)rec.blocks++;};void ctx.resume();return el};
 window.Audio.prototype=Native.prototype;window.__audio=()=>records.map(r=>({file:r.el.src.split('/').pop(),t:r.el.currentTime,paused:r.el.paused,ended:r.el.ended,peak:r.peak,blocks:r.blocks,duration:r.el.duration}));})()"""
profiles=[('desktop',dict(viewport={'width':1100,'height':700})),('touch',dict(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True))]
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=a.chromium,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  for variant in ('baseline','candidate'):
   if a.variant not in ('both',variant):continue
   for profile,opts in profiles:
    if a.profile not in ('both',profile):continue
    c=b.new_context(**opts);page=c.new_page();errors=[];failed=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('response',lambda r:failed.append([r.status,r.url]) if r.status>=400 else None)
    page.on('requestfailed',lambda r:failed.append([r.failure,r.url]) if r.failure!='net::ERR_ABORTED' else None)
    page.add_init_script(audio)
    for name in ('game.js','render.js','character-rig.js'):
     if name!='game.js' and variant!='baseline':continue
     path=(a.parent/name) if variant=='baseline' else root/'the-don'/name
     body=path.read_text()+(observe if name=='game.js' else '')
     c.route('**/the-don/'+name,(lambda src:lambda route:route.fulfill(status=200,content_type='application/javascript',body=src))(body))
    page.goto(base+'/the-don/index.html',wait_until='domcontentloaded',timeout=60000)
    page.wait_for_function("document.body.dataset.ready==='true'",timeout=45000)
    page.wait_for_function("document.querySelector('#sound').textContent==='Narration on'")
    def click(sel):
     loc=page.locator(sel)
     if profile=='touch':loc.tap(timeout=20000)
     else:loc.click(timeout=20000)
    click('#play-ally');click('#continue');click('#launch')
    page.wait_for_function("window.TheDon.snapshot().screen==='playing'")
    page.evaluate('window.__pauseFixture()')
    save=page.evaluate("localStorage.getItem('bb-the-don-v1')")
    if profile=='desktop':page.keyboard.press('e')
    else:click('#touch-interact')
    sample=page.evaluate('window.__armSpeechPause()')
    pre,post=sample['before'],sample['after']
    ap0=pre['rig']['ally']['expression']['mouthAperture'];ap1=post['rig']['ally']['expression']['mouthAperture']
    assert ap0>.007
    assert post['media']['paused'] and post['speech']==0 and post['screen']=='paused'
    assert pre['media']['file']==post['media']['file']=='line-0020.mp3'
    assert abs(post['media']['time']-pre['media']['time'])<.5
    assert post['suspended']==pre['caption']
    for k in ('time','progress','player','ally','camera'):assert pre[k]==post[k],k
    assert pre['rig']['player']==post['rig']['player']
    bef,aft=pre['rig']['ally'],post['rig']['ally']
    for r in (bef,aft):r['expression'].pop('mouthAperture')
    assert bef==aft
    if variant=='candidate':assert ap1==.004,(ap0,ap1)
    else:assert ap1==ap0,(ap0,ap1)
    # The actual inspection control renders the same frozen pose and camera.
    click('#inspect-character')
    assert page.evaluate('window.TheDon.snapshot().rig.ally.expression.mouthAperture')==ap1
    page.screenshot(path=str(a.out/f'{variant}-{profile}-inspection.jpg'),type='jpeg',quality=85)
    paused_audio=page.evaluate("window.__audio().find(x=>x.file==='line-0020.mp3')")
    click('#pause')
    page.wait_for_function("window.TheDon.snapshot().screen==='playing'")
    page.wait_for_function("""t=>window.__audio().some(x=>x.file==='line-0020.mp3'&&x.t>t+.12&&x.peak>.005&&x.blocks>0)""",arg=paused_audio['t'],timeout=15000)
    assert page.evaluate("window.__audio().filter(x=>x.file==='line-0020.mp3').length")==1
    assert page.evaluate("window.__pauseProbe().caption")==pre['caption']
    resumed=page.evaluate("window.__audio().find(x=>x.file==='line-0020.mp3')")
    initial=page.evaluate("window.TheDon.snapshot().player.z")
    if profile=='desktop':page.keyboard.down('ArrowUp')
    else:
     rect=page.locator('[data-key=ArrowUp]').bounding_box();cdp=c.new_cdp_session(page)
     cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':rect['x']+rect['width']/2,'y':rect['y']+rect['height']/2}]})
    try:moved=page.wait_for_function("z=>{const s=window.TheDon.snapshot();return s.player.z<z-.5&&s.player.z}",arg=initial,timeout=25000).json_value()
    finally:
     if profile=='desktop':page.keyboard.up('ArrowUp')
     else:cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    click('#pause')
    assert page.evaluate("window.TheDon.snapshot().screen")== 'paused'
    assert page.evaluate("localStorage.getItem('bb-the-don-v1')")==save
    assert not errors and not failed,(errors,failed)
    print(json.dumps(dict(variant=variant,profile=profile,chromium=b.version,beforeAperture=ap0,pausedAperture=ap1,
      speech=pre['speech'],pausedSpeech=post['speech'],mediaBefore=pre['media'],mediaPaused=post['media'],resumed=resumed,
      pausedSimulationUnchanged=True,pausedOtherPoseUnchanged=True,captionRestored=True,saveUnchanged=True,movement=moved-initial,
      cameraUnchanged=True,pageErrors=errors,requestFailures=failed)),flush=True)
    c.close()
  b.close()
finally:server.shutdown()
