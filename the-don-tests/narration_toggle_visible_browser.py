"""Paired local game, original MP3s, real sound control and keyboard/touch inputs.
A diagnostic hook only preserves the displayed caption deadline during measurement.
The rendered game, playback, status and face are the actual runtime."""
import json, os
from pathlib import Path
from playwright.sync_api import sync_playwright

url=os.environ['THE_DON_BASE_URL']
assert url.startswith('http://127.0.0.1:'), 'Loopback only'
exe=os.environ.get('CHROMIUM_EXECUTABLE','/usr/bin/chromium')
expect=os.environ.get('EXPECT_FIXED','1')=='1'
out=Path(os.environ['EVIDENCE_DIR'])
out.mkdir(parents=True,exist_ok=True)
source=(Path(__file__).resolve().parents[1]/'public/the-don/game.js').read_text()
hook="""
window.__holdCurrentCue=()=>{if(captions.active)captions.active.until=performance.now()+60000};
"""
instrument="""(() => {
const AudioOriginal=window.Audio, tracks=[];let ctx;
window.Audio=function(...args){
 const a=new AudioOriginal(...args),i={a};tracks.push(i);
 try{ctx ||= new AudioContext();const node=ctx.createMediaElementSource(a);
 i.analyser=ctx.createAnalyser();i.analyser.fftSize=2048;node.connect(i.analyser);i.analyser.connect(ctx.destination);void ctx.resume();}
 catch(e){i.error=String(e)} return a;
};
window.Audio.prototype=AudioOriginal.prototype;
window.narrationSample=()=>{const match=tracks.filter(t=>t.a.src.endsWith('/line-0020.mp3')),i=match.at(-1),a=i?.a;
 const buf=new Float32Array(i?.analyser?.fftSize||1);i?.analyser?.getFloatTimeDomainData(buf);
 return {count:match.length,t:a?.currentTime,ended:a?.ended,paused:a?.paused,
 rms:Math.sqrt(buf.reduce((v,x)=>v+x*x,0)/buf.length),context:ctx?.state,
 error:i?.error,aperture:window.TheDon?.snapshot()?.rig?.ally?.expression?.mouthAperture,
 caption:document.querySelector('#caption')?.textContent,label:document.querySelector('#sound')?.textContent,
 pressed:document.querySelector('#sound')?.getAttribute('aria-pressed'),screen:window.TheDon?.snapshot()?.screen};};
})()"""
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=exe,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for profile,opts in [('desktop',dict(viewport={'width':1366,'height':768})),('touch',dict(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True))]:
  c=b.new_context(**opts);pg=c.new_page();errors=[];failures=[]
  pg.on('pageerror',lambda e:errors.append(str(e)))
  pg.on('requestfailed',lambda req:failures.append(req.url))
  pg.route('**/the-don/game.js',lambda route:route.fulfill(status=200,content_type='text/javascript',body=source+'\n'+hook))
  pg.add_init_script(instrument);pg.goto(url,wait_until='domcontentloaded',timeout=30000)
  pg.wait_for_function("document.body.dataset.ready==='true'",timeout=60000)
  pg.wait_for_function("document.querySelector('#sound').textContent==='Narration on'")
  click=lambda sel:pg.locator(sel).tap() if profile=='touch' else pg.locator(sel).click()
  sample=lambda:pg.evaluate('narrationSample()')
  click('#play-ally');click('#continue');click('#launch')
  pg.wait_for_function("TheDon.snapshot().screen==='playing'")
  # Opening gameplay caption is authored but unrecorded in the pinned catalog.
  pg.evaluate('__holdCurrentCue()')
  initial=sample();click('#sound');click('#sound');text_only=sample()
  assert initial['label']=='Text-only cue' and text_only['count']==0,(initial,text_only)
  assert text_only['label']==('Text-only cue' if expect else 'Narration on'),text_only
  # Obtain the first actual fictional check-in through a real control.
  if profile=='touch':click('#touch-interact')
  else:pg.keyboard.press('e')
  pg.wait_for_function("narrationSample().count===1 && narrationSample().t>.35 && narrationSample().rms>.005 && narrationSample().aperture>.007",timeout=20000)
  pg.evaluate('__holdCurrentCue()')
  first=sample();click('#sound')
  pg.wait_for_function("narrationSample().paused && narrationSample().aperture<.005",timeout=10000)
  muted=sample();click('#sound')
  if expect:
   pg.wait_for_function("narrationSample().count===2 && narrationSample().t>.35 && narrationSample().rms>.005 && narrationSample().aperture>.007",timeout=20000)
  else:
   pg.wait_for_timeout(500)
  immediate=sample();assert immediate['count']==(2 if expect else 1),immediate
  assert immediate['caption']==first['caption'] and immediate['pressed']=='true',immediate
  assert (not immediate['paused'] and immediate['rms']>.005) if expect else immediate['paused'],immediate
  pg.screenshot(path=str(out/f'{profile}-playing.png'))
  # Re-enable while paused. The restored real cue must not speak until resume.
  click('#pause');click('#sound');click('#sound')
  pg.wait_for_timeout(350);paused=sample()
  assert paused['screen']=='paused' and paused['count']==immediate['count'] and paused['paused'],paused
  click('#pause')
  if expect:
   pg.wait_for_function("narrationSample().count===3 && narrationSample().t>.35 && narrationSample().rms>.005 && narrationSample().aperture>.007",timeout=20000)
  else:
   pg.wait_for_timeout(500)
  resumed=sample();assert resumed['count']==(3 if expect else 1),resumed
  assert resumed['caption']==first['caption'] and resumed['screen']=='playing',resumed
  assert (not resumed['paused'] and resumed['rms']>.005) if expect else resumed['paused'],resumed
  pg.screenshot(path=str(out/f'{profile}-resumed.png'))
  # Verify plain pause and resume never creates another narration instance.
  click('#pause');click('#pause');pg.wait_for_timeout(150)
  ordinary=sample();assert ordinary['count']==resumed['count'],ordinary
  click('#sound')
  pg.wait_for_function("narrationSample().paused && narrationSample().aperture<.005",timeout=10000)
  assert not errors and not failures,(errors,failures)
  print(json.dumps(dict(profile=profile,expectFixed=expect,initial=initial,textOnly=text_only,first=first,muted=muted,immediate=immediate,paused=paused,resumed=resumed,ordinary=ordinary,pageErrors=errors,failedRequests=failures)),flush=True)
  c.close()
 b.close()
