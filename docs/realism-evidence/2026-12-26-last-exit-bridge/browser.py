import contextlib, functools, http.server, json, os, pathlib, threading, time
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path.cwd()
OUT=ROOT/'evidence'
EXEC=os.environ.get('CHROMIUM','/usr/bin/chromium')
class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
    def end_headers(self):
        self.send_header('Content-Security-Policy',"default-src 'self'; script-src 'self' 'wasm-unsafe-eval' https://unpkg.com; style-src 'self'; img-src 'self' data: blob:; media-src 'self' blob: https:; connect-src 'self' https: blob:; base-uri 'none'; form-action 'none'; object-src 'none'; frame-ancestors 'none'")
        super().end_headers()
handler=functools.partial(Handler,directory=str(ROOT))
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),handler)
threading.Thread(target=srv.serve_forever,daemon=True).start()
results=[]
with sync_playwright() as p:
  for version in ['baseline','candidate']:
    for mobile in [False,True]:
      name=f"{version}-{'touch' if mobile else 'desktop'}"
      r={'name':name,'passed':False,'errors':[]}
      results.append(r)
      browser=None
      try:
        browser=p.chromium.launch(executable_path=EXEC,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-timer-throttling'])
        context=browser.new_context(viewport={'width':390,'height':844} if mobile else {'width':960,'height':600},device_scale_factor=1,is_mobile=mobile,has_touch=mobile,reduced_motion='reduce')
        page=context.new_page();page.set_default_timeout(12000)
        page.on('pageerror',lambda e:r['errors'].append(str(e)))
        page.on('response',lambda a: r['errors'].append(f'HTTP {a.status} {a.url}') if a.status>=400 and 'favicon' not in a.url else None)
        page.add_init_script("""(()=>{let seed=20;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);let pending=[],t;window.requestAnimationFrame=fn=>(pending.push(fn),pending.length);window.__ticks=(n,dt=50)=>{for(let i=0;i<n;i++){t=(t===undefined?performance.now():t)+dt;const q=pending;pending=[];q.forEach(f=>f(t));}};window.__resetTick=()=>{t=performance.now()};})();""")
        path=f'/{version}/axiom0-casino/floor/gate70.html?touch={1 if mobile else 0}'
        page.goto(f'http://127.0.0.1:{srv.server_port}{path}',wait_until='domcontentloaded')
        page.wait_for_function('window.GATE70 && document.querySelectorAll("#g-list button").length===9')
        page.evaluate('window.__ticks(1)')
        page.locator('#g-list button').first.click()
        page.locator('#c-go').click()
        page.wait_for_function('GATE70.phase==="drive"')
        page.evaluate('window.__resetTick();window.__ticks(1)')
        initial=page.evaluate('({s:GATE70.g.p.s,d:GATE70.g.p.d,v:GATE70.g.p.v})')
        if mobile:
          cdp=context.new_cdp_session(page)
          def hold(selector,n):
            b=page.locator(selector).bounding_box(); x=b['x']+b['width']/2;y=b['y']+b['height']/2
            cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
            page.evaluate(f'window.__ticks({n})')
            cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
          assert page.locator('#g-touch').is_visible()
          hold('[data-k=gas]',4);hold('[data-k=right]',4)
        else:
          page.keyboard.down('w');page.evaluate('window.__ticks(4)');page.keyboard.up('w')
          page.keyboard.down('d');page.evaluate('window.__ticks(4)');page.keyboard.up('d')
        moved=page.evaluate('({s:GATE70.g.p.s,d:GATE70.g.p.d,v:GATE70.g.p.v})')
        assert moved['s']>initial['s'] and moved['d']>initial['d'],(initial,moved)
        r.update(initial=initial,moved=moved)
        # Existing module debug API: deterministic identical camera placement, paused.
        # Change only local simulation state, not served production code. Not a mission completion.
        page.keyboard.press('p')
        page.evaluate("""()=>{GATE70.g.p.s=660;GATE70.g.p.d=-1.75;GATE70.g.p.v=24;window.__ticks(22)}""")
        # pause dialog intentionally kept for real input check, then take scene capture with
        # its visible UI hidden only via Playwright screenshot stylesheet.
        r['captureState']=page.evaluate('({s:GATE70.g.p.s,d:GATE70.g.p.d,v:GATE70.g.p.v,phase:GATE70.phase,K:GATE70.K})')
        page.locator('#stage canvas').screenshot(path=str(OUT/f'{name}.png'),timeout=25000,style='#g-card,#g-menu,#g-hud,#g-vig,#g-dark { visibility:hidden !important; }')
        page.keyboard.press('p')
        page.evaluate('window.__ticks(2)')
        assert page.evaluate('GATE70.g.p.s')>660
        # Return to existing menu API (no prediction/production change).
        page.evaluate('GATE70.toMenu()')
        assert page.locator('#g-menu').is_visible()
        assert not r['errors'],r['errors']
        r['passed']=True
      except Exception as ex:
        r['failure']=repr(ex)
      finally:
        print(json.dumps(r),flush=True)
        (OUT/'browser-results.json').write_text(json.dumps(results,indent=2))
        if browser: 
          try: browser.close()
          except: pass
srv.shutdown()
