"""Unexecuted gate for a real browser and local school preview only.
Run with BASELINE_PREVIEW=/.../dist-school-preview CHROMIUM_EXECUTABLE=/.../chromium.
A non-persisted native return is not a pass, even if the page looks correct.
"""
import json, os, threading
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
from playwright.sync_api import sync_playwright

out=Path(__file__).parent
class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path == '/cache-probe.html':
            data=b'<!doctype html><html lang="en"><title>Local cache probe</title><p>Local navigation probe</p></html>'
            self.send_response(200)
            self.send_header('Content-Type','text/html')
            self.send_header('Content-Length',str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return
        self.path=self.path.replace('/simulation-lab/','/casino-floor/',1)
        super().do_GET()
    def log_message(self,*args): pass
def serve(folder):
    s=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=folder))
    threading.Thread(target=s.serve_forever,daemon=True).start()
    return f'http://127.0.0.1:{s.server_port}'
base=serve(os.environ['BASELINE_PREVIEW'])
cand=serve('dist-school-preview')
results=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),
       ignore_default_args=['--disable-back-forward-cache'],
       args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for mode,w,h,reduce in [('desktop',1280,800,'no-preference'),('mobile-reduced',390,844,'reduce')]:
        for variant,origin in [('baseline',base),('candidate',cand)]:
            ctx=browser.new_context(viewport={'width':w,'height':h},device_scale_factor=1,
                   has_touch=mode!='desktop',is_mobile=mode!='desktop',reduced_motion=reduce)
            page=ctx.new_page()
            errors=[];external=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.on('request',lambda req:external.append(req.url) if not req.url.startswith(origin+'/') else None)
            page.add_init_script("""window.cacheReturn=null; window.addEventListener('pageshow',event=>{window.cacheReturn=event.persisted;});""")
            page.goto(origin+'/simulation-lab/atc-crossing.html')
            page.wait_for_function("document.querySelector('#graphics').textContent.includes('ready')")
            action=lambda id:page.locator('#'+id).tap() if mode!='desktop' else page.locator('#'+id).click()
            if mode=='desktop':
                page.locator('#view').focus()
                page.keyboard.press('a');page.keyboard.press('d')
            else:
                action('amber-request');action('azure-request')
            for _ in range(5):action('step')
            canvas=page.locator('#view')
            snapshot=lambda:canvas.evaluate("(el)=>({tick:el.dataset.tick,owner:el.dataset.owner,amber:el.dataset.amber,azure:el.dataset.azure})")
            before=snapshot()
            assert before['tick']=='60' and before['owner']=='amber'
            page.screenshot(path=out/(mode+'-'+variant+'-before.png'))
            page.evaluate('window.cacheReturn = null')
            page.goto(origin+'/cache-probe.html')
            page.go_back(wait_until='commit')
            page.wait_for_function("document.querySelector('#view')?.dataset.tick !== undefined")
            # The ready DOM can also appear after a cold reload. Check the real native event.
            page.wait_for_function("typeof window.cacheReturn === 'boolean'")
            persisted=page.evaluate('window.cacheReturn === true')
            after=snapshot()
            page.screenshot(path=out/(mode+'-'+variant+'-returned.png'))
            record={'mode':mode,'variant':variant,'resolution':[w,h],'nativePersisted':persisted,
                    'before':before,'after':after,'errors':errors,'external':external,
                    'method':'Chromium SwiftShader; emulated devices, not hardware'}
            if persisted and not page.locator('#step').is_disabled():
                action('step')
                record['afterStep']=snapshot()
                page.screenshot(path=out/(mode+'-'+variant+'-stepped.png'))
            results.append(record)
            (out/'browser-results.json').write_text(json.dumps(results,indent=2))
            if variant=='candidate':
                assert persisted, 'Browser did not use BFCache; native restore gate UNVERIFIED'
                assert before==after and record.get('afterStep',{}).get('tick')=='72'
                assert record['afterStep']['owner']=='amber'
                assert page.locator('#run').inner_text()=='Start'
                if mode!='desktop':assert page.locator('#run').is_disabled()
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                assert not errors and not external, (errors,external)
            ctx.close()
    browser.close()
