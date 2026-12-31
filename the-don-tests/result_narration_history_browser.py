"""Loopback-only paired terminal narration diagnostic (baseline #705 versus candidate) (requires Chromium).
The outcome stimulus is appended only to the intercepted local game script;
no production debug API is added, and this does not prove campaign completion.
"""
import argparse, json, os, pathlib, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright

p=argparse.ArgumentParser()
p.add_argument("--root", required=True)
p.add_argument("--expect", choices=["before","after","terminal"], required=True)
p.add_argument("--shots", required=True)
p.add_argument("--profile", choices=["desktop","touch"], required=True)
args=p.parse_args()
root=pathlib.Path(args.root).resolve()
shots=pathlib.Path(args.shots).resolve(); shots.mkdir(parents=True,exist_ok=True)
server=ThreadingHTTPServer(("127.0.0.1",0),partial(SimpleHTTPRequestHandler,directory=str(root/"public")))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f"http://127.0.0.1:{server.server_port}/the-don/index.html"
source=(root/"public/the-don/game.js").read_text()
source+="\nwindow.__resultFixture=(status)=>{if(screen!=='playing')throw Error('not playing');state.status=status;state.events.push(status==='complete'?'Mission complete.':'You are down. Replay this episode.');};\n"
instrument="""(() => {
 const Native=window.Audio; const records=[]; window.__records=records;
 let ctx;
 window.Audio=function(...args){
   const a=new Native(...args);const row={a,events:[]};records.push(row);for(const type of ["playing","pause","ended","error"])a.addEventListener(type,()=>row.events.push({type,t:a.currentTime}));
   try{ctx ||= new AudioContext();const s=ctx.createMediaElementSource(a),n=ctx.createAnalyser();
     n.fftSize=1024;s.connect(n);n.connect(ctx.destination);row.n=n;
     // Accumulate decoded output for each element; unlike polling only the
     // latest element, this retains measurements after the next clip starts.
     const meter=ctx.createScriptProcessor(2048,1,1),silent=ctx.createGain();
     silent.gain.value=0;n.connect(meter);meter.connect(silent);silent.connect(ctx.destination);
     row.peak=0;row.blocks=0;
     meter.onaudioprocess=e=>{const v=e.inputBuffer.getChannelData(0);
       const rms=Math.sqrt(v.reduce((sum,x)=>sum+x*x,0)/v.length);
       if(rms>.005)row.blocks++;
       row.peak=Math.max(row.peak,rms);
     };
     void ctx.resume();
   }catch(e){row.error=String(e);}
   return a;
 };
 window.Audio.prototype=Native.prototype;
 window.__history=()=>records.map((r,i)=>({file:r.a.src.split('/').pop(),t:r.a.currentTime,paused:r.a.paused,ended:r.a.ended,peak:r.peak||0,blocks:r.blocks||0,events:r.events,error:r.error,count:i+1}));
 window.__sample=()=>{
  const row=records.at(-1);if(!row)return null;
  const a=row.a,n=row.n,buf=new Float32Array(n?.fftSize||1);
  if(n)n.getFloatTimeDomainData(buf);
  return {file:a.src.split('/').pop(),t:a.currentTime,paused:a.paused,
   rms:Math.sqrt(buf.reduce((sum,v)=>sum+v*v,0)/buf.length),error:row.error,
   count:records.length};
 };
})()"""
profiles=[("desktop",dict(viewport={"width":1366,"height":768})),
          ("touch",dict(viewport={"width":390,"height":844},device_scale_factor=2,has_touch=True,is_mobile=True))]
try:
 with sync_playwright() as pw:
  for profile,opts in profiles:
   if profile!=args.profile: continue
   for outcome in ("complete","failed"):
    browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_EXECUTABLE") or None,
      headless=True,args=["--no-sandbox","--disable-dev-shm-usage","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    context=browser.new_context(**opts)
    page=context.new_page();errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.add_init_script(instrument)
    page.route("**/the-don/game.js",lambda route:route.fulfill(status=200,content_type="application/javascript",body=source))
    try:
     page.goto(url,wait_until="domcontentloaded")
     page.wait_for_function("document.body.dataset.ready==='true'",timeout=45000)
     page.wait_for_function("document.querySelector('#sound').textContent==='Narration on'")
     click=lambda selector: page.locator(selector).tap() if profile=="touch" else page.locator(selector).click()
     click("#sound");click("#play-ally");click("#continue");click("#launch")
     page.wait_for_function("window.TheDon.snapshot().screen==='playing'")
     page.evaluate("(status)=>window.__resultFixture(status)",outcome)
     page.locator("#result").wait_for(state="visible")
     before=page.locator("#result").inner_text()
     count=page.evaluate("window.__records.length")
     click("#sound")
     expected="ending-1.mp3" if outcome=="complete" else "failure.mp3"
     expected_files=(["cue-0217.mp3",expected] if outcome=="complete" and args.expect=="terminal" else [expected])
     samples=[]
     if args.expect=="before": # historical #699 negative control
      page.wait_for_timeout(1400)
      assert page.evaluate("window.__records.length")==count
     else:
      for idx,file in enumerate(expected_files):
       page.wait_for_function("([file,i])=>{const r=window.__history()[i];return r?.file===file&&r.t>.5&&r.peak>.005&&r.blocks>0}",arg=[file,count+idx],timeout=20000)
       sample=page.evaluate("(i)=>window.__history()[i]",count+idx)
       assert sample["count"]==count+idx+1 and not sample["error"],sample
       samples.append(sample)
     assert before==page.locator("#result").inner_text()
     page.screenshot(path=str(shots/f"{args.expect}-{profile}-{outcome}.png"))
     click("#sound")
     if args.expect!="before":
      assert page.evaluate("window.__sample().paused")
     assert not errors,errors
     print(json.dumps(dict(profile=profile,outcome=outcome,expect=args.expect,mediaBefore=count,media=samples,
                       resultTextUnchanged=True,pageErrors=errors)),flush=True)
    finally:
     context.close();browser.close()
finally:
 server.shutdown()
