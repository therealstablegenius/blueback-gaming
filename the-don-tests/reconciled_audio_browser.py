"""Loopback-only actual game media/face playback diagnostic. No microphone or server account."""
from playwright.sync_api import sync_playwright
import json, os, time
url=os.getenv('THE_DON_BASE_URL','http://127.0.0.1:8784/the-don/index.html')
exe=os.getenv('CHROMIUM_EXECUTABLE')
instrument="""(() => {
 const Original=window.Audio, audios=[];
 window.__recordings=audios;
 const AC=window.AudioContext||window.webkitAudioContext;
 let ctx;
 window.Audio=function(...args){
   const a=new Original(...args);const info={a,analyser:null};audios.push(info);
   try {
     ctx ||= new AC();
     const source=ctx.createMediaElementSource(a),analyser=ctx.createAnalyser();
     analyser.fftSize=2048;source.connect(analyser);analyser.connect(ctx.destination);
     info.analyser=analyser;void ctx.resume();
   } catch(e) { info.error=String(e); }
   return a;
 };
 window.Audio.prototype=Original.prototype;
 window.__sample=() => {
   const inf=audios.at(-1);if(!inf)return null;
   const a=inf.a,n=inf.analyser;
   const samples=new Float32Array(n?.fftSize||1);if(n)n.getFloatTimeDomainData(samples);
   const rms=Math.sqrt(samples.reduce((s,x)=>s+x*x,0)/samples.length);
   return {file:a.src.split('/').pop(),t:a.currentTime,paused:a.paused,ended:a.ended,duration:a.duration,rms,volume:a.volume,ctx:ctx?.state,error:inf.error,aperture:window.TheDon?.snapshot()?.rig?.ally?.expression?.mouthAperture,caption:document.querySelector('#caption')?.textContent};
 };
})()"""
with sync_playwright() as p:
 b=p.chromium.launch(**({'executable_path':exe} if exe else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for profile,opts in [('desktop',dict(viewport={'width':1366,'height':768})),('mobile',dict(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True))]:
  c=b.new_context(**opts);pg=c.new_page();errors=[]
  pg.on('pageerror',lambda e:errors.append(str(e)));pg.add_init_script(instrument)
  pg.goto(url,wait_until='domcontentloaded',timeout=30000);pg.wait_for_function("document.body.dataset.ready==='true'",timeout=45000)
  pg.wait_for_function("document.querySelector('#sound').textContent==='Narration on'")
  # Click explicit playback, prove media clock advancement and nonzero decoded signal.
  pg.locator('#home-narrate').click()
  pg.wait_for_function("window.__sample()?.file==='opening.mp3' && window.__sample().t>0.85 && window.__sample().rms>.005",timeout=18000)
  opening=pg.evaluate('window.__sample()');assert opening['volume']==.75 and opening['ctx']=='running'
  pg.locator('#play-ally').click();pg.locator('#continue').click()
  pg.locator('#brief-narrate').click()
  pg.wait_for_function("window.__sample()?.file==='episode-1.mp3' && window.__sample().t>0.85 && window.__sample().rms>.005",timeout=18000)
  briefing=pg.evaluate('window.__sample()')
  pg.locator('#launch').click();pg.wait_for_function("window.TheDon.snapshot().screen==='playing'")
  # The start is already within talk range, and the first manual check-in is the recorded line.
  if profile=='mobile':pg.locator('#touch-interact').tap()
  else:pg.keyboard.press('e')
  pg.wait_for_function("window.__sample()?.file==='line-0020.mp3' && window.__sample().t>0.4",timeout=15000)
  samples=[]
  until=time.monotonic()+4.8
  while time.monotonic()<until:
   s=pg.evaluate('window.__sample()');samples.append(s)
   if s['file']!='line-0020.mp3' or s['t']>3.2:break
   pg.wait_for_timeout(55)
  spoken=[s for s in samples if s['file']=='line-0020.mp3' and s['caption'].startswith('THE DON: I am listening')]
  assert spoken and max(x['aperture'] for x in spoken)>.007,spoken
  assert max(x['rms'] for x in spoken)>.005,spoken
  pg.locator('#pause').click();paused=pg.evaluate('window.__sample()')
  pg.wait_for_timeout(350);paused2=pg.evaluate('window.__sample()')
  assert paused['paused'] and paused2['paused'] and abs(paused2['t']-paused['t'])<.07,(paused,paused2)
  pg.locator('#pause').click();pg.wait_for_function("window.__sample()?.file==='line-0020.mp3' && !window.__sample().paused",timeout=10000)
  resumed=pg.evaluate('window.__sample()');assert resumed['t']>=paused['t']-.05
  pg.locator('#sound').click();pg.wait_for_function("window.__sample().paused && window.TheDon.snapshot().rig.ally.expression.mouthAperture<.005",timeout=10000)
  assert not errors,errors
  print(json.dumps({'profile':profile,'opening':opening,'briefing':briefing,'speechSamples':len(spoken),'speechMaxRms':max(x['rms'] for x in spoken),'speechApertureMin':min(x['aperture'] for x in spoken),'speechApertureMax':max(x['aperture'] for x in spoken),'pauseMediaTime':paused['t'],'resumeMediaTime':resumed['t'],'pageErrors':errors,'samples':spoken}),flush=True)
  c.close()
 b.close()
