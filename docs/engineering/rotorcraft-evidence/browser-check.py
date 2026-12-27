import json, threading, os, time, statistics
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from playwright.sync_api import sync_playwright
from pathlib import Path
root=Path.cwd()
servers=[]
for variant in ['baseline','candidate']:
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root/variant/'axiom0-casino/floor')))
    threading.Thread(target=server.serve_forever,daemon=True).start();servers.append(server)
results=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],headless=True)
    for variant,server in zip(['baseline','candidate'],servers):
      for mobile in [False,True]:
        ctx=b.new_context(viewport={'width':390 if mobile else 1280,'height':844 if mobile else 800},device_scale_factor=1,is_mobile=mobile,has_touch=mobile,reduced_motion='reduce' if mobile else 'no-preference')
        page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        info={'variant':variant,'mobileEmulation':mobile}
        try:
          page.goto(f'http://127.0.0.1:{server.server_port}/vehicle-practice.html?vehicle=helicopter',wait_until='domcontentloaded')
          page.wait_for_function("document.querySelector('#status').textContent==='3D renderer ready'",timeout=15000)
          page.wait_for_timeout(300)
          page.locator('#start').click()
          ctrl=page.locator('[data-key=KeyR]');ctrl.scroll_into_view_if_needed()
          rect=ctrl.bounding_box()
          if mobile:
            cdp=ctx.new_cdp_session(page); cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':rect['x']+rect['width']/2,'y':rect['y']+rect['height']/2}]})
          else:
            page.locator('#view').focus();page.keyboard.down('KeyR')
          page.wait_for_timeout(4200)
          if mobile: cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
          else: page.keyboard.up('KeyR')
          info['altitude']=page.locator('#second').inner_text()
          info['altitudePositive']=int(info['altitude'].split()[0])>0
          frames=page.evaluate("""() => new Promise(resolve=>{let t=[],prev=performance.now(),start=prev;function f(n){t.push(n-prev);prev=n;if(n-start<1500)requestAnimationFrame(f);else resolve(t.slice(1));}requestAnimationFrame(f)})""")
          info['frameMs']={k:round(sorted(frames)[min(len(frames)-1,int((len(frames)-1)*v))],2) for k,v in [('p50',.5),('p95',.95),('p99',.99)]}
          info['frames']=len(frames)
          info['renderer']=page.evaluate("""()=>{const c=document.querySelector('canvas'),gl=c.getContext('webgl2'),e=gl.getExtension('WEBGL_debug_renderer_info');return e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)}""")
          page.locator('#pause').click()
          info['dataset']=page.locator('#view').evaluate('(e)=>({...e.dataset})')
          page.evaluate('scrollTo(0,0)');page.screenshot(path=str(root/f'{variant}-{"mobile" if mobile else "desktop"}.png'))
          if variant=='candidate':
            ticks=page.locator('#view').get_attribute('data-ticks');page.wait_for_timeout(350);info['pauseFreezes']=ticks==page.locator('#view').get_attribute('data-ticks')
            info['reducedMotion']=not mobile or info['dataset']['rotorPhase']=='0'
            page.locator('#reset').click();page.locator('#rotor-scenario').select_option('reduced-lift');info['faultSelected']=page.locator('#view').get_attribute('data-scenario')=='reduced-lift'
            if not mobile:
              page.locator('#start').click();page.locator('[data-key=KeyR]').focus();page.keyboard.down('Space');page.wait_for_timeout(800);page.keyboard.up('Space');page.locator('#pause').click();info['keyboardButtonCollective']=page.locator('#third').inner_text();
              page.evaluate("window.__loss=document.querySelector('canvas').getContext('webgl2').getExtension('WEBGL_lose_context');window.__loss.loseContext()");page.wait_for_function("document.querySelector('#status').textContent.includes('interrupted')",timeout=5000);page.evaluate('window.__loss.restoreContext()');page.wait_for_function("document.querySelector('#status').textContent==='3D renderer ready'",timeout=15000);info['contextRestoredPaused']=page.locator('#pause').inner_text()=='Resume'
              with page.expect_download() as download:page.locator('#export').click()
              dl=download.value;payload=json.loads(Path(dl.path()).read_text());info['localExport']=payload.get('trainingOnly') is True and payload.get('mode')=='helicopter' and payload['state']['scenario']=='reduced-lift'
            if not mobile:
              modes={}
              for mode in ['single','doubles','triples','aircraft']:
                page.locator('#vehicle').select_option(mode);page.locator('#start').click();page.locator('#view').focus();page.keyboard.down('KeyW');page.wait_for_timeout(450);page.keyboard.up('KeyW');page.locator('#pause').click();modes[mode]={'speed':page.locator('#speed').inner_text(),'rotorHidden':page.locator('#rotor-scenario-label').is_hidden()}
              info['otherModes']=modes
          info['errors']=errors
        except Exception as e:info['failure']=str(e);info['errors']=errors
        results.append(info);print(json.dumps(info),flush=True);ctx.close()
    b.close()
Path('browser-results.json').write_text(json.dumps(results,indent=2))
assert len(results)==4
for item in results:
    assert not item.get('failure'),item
    assert not item.get('errors'),item
    assert item['altitudePositive'],item
    if item['variant']=='candidate':
        assert item['pauseFreezes'] and item['faultSelected'] and item['reducedMotion'],item
        if not item['mobileEmulation']:
            assert int(item['keyboardButtonCollective'].rstrip('%'))>46,item
            assert item['contextRestoredPaused'] and item['localExport'],item
            assert all(m['rotorHidden'] and int(m['speed'])>0 for m in item['otherModes'].values()),item
