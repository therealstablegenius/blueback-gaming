"""Loopback original recorded dialogue + rejected shield command. Actual keyboard/touch
input, existing renderer, actual original media. A test-only eligibility fixture
sets shield energy to 0 and suppresses unrelated fictional encounters; it does not
alter the command, caption, audio, rendering pipeline, save, or media clock.
"""
import argparse,base64,json,os,pathlib,threading
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser()
p.add_argument('--root',required=True)
p.add_argument('--expect',choices=['interrupt','finish'],required=True)
p.add_argument('--profile',choices=['desktop','touch'],required=True)
p.add_argument('--shots',required=True)
a=p.parse_args()
root=pathlib.Path(a.root).resolve();shots=pathlib.Path(a.shots).resolve();shots.mkdir(parents=True,exist_ok=True)
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root/'public')))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/the-don/index.html'
source=(root/'public/the-don/game.js').read_text()+"""
window.__prepareShieldFixture=()=>{
 if(screen!=='playing')throw Error('not playing');
 state.drones=[];state.shots=[];state.enemyShots=[];state.spawnCd=999;
 state.shield=0;state.shieldActive=0;
 return state.shield;
};
window.__shieldSnapshot=()=>({energy:state.shield,active:state.shieldActive,
 caption:captions.active?.text,context:captions.active?.context,feedback:document.querySelector('#shield-feedback')?.textContent||'',
 player:{x:state.player.x,z:state.player.z},camera:world.cameraSnapshot(),save:localStorage.getItem('bb-the-don-v1')});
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
  b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_EXECUTABLE'],headless=True,
     args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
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
  def action(key,sel):
   if a.profile=='desktop':pg.keyboard.press(key);return
   pos=pg.locator(sel).bounding_box()
   cdp=c.new_cdp_session(pg)
   cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':pos['x']+pos['width']/2,'y':pos['y']+pos['height']/2}]})
   cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
  click('#play-ally');click('#continue');click('#launch')
  pg.wait_for_function("window.TheDon.snapshot().screen==='playing'")
  assert pg.evaluate('window.__prepareShieldFixture()')==0
  action('e','#touch-interact')
  pg.wait_for_function("window.__history().some(r=>r.file==='line-0020.mp3'&&r.t>.35&&r.peak>.005)",timeout=20000)
  before=pg.evaluate("({game:window.__shieldSnapshot(),media:window.__history().find(r=>r.file==='line-0020.mp3')})")
  assert before['media']['t']<5.5 and before['game']['energy']<30,before
  assert before['game']['context']=='checkin',before
  action('q','#touch-shield')
  pg.wait_for_function("window.__shieldSnapshot().feedback!==''||window.__shieldSnapshot().caption==='Protective field is recharging.'",timeout=10000)
  after=pg.evaluate("({game:window.__shieldSnapshot(),media:window.__history().find(r=>r.file==='line-0020.mp3'),layout:(()=>{const r=id=>{const n=document.getElementById(id);if(!n)return null;const q=n.getBoundingClientRect();return {x:q.x,y:q.y,w:q.width,h:q.height,right:q.right,bottom:q.bottom,role:n.getAttribute('role'),fontSize:parseFloat(getComputedStyle(n).fontSize)}};return {feedback:r('shield-feedback'),caption:r('caption'),shield:r('shield'),stage:r('stage'),touch:r('touch-shield'),viewport:{w:innerWidth,h:innerHeight}}})()})")
  assert after['game']['energy']<30 and after['game']['active']==0,after
  assert after['game']['save']==before['game']['save']
  print(json.dumps({'profile':a.profile,'expect':a.expect,'before':before,'after':after}),flush=True)
  if a.expect=='finish':
   assert after['game']['caption']==before['game']['caption'] and after['game']['context']=='checkin',after
   assert after['game']['feedback']=='Protective field is recharging.',after
   assert not after['media']['paused'] and after['media']['t']>=before['media']['t'],after
   box=after['layout']['feedback'];cap=after['layout']['caption'];shield=after['layout']['shield']
   assert box['role']=='status' and box['w']>0 and box['h']>0 and box['fontSize']>=12
   assert box['bottom']<=cap['y'] and box['y']>=shield['bottom'] and box['right']<=after['layout']['viewport']['w'],after
  else:
   assert after['game']['caption']=='Protective field is recharging.' and after['media']['paused'],after
   assert any(e['type']=='pause-called' and .25<e['t']<6.68 for e in after['media']['events']),after
  # Capture the compositor directly: software WebGL can make the generic
  # screenshot action wait for a subsequent repaint beyond a short status.
  try:
   shot=c.new_cdp_session(pg).send('Page.captureScreenshot',{'format':'jpeg','quality':72,'fromSurface':True,'captureBeyondViewport':False})
   (shots/f'{a.expect}-{a.profile}.jpg').write_bytes(base64.b64decode(shot['data']))
  except Exception as e:
   print(json.dumps({'captureError':str(e)}),flush=True)

  if a.expect=='finish':
   pg.wait_for_function("window.__history().find(r=>r.file==='line-0020.mp3')?.ended",timeout=18000)
   pg.wait_for_function("window.__shieldSnapshot().feedback===''",timeout=12000)
  final=pg.evaluate("window.__history().find(r=>r.file==='line-0020.mp3')")
  assert final['ended']==(a.expect=='finish') and final['peak']>.005 and final['blocks']>0 and not final['error'],final
  # Actual UI pause clears any transient status. Save remains unchanged.
  click('#pause');pg.wait_for_function("window.TheDon.snapshot().screen==='paused'")
  assert pg.evaluate("window.__shieldSnapshot().save")==before['game']['save']
  assert not errors,errors
  # Chromium aborts an outstanding media request when it is deliberately cancelled.
  assert not failed,failed
  print(json.dumps(dict(profile=a.profile,browser=b.version,expect=a.expect,final=final,
    saveUnchanged=True,feedbackClear=True,uiPause=True,pageErrors=errors,failedRequests=failed)),flush=True)
  c.close();b.close()
finally:
 server.shutdown()
