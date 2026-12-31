"""Loopback-only paired terminal narration and movement diagnostic (#705 versus #708).
The outcome stimulus is appended only to the intercepted local game script;
no production debug API is added, and this does not prove campaign completion.
"""
import argparse, json, os, pathlib, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright

p=argparse.ArgumentParser()
p.add_argument("--root", required=True)
p.add_argument("--expect", choices=["after","terminal"], required=True)
p.add_argument("--profile", choices=["desktop","touch"], required=True)
p.add_argument("--shots", required=True)
args=p.parse_args()
root=pathlib.Path(args.root).resolve()
shots=pathlib.Path(args.shots).resolve(); shots.mkdir(parents=True,exist_ok=True)
server=ThreadingHTTPServer(("127.0.0.1",0),partial(SimpleHTTPRequestHandler,directory=str(root/"public")))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f"http://127.0.0.1:{server.server_port}/the-don/index.html"
source=(root/"public/the-don/game.js").read_text()
source+="\nwindow.__resultFixture=(status)=>{if(screen!=='playing')throw Error('not playing');state.drones=[];state.shots=[];state.enemyShots=[];state.spawnCd=99;if(status==='complete'){state.progress=state.episode.count;Object.assign(state.player,state.episode.mode==='defend'?state.beacon:EXIT);if(state.boss)state.boss.hp=0;}else state.player.hp=0;};\n"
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
   for outcome in ("complete",):
    browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_EXECUTABLE") or None,
      headless=True,args=["--no-sandbox","--disable-dev-shm-usage","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    context=browser.new_context(**opts)
    page=context.new_page();errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    failed=[]
    page.on("response",lambda r:failed.append([r.status,r.url]) if r.status>=400 else None)
    page.on("requestfailed",lambda r:failed.append([r.failure,r.url]) if r.failure!="net::ERR_ABORTED" else None)
    page.add_init_script(instrument)
    page.route("**/the-don/game.js",lambda route:route.fulfill(status=200,content_type="application/javascript",body=source))
    try:
     page.goto(url,wait_until="domcontentloaded")
     page.wait_for_function("document.body.dataset.ready==='true'",timeout=45000)
     page.wait_for_function("document.querySelector('#sound').textContent==='Narration on'")
     click=lambda selector: page.locator(selector).tap() if profile=="touch" else page.locator(selector).click()
     click("#play-ally");click("#continue");click("#launch")
     page.wait_for_function("window.TheDon.snapshot().screen==='playing'")
     start=page.evaluate("window.TheDon.snapshot().player")
     if profile=="desktop":
      page.keyboard.down("ArrowUp")
     else:
      box=page.locator('[data-key="ArrowUp"]').bounding_box();assert box
      cdp=context.new_cdp_session(page)
      cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[{"x":box["x"]+box["width"]/2,"y":box["y"]+box["height"]/2}]})
     try:
      page.wait_for_function("(z)=>window.TheDon.snapshot().player.z<z-.3",arg=start["z"],timeout=15000)
     finally:
      if profile=="desktop":page.keyboard.up("ArrowUp")
      else:cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
     moved=page.evaluate("window.TheDon.snapshot().player")
     click("#pause");page.wait_for_function("window.TheDon.snapshot().screen==='paused'")
     frozen=page.evaluate("window.TheDon.snapshot().player")
     page.wait_for_timeout(350);assert frozen==page.evaluate("window.TheDon.snapshot().player")
     click("#pause");page.wait_for_function("window.TheDon.snapshot().screen==='playing'")
     count=page.evaluate("window.__records.length")
     page.evaluate("(status)=>window.__resultFixture(status)",outcome)
     page.locator("#result").wait_for(state="visible")
     before=page.locator("#result").inner_text()
     saved=page.evaluate("localStorage.getItem('bb-the-don-v1')")
     assert json.loads(saved)["completed"]==[1]
     expected_files=["cue-0217.mp3","ending-1.mp3"] if args.expect=="terminal" else ["ending-1.mp3"]
     samples=[]
     for file in expected_files:
      page.wait_for_function("([file,n])=>window.__history().slice(n).some(r=>r.file===file&&r.t>.35&&r.peak>.005&&r.blocks>0)",arg=[file,count],timeout=20000)
      sample=page.evaluate("([file,n])=>window.__history().slice(n).find(r=>r.file===file)",[file,count]);assert not sample["error"],sample
      samples.append(sample)
     media=page.evaluate("(n)=>window.__records.slice(n).map(r=>({file:r.a.src.split('/').pop(),events:r.events,ended:r.a.ended}))",count)
     assert before==page.locator("#result").inner_text()
     assert saved==page.evaluate("localStorage.getItem('bb-the-don-v1')")
     if args.expect=="terminal":
      assert [r["file"] for r in media]==expected_files,media
      assert media[0]["ended"] and any(e["type"]=="ended" for e in media[0]["events"]),media
     else:
      assert [r["file"] for r in media]==["cue-0217.mp3","ending-1.mp3"],media
      assert not media[0]["ended"],media
     page.screenshot(path=str(shots/f"enabled-{args.expect}-{profile}.jpg"),type="jpeg",quality=80)
     click("#sound")
     assert page.evaluate("window.__sample().paused")
     assert not failed,failed
     assert not errors,errors
     print(json.dumps(dict(profile=profile,outcome=outcome,expect=args.expect,mediaBefore=count,media=samples,sequence=media,
                       movement=start["z"]-moved["z"],pauseFrozen=True,resultTextUnchanged=True,saveUnchanged=True,pageErrors=errors,failedRequests=failed)),flush=True)
    finally:
     context.close();browser.close()
finally:
 server.shutdown()
