"""Loopback-only actual game + original MP3 replay at the caption-expiry boundary.
The appended diagnostic hook controls only the expiry timestamp and repeats the
current caption through the real handler; no production source/debug API change.
"""
import json, os, time
from pathlib import Path
from playwright.sync_api import sync_playwright

url=os.environ.get('THE_DON_BASE_URL','http://127.0.0.1:8784/the-don/index.html')
assert url.startswith('http://127.0.0.1:'), 'Loopback only'
exe=os.environ.get('CHROMIUM_EXECUTABLE','/usr/bin/chromium')
expect=os.environ.get('EXPECT_REPLAY','1')=='1'
source=(Path(__file__).resolve().parents[1]/'public/the-don/game.js').read_text()
hook="""
window.__captionReplayTest={
 keep(){if(captions.active)captions.active.until=performance.now()+60000;},
 repeat(){const a=captions.active;if(!a||screen!=='playing')throw Error('No playing caption');a.until=performance.now()-1;caption(a.text,5,a.context);},
};
"""
instrument="""(() => {
const AudioOriginal=window.Audio, tracks=[]; let ctx;
window.Audio=function(...args){
 const a=new AudioOriginal(...args),i={a};tracks.push(i);
 try{ctx ||=new AudioContext(); const node=ctx.createMediaElementSource(a); i.analyser=ctx.createAnalyser();
 i.analyser.fftSize=2048;node.connect(i.analyser);i.analyser.connect(ctx.destination);void ctx.resume();}catch(e){i.error=String(e)}
 return a;
};
window.Audio.prototype=AudioOriginal.prototype;
window.sampleReplay=()=>{const i=tracks.at(-1);if(!i)return null;const a=i.a,buf=new Float32Array(i.analyser?.fftSize||1);i.analyser?.getFloatTimeDomainData(buf);
 return {count:tracks.filter(t=>t.a.src.endsWith('/line-0020.mp3')).length,file:a.src.split('/').pop(),t:a.currentTime,ended:a.ended,paused:a.paused,
 rms:Math.sqrt(buf.reduce((v,x)=>v+x*x,0)/buf.length),context:ctx?.state,
 aperture:window.TheDon?.snapshot()?.rig?.ally?.expression?.mouthAperture,
 caption:document.querySelector('#caption')?.textContent,volume:a.volume,error:i.error};};
})()"""
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=exe,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for profile,opts in [('desktop',dict(viewport={'width':1366,'height':768})),('touch',dict(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True))]:
  c=b.new_context(**opts);pg=c.new_page();errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
  pg.route('**/the-don/game.js',lambda route:route.fulfill(status=200,content_type='text/javascript',body=source+'\n'+hook))
  pg.add_init_script(instrument);pg.goto(url,wait_until='domcontentloaded',timeout=30000)
  pg.wait_for_function("document.body.dataset.ready==='true'",timeout=60000)
  pg.wait_for_function("document.querySelector('#sound').textContent==='Narration on'")
  pg.locator('#play-ally').click();pg.locator('#continue').click();pg.locator('#launch').click()
  pg.wait_for_function("TheDon.snapshot().screen==='playing'")
  if profile=='touch':pg.locator('#touch-interact').tap()
  else:pg.keyboard.press('e')
  pg.wait_for_function("sampleReplay()?.file==='line-0020.mp3' && sampleReplay().t>.35",timeout=20000)
  pg.evaluate('__captionReplayTest.keep()')
  pg.wait_for_function("sampleReplay().rms>.005 && sampleReplay().aperture>.007",timeout=12000)
  first=pg.evaluate('sampleReplay()')
  assert first['count']==1 and first['context']=='running' and first['volume']==.75,first
  # The first recording is actually decoded, elapsed, and ended before the
  # same handler is invoked at the next occurrence in its predecessor's frame.
  pg.wait_for_function("sampleReplay()?.file==='line-0020.mp3' && sampleReplay().ended",timeout=18000)
  end=pg.evaluate('sampleReplay()')
  pg.evaluate('__captionReplayTest.repeat()')
  if expect:
   pg.wait_for_function("sampleReplay()?.count===2 && sampleReplay().t>.35 && sampleReplay().rms>.005 && sampleReplay().aperture>.007",timeout=15000)
   second=pg.evaluate('sampleReplay()')
   pg.locator('#pause').click();pause=pg.evaluate('sampleReplay()');pg.wait_for_timeout(350);pause2=pg.evaluate('sampleReplay()')
   assert pause['paused'] and pause2['paused'] and abs(pause2['t']-pause['t'])<.07,(pause,pause2)
   pg.locator('#pause').click();pg.wait_for_function("!sampleReplay().paused && sampleReplay().count===2",timeout=10000)
   resumed=pg.evaluate('sampleReplay()')
   pg.locator('#sound').click();pg.wait_for_function("sampleReplay().paused && TheDon.snapshot().rig.ally.expression.mouthAperture<.005",timeout=10000)
  else:
   pg.wait_for_timeout(350);second=pg.evaluate('sampleReplay()')
   assert second['count']==1 and second['ended'],second
   pause=resumed=None
  assert not errors,errors
  print(json.dumps(dict(profile=profile,expectedReplay=expect,first=first,ended=end,second=second,pause=pause,resumed=resumed,pageErrors=errors)),flush=True)
  c.close()
 b.close()
