"""Paired offline playable browser regression for text-only narration status.
Both missing opening dialogue and a real recorded objective cue are checked.
The objective event is injected through the game's existing queue, test only.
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

probe="""(() => {
 const Real=window.Audio, AC=window.AudioContext||window.webkitAudioContext;
 const rows=[]; let ctx;
 window.Audio=function(...args){
  const a=new Real(...args),row={a,file:a.src.split('/').pop()};rows.push(row);
  try{ctx ||= new AC();const source=ctx.createMediaElementSource(a),analyser=ctx.createAnalyser();
   source.connect(analyser);analyser.connect(ctx.destination);row.analyser=analyser;void ctx.resume();
  }catch(e){row.error=String(e)}
  return a;
 };
 window.Audio.prototype=Real.prototype;
 window.__statusRows=()=>rows.map(r=>{
  const buf=new Float32Array(r.analyser?.fftSize||1);r.analyser?.getFloatTimeDomainData(buf);
  return {file:r.file,paused:r.a.paused,time:r.a.currentTime,
   rms:Math.sqrt(buf.reduce((a,v)=>a+v*v,0)/buf.length),error:r.error??null};
 });
})()"""
fixture="""
window.__statusCueFixture=()=> {
 if(screen!=='playing')throw Error('Expected playable mode');
 state.drones.length=0;state.enemyShots.length=0;state.spawnCd=1e6;
 state.events.length=0;state.events.push('Data module secured.');
};
"""
profiles=[('desktop',dict(viewport={'width':1366,'height':768}),'ally'),
          ('touch',dict(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True),'don')]
records=[]
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required'])
    for phase,root in [('before',args.before),('after',args.after)]:
        source=(root/'the-don/game.js').read_text()
        catalog=json.loads((root/'the-don/narration/scripts.json').read_text())['clips']
        manifest=json.loads((root/'the-don/narration/manifest.json').read_text())['clips']
        missing=[c['key'][8:] for c in catalog if c['key'] not in manifest and c['key'].startswith('caption:')]
        server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root.resolve())))
        threading.Thread(target=server.serve_forever,daemon=True).start()
        base=f'http://127.0.0.1:{server.server_port}'
        try:
            for profile,options,role in profiles:
                c=browser.new_context(**options);pg=c.new_page();errors=[]
                pg.on('pageerror',lambda error:errors.append(str(error)))
                def intercept(route):
                    if route.request.url==base+'/the-don/game.js':
                        route.fulfill(status=200,content_type='text/javascript',body=source+fixture)
                    elif route.request.url.startswith(base+'/'):route.continue_()
                    else:route.abort()
                c.route('**/*',intercept);pg.add_init_script(probe)
                pg.goto(base+'/the-don/index.html',wait_until='domcontentloaded',timeout=45000)
                pg.wait_for_function("document.body.dataset.ready==='true'",timeout=45000)
                pg.wait_for_function("document.querySelector('#sound').textContent==='Narration on'")
                action=lambda selector:pg.locator(selector).tap() if profile=='touch' else pg.locator(selector).click()
                action('#play-'+role);action('#continue');action('#launch')
                pg.wait_for_function("TheDon.snapshot().screen==='playing'")
                expected='Narration needs attention' if phase=='before' else 'Text-only cue'
                pg.wait_for_function("s=>document.querySelector('#sound').textContent===s",arg=expected)
                msg=pg.locator('#caption').inner_text()
                assert msg in missing and msg.endswith('[fictional dialogue]'),msg
                assert pg.locator('#sound').get_attribute('aria-pressed')=='true'
                assert not any(r['file'].startswith('line-') for r in pg.evaluate('__statusRows()'))
                baseline=dict(caption=msg,label=expected,title=pg.locator('#sound').get_attribute('title'))
                if phase=='after':assert 'no recording' in baseline['title']
                pg.screenshot(path=str(args.output/f'{phase}-{profile}.jpg'),type='jpeg',quality=85,timeout=20000)
                initial=pg.evaluate('TheDon.snapshot()')
                if profile=='desktop':pg.keyboard.down('d')
                else:
                    rect=pg.locator('[data-key="ArrowRight"]').bounding_box();cdp=c.new_cdp_session(pg)
                    cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':rect['x']+rect['width']/2,'y':rect['y']+rect['height']/2}]})
                try:moved=pg.wait_for_function("x=>TheDon.snapshot().player.x>x+.75&&TheDon.snapshot()",arg=initial['player']['x'],timeout=30000).json_value()
                finally:
                    if profile=='desktop':pg.keyboard.up('d')
                    else:cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
                pg.evaluate('__statusCueFixture()')
                pg.wait_for_function("document.querySelector('#caption').textContent==='Data module secured.'")
                pg.wait_for_function("__statusRows().some(r=>r.file==='cue-0214.mp3'&&r.time>.25&&r.rms>.005)",timeout=20000)
                assert pg.locator('#sound').inner_text()=='Narration on'
                sample=pg.evaluate("__statusRows().find(r=>r.file==='cue-0214.mp3'&&r.time>.25)")
                action('#sound')
                assert pg.locator('#sound').inner_text()=='Narration off'
                pg.wait_for_function("__statusRows().filter(r=>r.file==='cue-0214.mp3').every(r=>r.paused)")
                assert pg.locator('#sound').get_attribute('aria-pressed')=='false'
                assert not errors,errors
                record=dict(phase=phase,profile=profile,role=role,browser=browser.version,
                            missing=baseline,recorded=sample,movementX=moved['player']['x']-initial['player']['x'],errors=errors)
                records.append(record);print(json.dumps(record),flush=True)
                c.close()
        finally:server.shutdown()
    browser.close()
(args.output/'results.json').write_text(json.dumps(records,indent=2))
assert len(records)==4
