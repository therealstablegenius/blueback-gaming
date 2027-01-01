"""Paired actual software WebGL context-loss checks, never a production URL.
The only gameplay fixture removes unrelated adversaries. Native GL loss, media
clock, actual input and save logic are not mocked. Screenshots capture the
original live game view and the loss-state UI, not photorealism claims.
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
observe="""
window.__fixture=()=>{state.drones=[];state.shots=[];state.enemyShots=[];state.spawnCd=999};
window.__probe=()=>({screen,time:state.time,progress:state.progress,score:state.score,
 player:{...state.player},ally:{...state.ally},camera:world.cameraSnapshot(),
 contextLost:!!world.contextLost,nativeLost:world.renderer.getContext().isContextLost(),
 caption:captions.active?.text,media:narration.active?{file:narration.activeFile,t:narration.active.currentTime,paused:narration.active.paused}:null});
window.__lose=()=>new Promise((resolve,reject)=>{
 const gl=world.renderer.getContext(),ext=gl.getExtension('WEBGL_lose_context');
 if(!ext)return reject(Error('Native loss extension unavailable'));
 world.renderer.domElement.addEventListener('webglcontextlost',()=>resolve(window.__probe()),{once:true});
 ext.loseContext();
});
"""
audio="""(()=>{const Native=window.Audio;let ctx;const records=[];window.Audio=function(...args){
 const el=new Native(...args),rec={el,peak:0,blocks:0};records.push(rec);
 ctx ||= new AudioContext();const source=ctx.createMediaElementSource(el),meter=ctx.createScriptProcessor(2048,1,1),silent=ctx.createGain();silent.gain.value=0;
 source.connect(ctx.destination);source.connect(meter);meter.connect(silent);silent.connect(ctx.destination);
 meter.onaudioprocess=e=>{const v=e.inputBuffer.getChannelData(0),rms=Math.sqrt(v.reduce((s,x)=>s+x*x,0)/v.length);rec.peak=Math.max(rec.peak,rms);if(rms>.005)rec.blocks++;};void ctx.resume();return el};
 window.Audio.prototype=Native.prototype;window.__audio=()=>records.map(r=>({file:r.el.src.split('/').pop(),t:r.el.currentTime,paused:r.el.paused,ended:r.el.ended,peak:r.peak,blocks:r.blocks}));})()"""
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
    c=b.new_context(**options);page=c.new_page();errors=[];failures=[];console=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('response',lambda r:failures.append([r.status,r.url]) if r.status>=400 else None)
    page.on('requestfailed',lambda r:failures.append([r.failure,r.url]) if r.failure!='net::ERR_ABORTED' else None)
    page.on('console',lambda m:console.append(m.text) if 'context lost' in m.text.lower() else None)
    page.add_init_script(audio)
    src=(root/'the-don/game.js').read_text()+observe
    c.route('**/the-don/game.js',lambda route:route.fulfill(status=200,content_type='application/javascript',body=src))
    url=f'http://127.0.0.1:{server.server_port}/the-don/index.html'
    def click(sel):
     loc=page.locator(sel)
     if profile=='touch':loc.tap(timeout=20000)
     else:loc.click(timeout=20000)
    def boot():
     page.goto(url,wait_until='domcontentloaded',timeout=60000)
     page.wait_for_function("document.body.dataset.ready==='true'",timeout=45000)
     page.wait_for_function("document.querySelector('#sound').textContent==='Narration on'",timeout=20000)
    def start():
     click('#play-ally');click('#continue');click('#launch')
     page.wait_for_function("window.TheDon.snapshot().screen==='playing'")
     page.evaluate('window.__fixture()')
    def move():
     initial=page.evaluate('window.TheDon.snapshot().player.z')
     if profile=='desktop':page.keyboard.down('ArrowUp')
     else:
      r=page.locator('[data-key=ArrowUp]').bounding_box();cdp=c.new_cdp_session(page)
      cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':r['x']+r['width']/2,'y':r['y']+r['height']/2}]})
     try:return page.wait_for_function('z=>{const s=window.TheDon.snapshot();return s.player.z<z-.4&&s.player.z}',arg=initial,timeout=20000).json_value()-initial
     finally:
      if profile=='desktop':page.keyboard.up('ArrowUp')
      else:cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    boot();start()
    save=page.evaluate("localStorage.getItem('bb-the-don-v1')")
    memory=page.evaluate("localStorage.getItem('bb-the-don-character-v1')")
    click('#pause');assert page.evaluate('window.__probe().screen')=='paused'
    click('#pause');assert page.evaluate('window.__probe().screen')=='playing'
    page.screenshot(path=str(a.out/f'{variant}-{profile}-before.jpg'),type='jpeg',quality=80)
    if profile=='desktop':page.keyboard.press('e')
    else:click('#touch-interact')
    page.wait_for_function("window.__audio().some(x=>x.file==='line-0020.mp3'&&x.t>.4&&x.t<4&&x.peak>.005&&x.blocks>0)",timeout=20000)
    pre=page.evaluate('window.__probe()');assert pre['media']['file']=='line-0020.mp3' and not pre['media']['paused']
    lost=page.evaluate('window.__lose()');assert lost['nativeLost']
    if variant=='candidate':
     assert lost['screen']=='paused' and lost['contextLost'] and lost['media']['paused'],lost
     assert page.locator('#graphics-loss').is_visible() and page.locator('#pause').is_disabled()
     assert page.locator('#pause').inner_text()=='Paused'
     assert float(page.locator('#pause').evaluate('e=>getComputedStyle(e).opacity'))<.7
    else:
     assert lost['screen']=='playing' and not lost['media']['paused'],lost
     page.wait_for_function('t=>window.__probe().time>t+.05',arg=lost['time'],timeout=15000)
    page.wait_for_timeout(700)
    after=page.evaluate('window.__probe()')
    page.screenshot(path=str(a.out/f'{variant}-{profile}-lost.jpg'),type='jpeg',quality=80)
    if variant=='candidate':
     for k in ('time','progress','score','player','ally','camera'):assert after[k]==lost[k],k
     assert abs(after['media']['t']-lost['media']['t'])<.05 and after['media']['paused']
     page.keyboard.press('Escape');page.wait_for_timeout(250)
     assert page.evaluate('window.__probe().screen')=='paused'
    else:
     assert after['time']>lost['time'] and after['media']['t']>lost['media']['t'],(lost,after)
    assert page.evaluate("localStorage.getItem('bb-the-don-v1')")==save
    assert page.evaluate("localStorage.getItem('bb-the-don-character-v1')")==memory
    # Explicit page reload, not silent recovery. Re-use actual game controls.
    boot();assert not page.evaluate('window.__probe().nativeLost')
    if variant=='candidate':assert not page.locator('#graphics-loss').is_visible()
    start();movement=move()
    assert page.evaluate("localStorage.getItem('bb-the-don-v1')")==save
    assert page.evaluate("localStorage.getItem('bb-the-don-character-v1')")==memory
    # Candidate loss before launch cannot silently start an invisible simulation.
    if variant=='candidate':
     boot();click('#continue');brief=page.evaluate('window.__lose()')
     assert brief['screen']=='briefing' and brief['contextLost']
     assert page.locator('#launch').is_disabled() and page.locator('#graphics-loss').is_visible()
    assert not errors and not failures,(errors,failures)
    print(json.dumps(dict(variant=variant,profile=profile,browser=b.version,screenAtLoss=lost['screen'],
      beforeMedia=pre['media'],lostMedia=lost['media'],laterMedia=after['media'],
      simulationDelta=after['time']-lost['time'],pauseLatched=variant=='candidate',nativeLoss=True,
      graphicsNotice=variant=='candidate',movementAfterReload=movement,saveUnchanged=True,memoryUnchanged=True,
      pageErrors=errors,requestFailures=failures,graphicsWarnings=console)),flush=True)
    c.close()
  finally:server.shutdown()
 b.close()
