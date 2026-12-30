"""Paired local, network-blocked test of exact staged source trees (not full deployment).
Run: CHROMIUM_EXECUTABLE=/path/to/chromium python tug-immersion-browser.py STAGING_ROOT
where STAGING_ROOT contains parent/ and candidate/ exact module dependency closures.
"""
import functools, http.server, json, os, pathlib, platform, sys, threading
from playwright.sync_api import sync_playwright
root=pathlib.Path(sys.argv[1]).resolve(); evidence=root/'browser-evidence'; evidence.mkdir(exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{server.server_port}'
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
    for prof,view in [('desktop',dict(viewport={'width':1280,'height':800},device_scale_factor=1)),('mobile-reduced-motion',dict(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True,reduced_motion='reduce'))]:
      for variant in ['parent','candidate']:
        context=browser.new_context(**view,accept_downloads=True)
        external=[]; errors=[]
        def route(r):
            if r.request.url.startswith(origin+'/'): r.continue_()
            else: external.append(r.request.url);r.abort()
        context.route('**/*',route)
        page=context.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(f'{origin}/{variant}/axiom0-casino/floor/practice3d.html?lab=tugboat',wait_until='domcontentloaded')
        page.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace ready' && document.querySelector('#count').textContent==='0 / 3'")
        canvas=page.locator('#view')
        info=page.evaluate("""() => {const c=document.querySelector('#view'),g=c.getContext('webgl2'),e=g.getExtension('WEBGL_debug_renderer_info');return {width:c.width,height:c.height,renderer:e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):'unavailable',reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,overflow:document.documentElement.scrollWidth>innerWidth}}""")
        page.locator('#focus').click()
        page.wait_for_timeout(150)
        canvas.screenshot(path=str(evidence/f'{prof}-{variant}-tug.png'))
        raf=page.evaluate("""() => new Promise(resolve=>{let t=[],last;function step(now){if(last!==undefined)t.push(now-last);last=now;if(t.length===30){t.sort((a,b)=>a-b);resolve([0.5,.95,.99].map(q=>+t[Math.ceil(q*t.length)-1].toFixed(2)))}else requestAnimationFrame(step)}requestAnimationFrame(step)})""")
        for direction,n in [('north',13),('right',6)]:
          btn=page.locator(f'[data-move="{direction}"]')
          for _ in range(n):
            if prof=='desktop': btn.press('Enter')
            else: btn.tap(timeout=7000)
        if prof=='desktop':page.locator('#action').press('Enter')
        else:page.locator('#action').tap()
        page.wait_for_function("document.querySelector('#count').textContent==='1 / 3'")
        with page.expect_download() as d:
            page.locator('#export').click()
        receipt=json.loads(pathlib.Path(d.value.path()).read_text())
        assert receipt['trainingOnly'] and receipt['lab']=='tugboat'
        run=receipt['run']; assert run['step']==1 and run['collisions']==0
        assert run['distance']>=10 and run['distance']<12,run['distance']
        # Existing rendering loss behavior remains fail-closed; reload is not in-place recovery.
        page.evaluate("() => document.querySelector('#view').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()")
        page.wait_for_function("document.querySelector('#graphics').textContent.includes('interrupted')")
        assert page.locator('#action').is_disabled() and page.locator('[data-move="north"]').is_disabled()
        page.reload(wait_until='domcontentloaded')
        page.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace ready' && document.querySelector('#count').textContent==='0 / 3'")
        assert not errors and not external,(errors,external)
        print(json.dumps(dict(profile=prof,variant=variant,browser=browser.version,os=platform.platform(),viewport=view['viewport'],dpr=1,render=info,rafMsP50P95P99=raf,samples=30,checkpoint=run['step'],contacts=run['collisions'],distance=run['distance'],export=True,contextLossHold=True,reloadFresh=True,errors=errors,external=external)),flush=True)
        context.close()
    browser.close()
server.shutdown()
