"""Actual original recording and wounded-player dialogue priority.
Loopback desktop keyboard and emulated mobile touch. The fixture suppresses
unrelated fictional enemies, sets player HP and advances existing cooldown
eligibility only; no input, media clock, character logic or save replacement.
"""
import argparse,base64,json,os,pathlib,threading
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser()
p.add_argument('--root',required=True)
p.add_argument('--game',required=True)
p.add_argument('--expect',choices=['blocked','wounded'],required=True)
p.add_argument('--profile',choices=['desktop','touch'],required=True)
p.add_argument('--shots',required=True)
a=p.parse_args()
root=pathlib.Path(a.root).resolve(); shots=pathlib.Path(a.shots).resolve();shots.mkdir(parents=True,exist_ok=True)
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root/'public')))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/the-don/index.html'
source=pathlib.Path(a.game).read_text()+"""
window.__eligibleCheckin=(advance=false,wound=false)=>{
 if(screen!=='playing')throw Error('not playing');
 state.drones=[];state.shots=[];state.enemyShots=[];state.spawnCd=999;
 const before=state.time;
 if(advance)state.time=Math.max(state.time,character.nextTalk+.01);
 if(wound)state.player.hp=34;
 return {before,after:state.time,nextTalk:character.nextTalk,trust:character.trust,
  checkins:character.counters.checkin||0,wounded:character.counters.wounded||0,caption:captions.active?.text,context:captions.active?.context,playerHp:state.player.hp,companionHp:state.ally.hp,player:{x:state.player.x,z:state.player.z},camera:world.cameraSnapshot(),sound:document.querySelector('#sound').textContent};
};
"""
instrument="""(()=>{
 const Native=window.Audio,rows=[];let ctx;window.__audioRows=rows;
 window.Audio=function(...args){
  const el=new Native(...args),row={el,events:[],peak:0,blocks:0};rows.push(row);
  for(const type of ['playing','pause','ended','error'])el.addEventListener(type,()=>row.events.push({type,t:el.currentTime}));
  const nativePause=el.pause.bind(el);el.pause=()=>{row.events.push({type:'pause-called',t:el.currentTime});return nativePause()};
  try{
   ctx ||= new AudioContext();const source=ctx.createMediaElementSource(el),n=ctx.createAnalyser();
   n.fftSize=1024;source.connect(n);n.connect(ctx.destination);
   const meter=ctx.createScriptProcessor(2048,1,1),silent=ctx.createGain();silent.gain.value=0;
   n.connect(meter);meter.connect(silent);silent.connect(ctx.destination);
   meter.onaudioprocess=e=>{const v=e.inputBuffer.getChannelData(0),rms=Math.sqrt(v.reduce((s,x)=>s+x*x,0)/v.length);row.peak=Math.max(row.peak,rms);if(rms>.005)row.blocks++};
   void ctx.resume();
  }catch(e){row.error=String(e)}
  return el;
 };
 window.Audio.prototype=Native.prototype;
 window.__history=()=>rows.map(r=>({file:r.el.src.split('/').pop(),t:r.el.currentTime,paused:r.el.paused,ended:r.el.ended,
  duration:r.el.duration,peak:r.peak,blocks:r.blocks,events:r.events,error:r.error||null}));
})()"""
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_EXECUTABLE'],headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  opts=dict(viewport={'width':1100,'height':700}) if a.profile=='desktop' else dict(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True)
  c=b.new_context(**opts);pg=c.new_page();errors=[];failed=[]
  pg.on('pageerror',lambda e:errors.append(str(e)))
  pg.on('response',lambda r:failed.append([r.status,r.url]) if r.status>=400 else None)
  pg.on('requestfailed',lambda r:failed.append([r.failure,r.url]) if r.failure!='net::ERR_ABORTED' else None)
  pg.add_init_script(instrument)
  pg.route('**/the-don/game.js',lambda r:r.fulfill(status=200,content_type='application/javascript',body=source))
  pg.goto(url,wait_until='domcontentloaded');pg.wait_for_function("document.body.dataset.ready==='true'",timeout=45000)
  pg.wait_for_function("document.querySelector('#sound').textContent==='Narration on'")
  click=lambda sel:pg.locator(sel).tap() if a.profile=='touch' else pg.locator(sel).click()
  def interact():
   if a.profile!='touch':
    pg.keyboard.press('e');return
   pos=pg.locator('#touch-interact').bounding_box()
   cdp=c.new_cdp_session(pg)
   cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':pos['x']+pos['width']/2,'y':pos['y']+pos['height']/2}]})
   cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
  click('#play-ally');click('#continue');click('#launch')
  pg.wait_for_function("window.TheDon.snapshot().screen==='playing'")
  pg.evaluate('window.__eligibleCheckin(false)')
  saved=pg.evaluate("localStorage.getItem('bb-the-don-v1')")
  interact()
  pg.wait_for_function("window.__history().some(r=>r.file==='line-0020.mp3'&&r.t>.4&&r.peak>.005)",timeout=20000)
  pg.wait_for_function("window.TheDon.snapshot().rig.ally.expression.mouthAperture>.007",timeout=15000)
  aperture=pg.evaluate("window.TheDon.snapshot().rig.ally.expression.mouthAperture")
  eligibility=pg.evaluate('window.__eligibleCheckin(true,true)')
  media_before=pg.evaluate("window.__history().find(r=>r.file==='line-0020.mp3')")
  assert eligibility['playerHp']==34 and eligibility['companionHp']>=35 and eligibility['context']=='checkin',eligibility
  assert .25<media_before['t']<6.0,media_before
  interact()
  if a.expect=='wounded':
   pg.wait_for_function("window.__eligibleCheckin(false).context==='wounded'",timeout=10000)
  else:
   pg.wait_for_timeout(150)
  post=pg.evaluate('window.__eligibleCheckin(false)')
  after=pg.evaluate("window.__history().find(r=>r.file==='line-0020.mp3')")
  print(json.dumps(dict(profile=a.profile,expect=a.expect,before=eligibility,after=post,mediaBefore=media_before,mediaAfter=after)),flush=True)
  assert post['player']==eligibility['player'] and post['camera']['view']==eligibility['camera']['view'],(eligibility,post)
  assert post['playerHp']==34 and saved==pg.evaluate("localStorage.getItem('bb-the-don-v1')")
  assert after['peak']>.005 and after['blocks']>0 and not after['error']
  if a.expect=='wounded':
   assert post['context']=='wounded' and post['wounded']==1
   assert post['caption']=='THE DON: You look hurt. We can regroup. [fictional dialogue]'
   assert post['sound']=='Text-only cue' and after['paused'] and not after['ended']
   assert any(e['type']=='pause-called' and e['t']>0 for e in after['events']),after
   assert pg.evaluate("!window.__history().some(r=>r.file==='line-0021.mp3')")
  else:
   assert post['context']=='checkin' and post['wounded']==0 and post['caption']==eligibility['caption']
   assert not after['paused'] and not after['ended']
  try:
   shot=c.new_cdp_session(pg).send('Page.captureScreenshot',{'format':'jpeg','quality':76,'fromSurface':True,'captureBeyondViewport':False})
   (shots/f'{a.expect}-{a.profile}.jpg').write_bytes(base64.b64decode(shot['data']))
  except Exception as e:
   print(json.dumps({'captureError':str(e)}),flush=True)
  # Use the existing pause control after the measured transition.
  click('#pause');pg.wait_for_function("window.TheDon.snapshot().screen==='paused'")
  assert saved==pg.evaluate("localStorage.getItem('bb-the-don-v1')")
  assert not errors,errors
  assert not failed,failed
  print(json.dumps(dict(profile=a.profile,browser=b.version,expect=a.expect,firstAperture=aperture,saveUnchanged=True,uiPause=True,pageErrors=errors,failedRequests=failed)),flush=True)
  c.close();b.close()
finally:
 server.shutdown()
