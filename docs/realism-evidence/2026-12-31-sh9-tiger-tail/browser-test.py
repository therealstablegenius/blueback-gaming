from playwright.sync_api import sync_playwright
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import threading,json,time,os
ROOT=Path(__file__).resolve().parent
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
servers=[]
for variant in ['baseline','candidate']:
    s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/variant)))
    servers.append(s)
    threading.Thread(target=s.serve_forever,daemon=True).start()
results={}
with sync_playwright() as p:
    binary=os.environ.get('SH9_CHROMIUM') or p.chromium.executable_path
    browser=p.chromium.launch(executable_path=binary,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking'])
    for profile,view in [('desktop',{'width':1280,'height':800}),('touch',{'width':390,'height':844})]:
        results[profile]={}
        for index,variant in enumerate(['baseline','candidate']):
            context=browser.new_context(viewport=view,device_scale_factor=1,has_touch=profile=='touch',is_mobile=profile=='touch',reduced_motion='reduce' if profile=='touch' else 'no-preference')
            page=context.new_page()
            errors=[];requests=[];bad_http=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.on('request',lambda req:requests.append(req.url) if not req.url.startswith('http://127.0.0.1:') else None)
            page.on('response',lambda resp:bad_http.append([resp.status,resp.url]) if resp.status>=400 else None)
            origin=f'http://127.0.0.1:{servers[index].server_port}'
            page.goto(origin+'/fixture.html?mode=portrait')
            page.wait_for_function('window.ready?.webgl===true',timeout=30000)
            portrait=page.evaluate('fixture.render()')
            page.locator('canvas').screenshot(path=str(ROOT/'evidence'/f'{profile}-{variant}-portrait.png'))
            page.goto(origin+'/fixture.html?mode=fight')
            page.wait_for_function('window.ready?.webgl===true',timeout=30000)
            # Actual fight module with real keyboard or emulated touch input.
            if profile=='touch': page.locator('#right').tap()
            else: page.keyboard.press('ArrowRight')
            assert page.evaluate('fixture.render().status.lane')==2
            # Wait deterministic 60Hz ticks until first visible tiger approaches.
            page.evaluate('fixture.advance(106)')
            actual=page.evaluate('fixture.render()')
            page.locator('canvas').screenshot(path=str(ROOT/'evidence'/f'{profile}-{variant}-fight.png'))
            if profile=='touch': page.locator('#action').tap()
            else: page.keyboard.press('Space')
            action=page.evaluate('fixture.advance(35)')
            assert action['status']['progress']>0,(profile,variant,action)
            if profile=='touch': page.locator('#left').tap()
            else: page.keyboard.press('ArrowLeft')
            assert page.evaluate('fixture.render().status.lane')==1
            pre=page.evaluate('fixture.render()')
            page.evaluate('fixture.lose()');page.wait_for_timeout(350)
            page.evaluate('fixture.restore()');page.wait_for_timeout(600)
            recovered=page.evaluate('fixture.render()')
            assert recovered['calls']>0 and recovered['status']==pre['status']
            assert not errors and not requests and not bad_http,(errors,requests,bad_http)
            results[profile][variant]={'portrait':portrait,'fight':actual,'action':action,'preRecovery':pre,'recovered':recovered,'pageErrors':errors,'externalRequests':requests,'httpErrors':bad_http}
            context.close()
        a,b=results[profile]['baseline'],results[profile]['candidate']
        for stage in ['fight','action','preRecovery','recovered']: assert a[stage]['status']==b[stage]['status'],(profile,stage)
        assert b['portrait']['triangles']-a['portrait']['triangles']==144
        assert b['portrait']['calls']==a['portrait']['calls']==7
    results['browserVersion']=browser.version
    browser.close()
for server in servers:server.shutdown()
(ROOT/'browser-results.json').write_text(json.dumps(results,indent=2))
print(json.dumps(results,indent=2))
