"""Paired loopback-only real game/media regression; no remote requests or audio recording."""
import json, os, time
from pathlib import Path
from playwright.sync_api import sync_playwright
base=os.environ.get("THE_DON_PAIR_URL","http://127.0.0.1:18784")
assert base.startswith("http://127.0.0.1:")
exe=os.getenv("CHROMIUM_EXECUTABLE")
out=Path(os.getenv("THE_DON_SCREENSHOT_DIR","/tmp/blueback-don-caption-evidence"))
out.mkdir(parents=True,exist_ok=True)
script="""(() => {
 const AudioOriginal=window.Audio, rows=[]; let ctx;
 window.Audio=function(...args){
  const a=new AudioOriginal(...args),r={a}; rows.push(r);
  try { ctx ||= new (window.AudioContext||window.webkitAudioContext)();
   const source=ctx.createMediaElementSource(a),analyser=ctx.createAnalyser();
   analyser.fftSize=2048;source.connect(analyser);analyser.connect(ctx.destination);
   r.analyser=analyser;void ctx.resume();
  }catch(e){r.error=String(e)}
  return a;
 };
 window.Audio.prototype=AudioOriginal.prototype;
 window.__audioRows=()=>rows.map(r=>{
  const samples=new Float32Array(r.analyser?.fftSize||1);r.analyser?.getFloatTimeDomainData(samples);
  return {file:r.a.src.split('/').pop(),t:r.a.currentTime,paused:r.a.paused,ended:r.a.ended,
   rms:Math.sqrt(samples.reduce((s,v)=>s+v*v,0)/samples.length),error:r.error};
 });
})()"""
profiles=[("desktop",dict(viewport={"width":1366,"height":768})),
 ("touch",dict(viewport={"width":390,"height":844},has_touch=True,is_mobile=True,device_scale_factor=1))]
with sync_playwright() as p:
 b=p.chromium.launch(**({"executable_path":exe} if exe else {}),headless=True,
 args=["--no-sandbox","--disable-dev-shm-usage","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
 for phase in ("before","after"):
  for profile,opts in profiles:
   ctx=b.new_context(**opts);page=ctx.new_page();errors=[]
   page.on("pageerror",lambda e: errors.append(str(e)))
   page.route("**/*",lambda route: route.continue_() if route.request.url.startswith(base+"/") else route.abort())
   page.add_init_script(script)
   page.goto(base+"/"+phase+"/the-don/index.html",wait_until="domcontentloaded",timeout=30000)
   page.wait_for_function("document.body.dataset.ready==='true'",timeout=45000)
   page.wait_for_function("document.querySelector('#sound').textContent==='Narration on'")
   page.locator("#play-ally").click();page.locator("#continue").click();page.locator("#launch").click()
   page.wait_for_function("TheDon.snapshot().screen==='playing'")
   if profile=="touch":page.locator("#touch-interact").tap()
   else:page.keyboard.press("e")
   page.wait_for_function("__audioRows().some(r=>r.file==='line-0020.mp3' && r.t>.4 && r.rms>.005)",timeout=15000)
   start=page.evaluate("__audioRows().find(r=>r.file==='line-0020.mp3')")
   assert not start["paused"]
   t0=time.monotonic()
   if profile=="touch":page.locator("#touch-shield").tap()
   else:page.keyboard.press("q")
   page.wait_for_function("document.querySelector('#caption').textContent==='Protective field active.'",timeout=6000)
   if phase=="after":
    page.wait_for_function("__audioRows().some(r=>r.file==='cue-0216.mp3' && !r.paused && r.t>.05)",timeout=6000)
    page.wait_for_function("__audioRows().some(r=>r.file==='cue-0216.mp3' && r.rms>.005)",timeout=6000)
   else:
    page.wait_for_timeout(500)
   elapsed=time.monotonic()-t0
   rows=page.evaluate("__audioRows()")
   old=next(r for r in rows if r["file"]=="line-0020.mp3")
   newest=[r for r in rows if r["file"]=="cue-0216.mp3"]
   if phase=="before":assert not old["paused"] and not newest,(old,newest)
   else:assert old["paused"] and len(newest)==1 and not newest[0]["paused"],(old,newest)
   assert not errors,errors
   page.screenshot(path=str(out/f"{phase}-{profile}.jpg"),type="jpeg",quality=75)
   print(json.dumps({"phase":phase,"profile":profile,"start":start,"oldAfter":old,
     "shieldAudio":newest,"shieldCaption":page.locator("#caption").inner_text(),
     "elapsedToObservationSeconds":elapsed,"pageErrors":errors}),flush=True)
   ctx.close()
 b.close()
