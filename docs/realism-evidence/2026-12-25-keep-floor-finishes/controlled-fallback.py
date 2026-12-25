from pathlib import Path
from functools import partial
import http.server,threading,json,os
from playwright.sync_api import sync_playwright
root=Path(__file__).parent
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_address[1]}'
out={}
with sync_playwright() as p:
 for version in ('parent','candidate'):
  for profile,opts in [('touch',dict(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True,reduced_motion='reduce')),('compact-desktop',dict(viewport={'width':640,'height':480},device_scale_factor=1))]:
   print('START',version,profile,flush=True); browser=None
   try:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM',p.chromium.executable_path),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox','--disable-webgl'])
    context=browser.new_context(**opts);page=context.new_page();page.set_default_timeout(30000); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    # Real Run and real View.draw, genuine input events. Only manually schedule the
    # game's own callbacks, so software-GPU frames cannot pile up in this low-memory host.
    page.add_init_script('''(()=>{let callbacks=new Map(), seq=0, now=0;window.requestAnimationFrame=cb=>{callbacks.set(++seq,cb);return seq};window.cancelAnimationFrame=i=>callbacks.delete(i);window.testFrame=()=>{now=Math.max(now,performance.now())+90;const batch=[...callbacks.values()];callbacks.clear();for(const cb of batch)cb(now);return thingsWeKeep?.run?.p?.x}})()''')
    page.goto(f'{base}/{version}/axiom0-casino/floor/the-things-we-keep.html?quality=low',wait_until='domcontentloaded')
    # PW actions wait two rAFs for stable element position. With virtual rAF,
    # send native coordinate clicks directly.
    def click(sel):
     page.locator(sel).first.evaluate('(e)=>e.click()')
    click('#mute');click('#go');assert page.locator('#warn').is_visible();click('#enter')
    page.wait_for_function('!document.querySelector("#nogl").hidden && thingsWeKeep.view===null',polling=100);print('ready',flush=True)
    click('#c-row button');assert page.evaluate('thingsWeKeep.mode')=='run'
    before=page.evaluate('testFrame()')
    if profile=='touch':
     cdp=context.new_cdp_session(page);b=page.locator('[data-k=r]').bounding_box();x=b['x']+b['width']/2;y=b['y']+b['height']/2
     cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
    else: page.keyboard.down('ArrowRight')
    moved=page.evaluate('testFrame()')
    moved=page.evaluate('testFrame()')
    if profile=='touch':cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    else:page.keyboard.up('ArrowRight')
    assert moved>before,(before,moved)
    click('#pause');assert page.evaluate('thingsWeKeep.mode')=='paused'
    t=page.evaluate('thingsWeKeep.run.t');page.evaluate('testFrame()');assert page.evaluate('thingsWeKeep.run.t')==t
    click('#c-row button');assert page.evaluate('thingsWeKeep.mode')=='run'
    page.evaluate('testFrame()');assert page.evaluate('thingsWeKeep.run.t')>t
    click('#pause');click('#c-row button:nth-child(2)');assert page.evaluate('thingsWeKeep.mode')=='brief'
    assert page.evaluate('thingsWeKeep.run.p.x')==70 and page.evaluate('JSON.parse(localStorage.getItem("twk-save")).warned')
    assert not errors,errors
    out[version+'-'+profile]={'before':before,'moved':moved,'pauseResumeRestart':True,'warningSaved':True,'webglFallback':True,'pageErrors':errors}
    print('DONE',version,profile,before,moved,flush=True)
   except Exception as e: out[version+'-'+profile]={'error':str(e)};print('FAILED',str(e)[:300],flush=True)
   finally:
    if browser:
     try:browser.close()
     except:pass
(root/'controlled-fallback-results.json').write_text(json.dumps(out,indent=2))
