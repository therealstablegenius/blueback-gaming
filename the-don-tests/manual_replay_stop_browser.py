"""Actual loopback original opening/briefing recording stop control.
No media-clock, gameplay state, renderer, input-handler or catalog replacements.
--parent-game/player optionally serve exact prior source blobs for comparison.
"""
import argparse,base64,json,os,pathlib,threading
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright

p=argparse.ArgumentParser()
p.add_argument('--root',required=True)
p.add_argument('--profile',choices=['desktop','touch'],required=True)
p.add_argument('--expect',choices=['restart','stop'],required=True)
p.add_argument('--shots',required=True)
p.add_argument('--parent-game')
p.add_argument('--parent-player')
a=p.parse_args()
root=pathlib.Path(a.root).resolve()
shots=pathlib.Path(a.shots).resolve();shots.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root/'public')))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/the-don/index.html'
instrument="""(()=>{
 localStorage.setItem('bb-the-don-v1',JSON.stringify({mode:'ally',completed:[],best:{},narration:false}));
 const Native=window.Audio,rows=[];let ctx;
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
 window.__history=()=>rows.map(r=>({file:r.el.src.split('/').pop(),t:r.el.currentTime,paused:r.el.paused,ended:r.el.ended,duration:r.el.duration,peak:r.peak,blocks:r.blocks,events:r.events,error:r.error||null}));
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
  for filename,override in [('game.js',a.parent_game),('narration-player.js',a.parent_player)]:
   if override:
    source=pathlib.Path(override).read_text()
    def handler(src):
     return lambda r:r.fulfill(status=200,content_type='application/javascript',body=src)
    pg.route('**/the-don/'+filename,handler(source))
  pg.goto(url,wait_until='domcontentloaded')
  pg.wait_for_function("document.body.dataset.ready==='true'",timeout=45000)
  pg.wait_for_function("document.querySelector('#sound').textContent==='Narration off'")
  def click(sel):
   if a.profile=='touch':pg.locator(sel).tap(timeout=20000)
   else:pg.locator(sel).click(timeout=20000)
  def capture(name):
   pg.locator('#sound').scroll_into_view_if_needed()
   shot=c.new_cdp_session(pg).send('Page.captureScreenshot',{'format':'jpeg','quality':76,'fromSurface':True,'captureBeyondViewport':False})
   (shots/f'{a.expect}-{a.profile}-{name}.jpg').write_bytes(base64.b64decode(shot['data']))
  def label():
   return pg.locator('#sound').text_content()
  def save():
   return json.loads(pg.evaluate("localStorage.getItem('bb-the-don-v1')"))
  for scene,selector,expected in [('home','#home-narrate','opening.mp3'),('briefing','#brief-narrate','episode-1.mp3')]:
   if scene=='briefing':
    click('#continue')
    pg.wait_for_function("window.TheDon.snapshot().screen==='briefing'")
   before=save();count=pg.evaluate("window.__history().length")
   assert before['narration'] is False and label()=='Narration off'
   click(selector)
   pg.wait_for_function("n=>{const r=window.__history()[n];return r&&r.t>.4&&r.peak>.005}",arg=count,timeout=25000)
   media=pg.evaluate("n=>window.__history()[n]",count)
   assert media['file']==expected and not media['error'] and media['blocks']>0
   prelabel=label();aria=pg.locator('#sound').get_attribute('aria-pressed')
   cam=pg.evaluate("window.TheDon.snapshot().camera")
   capture(scene+'-active')
   click('#sound')
   pg.wait_for_function("n=>window.__history()[n].paused",arg=count,timeout=10000)
   post=save();rows=pg.evaluate("window.__history()")
   newlabel=label();postaria=pg.locator('#sound').get_attribute('aria-pressed')
   print(json.dumps(dict(profile=a.profile,scene=scene,expect=a.expect,file=expected,first=media,stopped=rows[count],newFiles=[r['file'] for r in rows[count+1:]],beforeLabel=prelabel,afterLabel=newlabel,beforeAria=aria,afterAria=postaria,saveUnchanged=post==before,beforeSave=before,afterSave=post)),flush=True)
   assert rows[count]['t']==0 and rows[count]['paused']
   assert pg.evaluate("window.TheDon.snapshot().screen")==scene
   assert pg.evaluate("window.TheDon.snapshot().camera")['view']==cam['view']
   if a.expect=='stop':
    assert prelabel=='Stop replay' and aria is None and newlabel=='Narration off' and postaria=='false'
    assert post==before and len(rows)==count+1
   else:
    assert prelabel=='Narration off' and newlabel=='Narration on' and post['narration'] is True
    assert len(rows)==count+2 and rows[-1]['file']==expected
   capture(scene+'-after')
   if a.expect=='restart':
    click('#sound')
    assert save()==before and label()=='Narration off'
  # Replay again in the briefing, then enter the actual title. Navigation owns
  # cancellation, not a changed gameplay preference or save.
  before=save();count=pg.evaluate("window.__history().length");click('#brief-narrate')
  pg.wait_for_function("n=>{const r=window.__history()[n];return r&&r.t>.4&&r.peak>.005}",arg=count,timeout=25000)
  click('#launch');pg.wait_for_function("window.TheDon.snapshot().screen==='playing'",timeout=20000)
  assert save()==before and pg.evaluate("n=>window.__history()[n].paused&&window.__history()[n].t===0",count)
  pos=pg.evaluate("window.TheDon.snapshot().player")
  if a.profile=='touch':
   coord=pg.locator('[data-key=ArrowUp]').bounding_box()
   cdp=c.new_cdp_session(pg)
   cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':coord['x']+coord['width']/2,'y':coord['y']+coord['height']/2}]})
   pg.wait_for_timeout(450)
   cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
  else:
   pg.keyboard.down('ArrowUp');pg.wait_for_timeout(450);pg.keyboard.up('ArrowUp')
  nextpos=pg.evaluate("window.TheDon.snapshot().player")
  assert nextpos['z']<pos['z'],(pos,nextpos)
  click('#pause');pg.wait_for_function("window.TheDon.snapshot().screen==='paused'")
  assert save()==before and not errors and not failed,(errors,failed)
  print(json.dumps(dict(profile=a.profile,browser=b.version,expect=a.expect,gameplayMovement=nextpos['z']-pos['z'],pause=True,saveUnchanged=True,pageErrors=errors,failedRequests=failed)),flush=True)
  c.close();b.close()
finally:
 server.shutdown()
