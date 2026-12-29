"""Offline paired browser evidence. Serve exact preassembled parent/candidate floors.
Usage: python rotorcraft-visual-browser.py <root containing parent/ and candidate/> [output]
No live URL, credential, telemetry or external provider calls.
"""
import json, os, sys, time, functools, threading, hashlib, statistics
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
root=Path(sys.argv[1]).resolve()
out=Path(sys.argv[2] if len(sys.argv)>2 else root/'browser').resolve();out.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{server.server_port}'
rows=[]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for variant in ('parent','candidate'):
        for profile in ('desktop','mobile'):
            mobile=profile=='mobile'
            ctx=browser.new_context(viewport={'width':390 if mobile else 1280,'height':844 if mobile else 800}, is_mobile=mobile,has_touch=mobile, reduced_motion='reduce' if mobile else 'no-preference',device_scale_factor=1)
            ctx.route('**/*',lambda route: route.continue_() if route.request.url.startswith(origin+'/') else route.abort())
            page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
            page.add_init_script("""(() => {
              window.draws=0; window.frames=[]; window.bounds=[];
              for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
                const f=WebGL2RenderingContext.prototype[k];WebGL2RenderingContext.prototype[k]=function(...args){window.draws++;window.gl=this;return f.apply(this,args);};
              }
              let last=0;
              function frame(t){if(last&&window.frames.length<3000)window.frames.push(t-last);last=t;
                const c=document.querySelector('#view');if(c?.dataset.visualTiltFraction!==undefined&&window.bounds.length<3000)window.bounds.push({f:Number(c.dataset.visualTiltFraction),c:Number(c.dataset.visualClearanceM),a:document.querySelector('#second')?.textContent,phase:c.dataset.rotorPhase});
                requestAnimationFrame(frame);
              }requestAnimationFrame(frame);
            })()""")
            row={'variant':variant,'profile':profile,'resolution':[390,844] if mobile else [1280,800]}
            try:
                page.goto(f'{origin}/{variant}/vehicle-practice.html?vehicle=helicopter',wait_until='domcontentloaded')
                page.wait_for_function("window.draws>0 && document.querySelector('#status').textContent.includes('ready')",timeout=30000)
                page.locator('#start').click()
                page.locator('#view').focus()
                if mobile:
                    # Use simultaneous actual emulated touch: power, then roll.
                    session=ctx.new_cdp_session(page)
                    def center(selector):
                        box=page.locator(selector).bounding_box();assert box
                        pt={'x':box['x']+box['width']/2,'y':box['y']+box['height']/2};assert 0<=pt['x']<390 and 0<=pt['y']<844,(selector,pt);return pt
                    page.locator('#controls').scroll_into_view_if_needed()
                    power=center('[data-key="KeyR"]');roll=center('[data-key="KeyD"]')
                    session.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[dict(power,id=1),dict(roll,id=2)]})
                else:
                    page.keyboard.down('r');page.keyboard.down('d');page.keyboard.down('w')
                try:
                    page.wait_for_function("parseInt(document.querySelector('#second').textContent)>0 && Number(document.querySelector('#view').dataset.ticks)>0",timeout=30000)
                    row['lift_ui']=page.locator('#second').inner_text()
                    row['ticks_at_lift']=page.locator('#view').get_attribute('data-ticks')
                finally:
                    if mobile:session.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
                    else:
                        for k in ['r','d','w']:page.keyboard.up(k)
                page.locator('#pause').click()
                tick=page.locator('#view').get_attribute('data-ticks')
                page.wait_for_timeout(350);assert page.locator('#view').get_attribute('data-ticks')==tick
                row['pause_tick']=tick
                page.locator('#view').scroll_into_view_if_needed()
                page.screenshot(path=str(out/f'{variant}-{profile}.png'),animations='disabled')
                bounds=page.evaluate('window.bounds')
                if variant=='candidate':
                    assert bounds and any(0<x['f']<1 for x in bounds),bounds[-10:]
                    assert min(x['c'] for x in bounds)>=-1e-8
                    row['limited_samples']=sum(0<x['f']<1 for x in bounds)
                    row['min_support_m']=min(x['c'] for x in bounds)
                    if mobile: assert all(x['phase']=='0' for x in bounds if x['phase'] is not None)
                samples=page.evaluate('window.frames')
                if samples:
                    a=sorted(samples);row['raf_ms']={k:a[min(len(a)-1,int((len(a)-1)*v))] for k,v in [('p50',.5),('p95',.95),('p99',.99)]};row['raf_samples']=len(a)
                row['draws']=page.evaluate('window.draws')
                row['renderer']=page.evaluate("(()=>{const g=window.gl,e=g.getExtension('WEBGL_debug_renderer_info');return e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER)})()")
                # Require actual context loss, event-driven recovery, new draw calls,
                # paused evidence retention, and explicit resume. Report failure honestly.
                page.evaluate("window.lose=window.gl.getExtension('WEBGL_lose_context'); if(!window.lose)throw Error('loss extension unavailable'); window.lose.loseContext()")
                page.wait_for_function("document.querySelector('#status').textContent.includes('interrupted')",timeout=15000)
                before=page.evaluate('window.draws')
                page.evaluate('window.lose.restoreContext()')
                page.wait_for_function("document.querySelector('#status').textContent.includes('ready')",timeout=15000)
                page.wait_for_function("n=>window.draws>n",arg=before,timeout=15000)
                assert page.locator('#view').get_attribute('data-ticks')==tick
                assert page.locator('#pause').inner_text()=='Resume'
                page.locator('#pause').click()
                page.wait_for_function("n=>Number(document.querySelector('#view').dataset.ticks)>n",arg=int(tick),timeout=10000)
                row['context_recovery']='passed'
                assert not errors,errors
                row['status']='pass'
            except Exception as e:
                row['status']='fail';row['error']=str(e);row['errors']=errors
                try:row['ui']=page.locator('#status').inner_text()+' / '+page.locator('#second').inner_text();page.screenshot(path=str(out/f'{variant}-{profile}-failed.png'))
                except:pass
            finally:
                rows.append(row);print(json.dumps(row),flush=True);ctx.close()
    browser.close()
server.shutdown()
for f in out.glob('*.png'):
    print(f.name,hashlib.sha256(f.read_bytes()).hexdigest())
(out/'result.json').write_text(json.dumps(rows,indent=2))
assert all(x['status']=='pass' for x in rows)
