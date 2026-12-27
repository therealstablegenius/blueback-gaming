"""Local fixtures only. Run from parent of baseline/candidate folders."""
import json, os, threading, sys
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path.cwd()
out=root/'evidence';out.mkdir(exist_ok=True)
servers={}
for v in ['baseline','candidate']:
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root/v/'axiom0-casino/floor')))
    threading.Thread(target=server.serve_forever,daemon=True).start();servers[v]=server
results=[]
def hold(page,ctx,key,selector,mobile,ms):
    if mobile:
        b=page.locator(selector);b.scroll_into_view_if_needed();r=b.bounding_box()
        cdp=ctx.new_cdp_session(page);cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':r['x']+r['width']/2,'y':r['y']+r['height']/2}]})
    else:
        page.locator('#scene' if selector.startswith('[data-key') and 'yard-clearance' in page.url else '#view').focus()
        page.keyboard.down(key)
    page.wait_for_timeout(ms)
    if mobile:cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    else:page.keyboard.up(key)
def timing(page,canvas):
    frames=page.evaluate("""()=>new Promise(resolve=>{let a=[],prev=performance.now(),start=prev;function f(n){a.push(n-prev);prev=n;if(n-start<1800)requestAnimationFrame(f);else resolve(a.slice(1));}requestAnimationFrame(f)})""")
    render=page.locator(canvas).evaluate("""c=>{let gl=c.getContext('webgl2'),e=gl.getExtension('WEBGL_debug_renderer_info');return e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)}""")
    return {'frames':len(frames),'rAFms':{k:round(sorted(frames)[int((len(frames)-1)*v)],2) for k,v in [('p50',.5),('p95',.95),('p99',.99)]},'renderer':render}
with sync_playwright() as p:
    exe=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium')
    args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']
    b=p.chromium.launch(executable_path=exe,args=args,headless=True)
    for v in ['baseline','candidate']:
      for mobile in [False,True]:
        profile='mobile' if mobile else 'desktop';context=b.new_context(viewport={'width':390 if mobile else 1280,'height':844 if mobile else 800},device_scale_factor=1,is_mobile=mobile,has_touch=mobile,reduced_motion='reduce' if mobile else 'no-preference',accept_downloads=True)
        page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        result={'variant':v,'profile':profile,'browser':b.version}
        try:
          path='vehicle-practice.html?vehicle=triples' if v=='baseline' else 'yard-clearance.html'
          page.goto(f'http://127.0.0.1:{servers[v].server_port}/{path}',wait_until='domcontentloaded')
          page.wait_for_function("document.querySelector('%s').textContent==='3D renderer ready'"%('#status' if v=='baseline' else '#graphics'),timeout=20000)
          page.evaluate('scrollTo(0,0)');page.screenshot(path=str(out/f'{v}-{profile}-initial.png'))
          page.locator('#start').click()
          hold(page,context,'KeyW','[data-key=KeyW]',mobile,1700)
          result.update(timing(page,'#view' if v=='baseline' else '#scene'))
          if v=='baseline':
            result['speed']=page.locator('#speed').inner_text();page.locator('#pause').click();result['moved']=int(page.locator('#fourth').inner_text().split()[0])>0
          else:
            result['speed']=page.locator('#speed').inner_text();result['moved']=float(result['speed'].split()[0])>0
            page.locator('#pause').click();tick=page.locator('#tick').inner_text();page.wait_for_timeout(250);result['pauseFreezes']=tick==page.locator('#tick').inner_text()
            page.locator('#reset').click();page.locator('#scenario').select_option('obstructed');page.locator('#start').click()
            hold(page,context,'KeyW','[data-key=KeyW]',mobile,4000)
            page.wait_for_function("document.querySelector('#scene').dataset.state==='CONTACT'",timeout=7000)
            result['contact']=page.locator('#status').inner_text();result['ticks']=page.locator('#tick').inner_text();result['drawCalls']=page.locator('#scene').get_attribute('data-draw-calls');result['triangles']=page.locator('#scene').get_attribute('data-triangles')
            page.evaluate('scrollTo(0,0)');page.screenshot(path=str(out/f'{v}-{profile}-contact.png'))
            with page.expect_download() as dl:page.locator('#export').click()
            payload=json.loads(Path(dl.value.path()).read_text());result['localExport']=payload['trainingOnly'] and payload['status']=='CONTACT' and payload['hit']['part']==0
            page.locator('#reset').click();page.locator('#scenario').select_option('clear')
            if not mobile:
              page.locator('#start').click();page.locator('[data-key=KeyW]').focus();page.keyboard.down('Space');page.wait_for_timeout(700);page.keyboard.up('Space')
              result['focusedButtonMoved']=float(page.locator('#speed').inner_text().split()[0])>0
              page.evaluate("window.loss=document.querySelector('#scene').getContext('webgl2').getExtension('WEBGL_lose_context');window.loss.loseContext()")
              page.wait_for_function("document.querySelector('#graphics').textContent==='Graphics interrupted'",timeout=7000)
              page.evaluate('window.loss.restoreContext()')
              page.wait_for_function("document.querySelector('#graphics').textContent==='3D renderer ready'",timeout=20000)
              result['restoredPaused']=page.locator('#pause').inner_text()=='Resume'
            result['reducedMotion']=page.evaluate("matchMedia('(prefers-reduced-motion: reduce)').matches")
            result['noHorizontalOverflow']=page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
          result['errors']=errors
        except Exception as e:result['failure']=str(e);result['errors']=errors
        print(json.dumps(result),flush=True);results.append(result);context.close()
    # Actual browser with WebGL disabled: text stays usable, no fake exercise.
    ctx=b.new_context(viewport={'width':390,'height':844})
    page=ctx.new_page();page.add_init_script("const orig=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return /^webgl/.test(t)?null:orig.call(this,t,...a)}")
    page.goto(f"http://127.0.0.1:{servers['candidate'].server_port}/yard-clearance.html",wait_until='domcontentloaded')
    page.wait_for_function("document.querySelector('#graphics').textContent.includes('unavailable')")
    result={'variant':'candidate','profile':'no-WebGL','startDisabled':page.locator('#start').is_disabled(),'text':page.locator('#status').inner_text()}
    page.screenshot(path=str(out/'candidate-no-webgl.png'));results.append(result);print(json.dumps(result),flush=True);ctx.close();b.close()
(out/'report.json').write_text(json.dumps(results,indent=2))
assert all('failure' not in r and not r.get('errors') for r in results)
assert all(r.get('moved') for r in results[:4])
assert all(r['pauseFreezes'] and r['localExport'] and r['noHorizontalOverflow'] for r in results if 'contact' in r)
assert results[2]['restoredPaused'] and results[2]['focusedButtonMoved'] and results[-1]['startDisabled']
