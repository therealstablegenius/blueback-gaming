"""Actual local game/approved MP3 playback plus controlled HAVE_CURRENT_DATA fault.
The injected readyState/currentTime are diagnostic, not a physical network outage.
"""
import json, os
from pathlib import Path
from playwright.sync_api import sync_playwright
base=os.environ['THE_DON_BASE_URL'].rstrip('/')
variant=os.getenv('THE_DON_VARIANT','candidate')
output=Path(os.environ['THE_DON_EVIDENCE']);output.mkdir(parents=True,exist_ok=True)
instrument="""(() => {
 const Original=window.Audio, audios=[];
 const AC=window.AudioContext||window.webkitAudioContext;let ctx;
 window.Audio=function(...args){
   const a=new Original(...args);const info={a};audios.push(info);
   try {ctx ||= new AC();const source=ctx.createMediaElementSource(a),analyser=ctx.createAnalyser();
    analyser.fftSize=2048;source.connect(analyser);analyser.connect(ctx.destination);info.analyser=analyser;void ctx.resume();
   }catch(e){info.error=String(e)}
   return a;
 };
 window.Audio.prototype=Original.prototype;
 const nativeTime=Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype,'currentTime');
 const nativeReady=Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype,'readyState');
 window.__sample=() => {
   const inf=audios.at(-1);if(!inf)return null;
   const a=inf.a,n=inf.analyser,s=new Float32Array(n?.fftSize||1);if(n)n.getFloatTimeDomainData(s);
   const rms=Math.sqrt(s.reduce((sum,x)=>sum+x*x,0)/s.length);
   return {file:a.src.split('/').pop(),t:a.currentTime,realTime:nativeTime.get.call(a),ready:a.readyState,realReady:nativeReady.get.call(a),paused:a.paused,rms,
   aperture:window.TheDon?.snapshot()?.rig?.ally?.expression?.mouthAperture,
   caption:document.querySelector('#caption')?.textContent,created:audios.length};
 };
 window.__fault=async()=>{
  const a=audios.at(-1).a,{speechEnvelope}=await import('/the-don/speech-envelope.js');
  let t=0;for(let i=0;i<150;i++){if(speechEnvelope('line-0020.mp3',i*.04)>.7){t=i*.04;break}}
  a.pause();
  Object.defineProperty(a,'paused',{configurable:true,get:()=>false});
  Object.defineProperty(a,'readyState',{configurable:true,get:()=>2});
  Object.defineProperty(a,'currentTime',{configurable:true,get:()=>t,set:x=>nativeTime.set.call(a,x)});
  return {t,level:speechEnvelope('line-0020.mp3',t)};
 };
 window.__clearFault=async()=>{const a=audios.at(-1).a;delete a.readyState;delete a.currentTime;delete a.paused;await a.play()};
})()"""
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ['CHROMIUM_EXECUTABLE'],headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for profile,opts in [('desktop',dict(viewport={'width':1366,'height':768})),('touch',dict(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True))]:
  c=b.new_context(**opts);c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base+'/') else r.abort())
  pg=c.new_page();errors=[];pg.on('pageerror',lambda e:errors.append(str(e)));pg.add_init_script(instrument)
  pg.goto(base+'/the-don/index.html?quality=low',wait_until='domcontentloaded',timeout=30000)
  pg.wait_for_function("document.body.dataset.ready==='true'",timeout=45000)
  pg.wait_for_function("document.querySelector('#sound').textContent==='Narration on'")
  pg.locator('#home-narrate').click()
  pg.wait_for_function("window.__sample()?.file==='opening.mp3' && window.__sample().t>.65 && window.__sample().rms>.005",timeout=18000)
  opening=pg.evaluate('window.__sample()')
  pg.locator('#play-ally').click();pg.locator('#continue').click();pg.locator('#brief-narrate').click()
  pg.wait_for_function("window.__sample()?.file==='episode-1.mp3' && window.__sample().t>.65 && window.__sample().rms>.005",timeout=18000)
  briefing=pg.evaluate('window.__sample()')
  pg.locator('#launch').click()
  if profile=='touch':pg.locator('#touch-interact').tap()
  else:pg.keyboard.press('e')
  pg.wait_for_function("window.__sample()?.file==='line-0020.mp3' && window.__sample().rms>.005 && window.__sample().aperture>.008",timeout=15000)
  speaking=pg.evaluate('window.__sample()');fault=pg.evaluate('window.__fault()')
  pg.evaluate('()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
  held=pg.evaluate('window.__sample()')
  assert held['ready']==2 and held['caption']==speaking['caption'] and held['created']==speaking['created'],held
  pg.evaluate('window.__clearFault()')
  pg.wait_for_function("window.__sample()?.file==='line-0020.mp3' && window.__sample().rms>.005 && window.__sample().aperture>.006",timeout=7000)
  restored=pg.evaluate('window.__sample()')
  pg.locator('#pause').click();paused=pg.evaluate('window.__sample()');pg.wait_for_timeout(300);paused2=pg.evaluate('window.__sample()')
  assert paused['paused'] and abs(paused2['t']-paused['t'])<.07
  pg.locator('#pause').click();pg.wait_for_function("window.__sample()?.file==='line-0020.mp3' && !window.__sample().paused",timeout=10000)
  pg.locator('#sound').click();pg.wait_for_function("window.__sample().paused && window.TheDon.snapshot().rig.ally.expression.mouthAperture<.005",timeout=10000)
  initial=pg.evaluate('window.TheDon.snapshot().player.x')
  if profile=='desktop':
   pg.keyboard.down('d')
  else:
   rect=pg.locator('[data-key="ArrowRight"]').bounding_box();cdp=c.new_cdp_session(pg)
   cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':rect['x']+rect['width']/2,'y':rect['y']+rect['height']/2}]})
  try:
   pg.wait_for_function("x=>window.TheDon.snapshot().player.x>x+.35",arg=initial,timeout=15000)
  finally:
   if profile=='desktop':pg.keyboard.up('d')
   else:cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
  movement=pg.evaluate('window.TheDon.snapshot().player.x')-initial
  pg.screenshot(path=str(output/f'{variant}-{profile}-played.jpg'),quality=80)
  assert not errors, errors
  if variant=='after':assert held['aperture']<.005,held
  print(json.dumps(dict(variant=variant,profile=profile,browser=b.version,opening=opening,briefing=briefing,speaking=speaking,fault=fault,held=held,restored=restored,paused=paused,movementX=movement,errors=errors,neutral=held['aperture']<.005)),flush=True)
  c.close()
 b.close()
