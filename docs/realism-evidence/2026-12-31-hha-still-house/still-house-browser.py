"""Paired local Chromium validation for the existing fictional still-house sprite.
Run in a fixture directory containing before/public and after/public.
CHROMIUM may point at a browser; otherwise use Playwright's installed Chromium.
No requests except loopback. Both variants must complete both objectives.
"""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
from hashlib import sha256
import base64, json, os

root=Path.cwd()
out=root/'evidence'
out.mkdir(exist_ok=True)
class Server(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
    def end_headers(self):
        self.send_header('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self'; base-uri 'none'; form-action 'none'; object-src 'none'; frame-src 'none'; frame-ancestors 'none'")
        super().end_headers()
    def __init__(self,*args,**kwargs): super().__init__(*args,directory=str(root),**kwargs)

def capture(data,name):
    raw=base64.b64decode(data.split(',',1)[1]);(out/name).write_bytes(raw)
    return sha256(raw).hexdigest()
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
with ThreadingHTTPServer(('127.0.0.1',0),Server) as server:
    Thread(target=server.serve_forever,daemon=True).start()
    local=f'http://127.0.0.1:{server.server_port}/'
    with sync_playwright() as p:
        opts=dict(headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
        if os.environ.get('CHROMIUM'): opts['executable_path']=os.environ['CHROMIUM']
        browser=p.chromium.launch(**opts)
        for variant in ['before','after']:
          for mobile in [False,True]:
            profile='touch' if mobile else 'desktop'
            ctx=browser.new_context(viewport={'width':390,'height':844} if mobile else {'width':1280,'height':800},has_touch=mobile,is_mobile=mobile,device_scale_factor=1)
            page=ctx.new_page();errs=[];failed=[]
            page.on('pageerror',lambda e:errs.append(str(e)))
            page.on('requestfailed',lambda r:failed.append((r.url,r.failure)))
            page.on('response',lambda r:failed.append((r.url,r.status)) if r.status>=400 else None)
            ctx.route('**/*',lambda route:route.continue_() if route.request.url.startswith(local) else route.abort())
            page.goto(local+variant+'/public/hells-half-acre/index.html?audit=1')
            page.wait_for_function('!!window.__HHA_AUDIT__')
            page.uncheck('#voiceSetting');page.uncheck('#soundSetting');page.uncheck('#reduceSetting')
            press(page,mobile,'#start')
            assert get(page)['scene']==0
            assert page.locator('#progress').inner_text()=='01 / 23'
            inventory=page.evaluate('window.__HHA_AUDIT__.scenes()')
            assert len(inventory)==23 and sum(len(s['goals']) for s in inventory)==46
            inventory_hash=sha256(json.dumps(inventory,sort_keys=True).encode()).hexdigest()
            start=get(page)
            if mobile: touch_hold(page,'[data-key=w]',650)
            else:
                page.keyboard.down('w');page.wait_for_timeout(650);page.keyboard.up('w')
            moved=get(page)
            assert moved['x']>start['x']+.2 and abs(moved['y']-start['y'])<.02,(variant,profile,start,moved)
            # Diagnostic advance to the existing objective; actual E/touch interaction.
            page.evaluate("window.__HHA_AUDIT__.drive(['w'], Math.max(0,(5.65-state.x)/2.65))")
            if mobile: press(page,mobile,'#interact')
            else: page.keyboard.press('e')
            assert get(page)['goal']==1,get(page)
            result=page.evaluate("""() => {
              state.x=11.65;state.y=2.5;state.angle=0;state.time=15.25;elapsed=0;bump=0;
              render();
              const r={scene:canvas.toDataURL('image/png')};
              for(const n of ['ring','table','ledger','clock']) r[n]=sprite(n).toDataURL('image/png');
              const c=sprite('ring');r.same=c===sprite('ring');r.size=[c.width,c.height];return r;
            }""")
            hashes={k:capture(result[k],f'{variant}-{profile}-{k}.png') for k in ['scene','ring','table','ledger','clock']}
            assert result['same'] and result['size']==[144,144]
            press(page,mobile,'#pause');assert get(page)['paused']
            t0=page.evaluate('state.time')
            page.wait_for_timeout(1200)
            assert t0==page.evaluate('state.time')
            press(page,mobile,'#dialogButtons button:has-text("Resume")');assert not get(page)['paused']
            page.evaluate("window.__HHA_AUDIT__.drive(['w'], Math.max(0,(12.65-state.x)/2.65))")
            if mobile: press(page,mobile,'#interact')
            else: page.keyboard.press('e')
            assert get(page)['scene']==1,get(page)
            saved=page.evaluate("JSON.parse(localStorage.getItem('blueback.hha.cinematic.v2'))")
            assert saved=={'scene':1,'clues':[],'done':False}
            assert not errs and not failed,(errs,failed)
            row={'variant':variant,'profile':profile,'inventoryHash':inventory_hash,'scenes':23,'objectives':46,'movementMeters':round(moved['x']-start['x'],3),'hashes':hashes,'sameCanvas':result['same'],'size':result['size'],'pauseFreeze':True,'bothObjectives':True,'checkpoint':saved,'pageErrors':errs,'failedRequests':failed}
            records.append(row);print(json.dumps(row),flush=True)
            ctx.close()
        browser.close()
    server.shutdown()
assert len({r['inventoryHash'] for r in records})==1
for k in ['table','ledger','clock']: assert len({r['hashes'][k] for r in records})==1,k
for profile in ['desktop','touch']:
    a,b=[r for r in records if r['profile']==profile]
    assert a['hashes']['ring']!=b['hashes']['ring'] and a['hashes']['scene']!=b['hashes']['scene']
(out/'browser-result.json').write_text(json.dumps(records,indent=2)+'\n')
