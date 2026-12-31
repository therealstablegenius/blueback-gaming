"""Paired local Chromium tests. Run from workspace containing before/ and after/."""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
from hashlib import sha256
import base64, json, time

root=Path.cwd()
out=root/'evidence'
class Server(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
    def end_headers(self):
        self.send_header('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self'; base-uri 'none'; form-action 'none'; object-src 'none'; frame-src 'none'; frame-ancestors 'none'")
        super().end_headers()
    def __init__(self,*args,**kwargs): super().__init__(*args,directory=str(root),**kwargs)

server=ThreadingHTTPServer(('127.0.0.1',0),Server)
Thread(target=server.serve_forever,daemon=True).start()
def decode(url): return base64.b64decode(url.split(',',1)[1])
def capture(data,name):
    raw=decode(data);(out/name).write_bytes(raw);return sha256(raw).hexdigest()
def get(page): return page.evaluate('window.__HHA_AUDIT__.get()')
def touch_hold(page, selector, ms):
    box=page.locator(selector).bounding_box()
    cdp=page.context.new_cdp_session(page)
    cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':box['x']+box['width']/2,'y':box['y']+box['height']/2,'id':1}]})
    page.wait_for_timeout(ms)
    cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    cdp.detach()
def press(page,mobile,selector): (page.tap if mobile else page.click)(selector)
records=[]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
    for variant in ['before','after']:
      for mobile in [False,True]:
        profile='touch' if mobile else 'desktop'
        ctx=browser.new_context(viewport={'width':390,'height':844} if mobile else {'width':1280,'height':800}, has_touch=mobile,is_mobile=mobile,device_scale_factor=1)
        page=ctx.new_page();errs=[];failed=[]
        page.on('pageerror',lambda e:errs.append(str(e)))
        page.on('requestfailed',lambda r:failed.append((r.url,r.failure)))
        page.on('response',lambda r:failed.append((r.url,r.status)) if r.status>=400 else None)
        ctx.route('**/*',lambda route:route.continue_() if route.request.url.startswith(f'http://127.0.0.1:{server.server_port}/') else route.abort())
        page.goto(f'http://127.0.0.1:{server.server_port}/{variant}/public/hells-half-acre/index.html?audit=1')
        page.wait_for_function('!!window.__HHA_AUDIT__')
        page.uncheck('#voiceSetting');page.uncheck('#soundSetting');page.uncheck('#reduceSetting')
        press(page,mobile,'#start')
        assert get(page)['scene']==0
        assert page.locator('#progress').inner_text()=='01 / 23'
        inventory=page.evaluate('window.__HHA_AUDIT__.scenes()')
        assert len(inventory)==23 and sum(len(s['goals']) for s in inventory)==46
        inv_hash=sha256(json.dumps(inventory,sort_keys=True).encode()).hexdigest()
        start=get(page)
        if mobile: touch_hold(page,'[data-key=w]',550)
        else:
            page.keyboard.down('w'); page.wait_for_timeout(550);page.keyboard.up('w')
        moved=get(page)
        assert moved['x']>start['x']+.2 and abs(moved['y']-start['y'])<.02, (variant,profile,start,moved)
        # Exact-camera diagnostic: sample the unchanged render path at equal scene position and time.
        result=page.evaluate("""() => {
          state.x=5.25;state.y=2.5;state.angle=0;state.time=15.25;elapsed=0;bump=0;
          render();const scene=canvas.toDataURL('image/png');
          state.time=0;const a=sprite('clock'),first=a.toDataURL('image/png');
          state.time=15;const b=sprite('clock'),quarter=b.toDataURL('image/png');
          state.time=30;const c=sprite('clock'),half=c.toDataURL('image/png');
          reduced=true;state.time=65;const frozen=sprite('clock').toDataURL('image/png');reduced=false;
          state.time=15.25;render();
          return {scene,first,quarter,half,frozen,same:a===b&&b===c,size:[a.width,a.height]};
        }""")
        hashes={k:capture(result[k],f'{variant}-{profile}-{k}.png') for k in ['scene','first','quarter','half','frozen']}
        assert result['same'] and result['size']==[144,144]
        assert hashes['first']==hashes['frozen']
        assert (len(set(hashes[k] for k in ['first','quarter','half']))==3)==(variant=='after'),hashes
        # Actual pause control freezes the simulation clock. Resume and clear both objectives.
        press(page,mobile,'#pause')
        assert get(page)['paused']
        t0=page.evaluate('state.time')
        img0=page.evaluate("sprite('clock').toDataURL()")
        page.wait_for_timeout(1200)
        assert t0==page.evaluate('state.time') and img0==page.evaluate("sprite('clock').toDataURL()")
        press(page,mobile,'#dialogButtons button:has-text("Resume")')
        assert not get(page)['paused']
        if mobile: touch_hold(page,'[data-key=w]',240)
        else:
            page.keyboard.down('w');page.wait_for_timeout(240);page.keyboard.up('w')
        assert get(page)['x']>=5.45
        if mobile: press(page,mobile,'#interact')
        else: page.keyboard.press('e')
        assert get(page)['goal']==1,get(page)
        # Existing audit drive only for the longer corridor distance; actual input clears the objective.
        page.evaluate("window.__HHA_AUDIT__.drive(['w'], (12.65-state.x)/2.65)")
        if mobile: press(page,mobile,'#interact')
        else: page.keyboard.press('e')
        assert get(page)['scene']==1,get(page)
        saved=page.evaluate("JSON.parse(localStorage.getItem('blueback.hha.cinematic.v2'))")
        assert saved=={'scene':1,'clues':[],'done':False}
        assert not errs and not failed,(errs,failed)
        row={'variant':variant,'profile':profile,'inventoryHash':inv_hash,'scenes':23,'objectives':46,'movementMeters':round(moved['x']-start['x'],3),'clockArtHashes':hashes,'sameCanvas':result['same'],'size':result['size'],'pauseFreeze':True,'bothObjectives':True,'checkpoint':saved,'pageErrors':errs,'failedRequests':failed}
        records.append(row);print(json.dumps(row),flush=True)
        ctx.close()
    browser.close()
server.shutdown()
assert len({r['inventoryHash'] for r in records})==1
(out/'browser-result.json').write_text(json.dumps(records,indent=2)+'\n')
