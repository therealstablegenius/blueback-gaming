"""Paired loopback test of actual game RAF, media, and keyboard / emulated touch.
The delayed play and same-frame mission cues are explicitly synthetic faults;
no change to checked-in gameplay or media bytes, no live traffic.
"""
import argparse, functools, json, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

parser=argparse.ArgumentParser()
for name in ('before','after','output'):
    parser.add_argument('--'+name,type=Path,required=True)
args=parser.parse_args()
args.output.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_): pass
group='Data module secured. · Protective field active.'
# The first original 3.68 s clip ends after the combined 7.51 s display budget.
# The second play starts after 500 ms: happy handoff should keep exact caption.
audio_probe="""(() => {
 const Real=window.Audio, AC=window.AudioContext||window.webkitAudioContext;
 const rows=[]; let ctx;
 window.Audio=function(...args){
  const a=new Real(...args),file=a.src.split('/').pop(),row={a,file};rows.push(row);
  const delay=file==='cue-0214.mp3'?4500:file==='cue-0216.mp3'?500:0;
  const play=a.play.bind(a),pause=a.pause.bind(a);
  let timer=null,rejectPending=null;
  try{ctx ||= new AC();const source=ctx.createMediaElementSource(a),analyser=ctx.createAnalyser();
   source.connect(analyser);analyser.connect(ctx.destination);row.analyser=analyser;void ctx.resume();
  }catch(e){row.error=String(e)}
  a.addEventListener('ended',()=>{row.endedAt=performance.now()});
  a.play=()=>{
   row.requested=performance.now();
   if(!delay)return play();
   return new Promise((yes,no)=>{
    rejectPending=no;timer=setTimeout(()=>{
     timer=null;rejectPending=null;play().then(()=>{row.started=performance.now();yes()},no);
    },delay);
   })
  };
  a.pause=()=>{
   if(timer!==null){clearTimeout(timer);timer=null;row.cancelled=true;rejectPending?.(new DOMException('Fixture play interrupted','AbortError'));rejectPending=null}
   pause()
  };
  return a;
 };
 window.Audio.prototype=Real.prototype;
 window.__handoffRows=()=>rows.map(r=>{
   const buf=new Float32Array(r.analyser?.fftSize||1);r.analyser?.getFloatTimeDomainData(buf);
   return {file:r.file,requested:r.requested??null,started:r.started??null,endedAt:r.endedAt??null,
    cancelled:!!r.cancelled,paused:r.a.paused,ended:r.a.ended,time:r.a.currentTime,duration:r.a.duration,
    rms:Math.sqrt(buf.reduce((a,v)=>a+v*v,0)/buf.length),error:r.error??null};
 });
})()"""
# Appended only to the intercepted exact game.js during this browser test.
# The production frame handler consumes two original event strings from the queue.
fixture="""
window.__queueHandoffFixture=()=>{
 if(screen!=='playing')throw Error('Fixture requires actual playable mode');
 // Isolate audio scheduling rather than let incidental enemy events interrupt.
 state.drones.length=0;state.enemyShots.length=0;state.spawnCd=1e6;
 state.events.push('Data module secured.','Protective field active.');
 return performance.now();
};
"""
profiles=[('desktop',dict(viewport={'width':1366,'height':768}),'ally'),
          ('touch',dict(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True),'don')]
records=[]
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required'])
    for phase,root in [('before',args.before),('after',args.after)]:
        source=(root/'the-don/game.js').read_text()
        server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root.resolve())))
        threading.Thread(target=server.serve_forever,daemon=True).start()
        base=f'http://127.0.0.1:{server.server_port}'
        try:
            for profile,options,role in profiles:
                c=browser.new_context(**options);pg=c.new_page();errors=[]
                pg.on('pageerror',lambda error:errors.append(str(error)))
                def route_handler(route):
                    if route.request.url==base+'/the-don/game.js':
                        route.fulfill(status=200,content_type='text/javascript',body=source+fixture)
                    elif route.request.url.startswith(base+'/'):
                        route.continue_()
                    else:
                        route.abort()
                c.route('**/*',route_handler);pg.add_init_script(audio_probe)
                pg.goto(base+'/the-don/index.html',wait_until='domcontentloaded',timeout=45000)
                pg.wait_for_function("document.body.dataset.ready==='true'",timeout=45000)
                pg.wait_for_function("document.querySelector('#sound').textContent==='Narration on'")
                action=lambda selector:pg.locator(selector).tap() if profile=='touch' else pg.locator(selector).click()
                action('#play-'+role);action('#continue');action('#launch')
                pg.wait_for_function("TheDon.snapshot().screen==='playing'")
                initial=pg.evaluate('TheDon.snapshot()')
                if profile=='desktop':pg.keyboard.down('d')
                else:
                    r=pg.locator('[data-key="ArrowRight"]').bounding_box();cdp=c.new_cdp_session(pg)
                    cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':r['x']+r['width']/2,'y':r['y']+r['height']/2}]})
                try:
                    moved=pg.wait_for_function("x=>TheDon.snapshot().player.x>x+.75&&TheDon.snapshot()",arg=initial['player']['x'],timeout=30000).json_value()
                finally:
                    if profile=='desktop':pg.keyboard.up('d')
                    else:cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
                # Inject the same two installed event strings in a single real RAF frame.
                issued=pg.evaluate('__queueHandoffFixture()')
                pg.wait_for_function("g=>document.querySelector('#caption').textContent===g",arg=group)
                pg.wait_for_function("__handoffRows().some(r=>r.file==='cue-0214.mp3'&&r.time>.5&&r.rms>.005)",timeout=30000)
                pg.wait_for_function("__handoffRows().some(r=>r.file==='cue-0216.mp3')",timeout=30000)
                first=pg.evaluate("__handoffRows().find(r=>r.file==='cue-0214.mp3')")
                assert first['ended'] and first['endedAt']-issued>7510,first
                if phase=='before':
                    pg.wait_for_function("__handoffRows().some(r=>r.file==='cue-0216.mp3'&&r.cancelled)",timeout=5000)
                    assert pg.locator('#caption').inner_text()!=group
                else:
                    pg.wait_for_function("g=>document.querySelector('#caption').textContent===g&&__handoffRows().some(r=>r.file==='cue-0216.mp3'&&r.time>.25&&r.rms>.005)",arg=group,timeout=10000)
                    assert pg.locator('#caption').inner_text()==group
                second=pg.evaluate("__handoffRows().find(r=>r.file==='cue-0216.mp3')")
                assert second['error'] is None and not errors,(second,errors)
                if phase=='before':assert second['cancelled'] and second['started'] is None
                else:assert not second['cancelled'] and second['started'] is not None
                pg.screenshot(path=str(args.output/f'{phase}-{profile}.jpg'),type='jpeg',quality=80,timeout=20000)
                record=dict(phase=phase,profile=profile,role=role,browser=browser.version,
                    movementX=moved['player']['x']-initial['player']['x'],first=first,second=second,
                    caption=pg.locator('#caption').inner_text(),camera=pg.evaluate('TheDon.snapshot().camera'),errors=errors)
                records.append(record);print(json.dumps(record),flush=True)
                c.close()
        finally:server.shutdown()
    browser.close()
(args.output/'results.json').write_text(json.dumps(records,indent=2))
assert len(records)==4
