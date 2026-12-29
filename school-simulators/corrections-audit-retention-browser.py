"""Exact parent/candidate differential, loopback only; synthetic click bursts stress the audit buffer."""
import json, os, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

OUT=Path('corrections-audit-evidence')
OUT.mkdir(exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        self.path=self.path.replace('/simulation-lab/', '/casino-floor/', 1)
        super().do_GET()
    def log_message(self,*args): pass

def serve(root):
    s=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=root))
    threading.Thread(target=s.serve_forever,daemon=True).start()
    return s,'http://127.0.0.1:'+str(s.server_port)

servers=[serve('corrections-audit-parent/dist-school-preview'),serve('dist-school-preview')]
results=[]
expected=['toReview','packetDocked','inspect','returnPacket','packetDocked','repair','toReview','packetDocked','inspect','sendSummary','summaryDocked','ack','record']
try:
    with sync_playwright() as w:
        browser=w.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE') or None,headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
        for mobile in (False,True):
            for index, (_,origin) in enumerate(servers):
                ctx=browser.new_context(viewport={'width':390 if mobile else 1280,'height':844 if mobile else 800},
                    is_mobile=mobile,has_touch=mobile,reduced_motion='reduce' if mobile else 'no-preference',accept_downloads=True)
                page=ctx.new_page();page.set_default_timeout(20000)
                errors=[];external=[]
                page.on('pageerror',lambda err:errors.append(str(err)))
                page.route('**/*',lambda route:route.continue_() if route.request.url.startswith(origin+'/') else (external.append(route.request.url),route.abort()))
                assert page.goto(origin+'/simulation-lab/').status==200
                page.get_by_text('Corrections accountability',exact=True).click()
                page.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace ready'")
                assert page.locator('#view').is_visible() and not page.locator('input[type=radio],[data-answer]').count()
                assert page.evaluate("document.querySelector('#view').getContext('webgl2')!==null")
                def press(selector):
                    el=page.locator(selector)
                    if mobile:el.tap()
                    else:el.focus();page.keyboard.press('Space')
                def mesh(x):
                    xy=page.locator('#view').evaluate("""async (c,x)=>{
                      const T=await import('./three.module.js'),w=c.clientWidth,h=c.clientHeight,k=Math.max(1,1.35/(w/h)),
                      cam=new T.PerspectiveCamera(41,w/h,.1,80);cam.position.set(0,4.35*k,7.4*k);
                      cam.lookAt(0,1.36,-.1);cam.updateMatrixWorld(true);
                      const p=new T.Vector3(x,1.55,.73).project(cam);return {x:(p.x+1)*w/2,y:(1-p.y)*h/2}
                    }""",x)
                    el=page.locator('#view')
                    if mobile:el.tap(position=xy)
                    else:el.click(position=xy)
                def wait(selector,text):
                    page.wait_for_function("([s,t])=>document.querySelector(s).textContent===t",arg=[selector,text])
                assert page.locator('#record').is_disabled() and page.locator('#export').is_disabled()
                mesh(-2.2)
                wait('#packet','IN TRANSIT')
                # 40 paired native DOM click events in one JS task (synthetic stress, not physical inputs).
                page.evaluate("""()=>{for(let i=0;i<40;i++){document.querySelector('#pause').click();document.querySelector('#resume').click()}}""")
                wait('#packet','Sealed request at review');mesh(0)
                wait('#review','INCOMPLETE · return for correction');assert page.locator('#sendSummary').is_disabled()
                mesh(0);wait('#packet','Sealed request at intake');press('#repair')
                mesh(-2.2);wait('#packet','Sealed request at review');mesh(0);wait('#review','VERIFIED · request remains private')
                mesh(0);wait('#summary','Summary at response');mesh(2.2);wait('#summary','RECEIPT ACKNOWLEDGED')
                press('#record')
                with page.expect_download() as download:press('#export')
                record=json.loads(Path(download.value.path()).read_text())
                assert record['fixedTicks']==480 and record['trainingOnly'] and record['synthetic'] and record['repaired']
                assert record['privateRecordRemainedAtReview'] and record['droppedEvents']==29 and len(record['events'])==64
                semantic=[e['action'] for e in record['events'] if e['action'] not in ('pause','resume')]
                assert (semantic==expected) == (index==1), (index,semantic)
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
                renderer=page.evaluate("""()=>{const gl=document.querySelector('#view').getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)}""")
                page.screenshot(path=OUT/f'{mobile}-{index}-verified.png',full_page=True)
                page.evaluate("document.querySelector('#view').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()")
                wait('#graphics','3D workspace unavailable');assert page.locator('#export').is_disabled()
                assert not errors and not external,(errors,external)
                row={'mobileEmulation':mobile,'candidate':bool(index),'browser':browser.version,'webglRenderer':renderer,'actualPointerAndAccessibleInputs':True,
                     'syntheticPauseResumePairs':40,'criticalTrace':semantic,'droppedEvents':record['droppedEvents'],'fixedTicks':record['fixedTicks'],
                     'contextLossFailClosed':True,'contextRestoration':'not implemented; reload required','errors':errors,'external':external}
                results.append(row);print(json.dumps(row),flush=True);ctx.close()
        browser.close()
finally:
    for server,_ in servers:server.shutdown()
    (OUT/'results.json').write_text(json.dumps(results,indent=2))
