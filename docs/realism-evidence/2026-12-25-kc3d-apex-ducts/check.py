"""Offline paired desktop/emulated touch fixture using exact source modules.
Run python evidence/check.py from the directory containing base/ and candidate/.
"""
import json, os, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/evidence/scene.html'
out=[]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
    for label,opts,tier in [('desktop',dict(viewport={'width':1280,'height':720},device_scale_factor=1),'high'),('touch',dict(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True),'low')]:
        for side in ['base','candidate']:
            page=browser.new_page(**opts);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
            # No external requests in scope.
            page.route('**/*',lambda route:route.continue_() if route.request.url.startswith('http://127.0.0.1:') else route.abort())
            page.goto(url+f'?side={side}&tier={tier}');page.wait_for_function('!!window.fixture',timeout=20000)
            start=page.evaluate('fixture.snapshot()')
            page.screenshot(path=f'evidence/{label}-{side}-close.png')
            def press(k, key, n):
                if label=='desktop':
                    page.keyboard.down(key);r=page.evaluate(f'fixture.step({n})');page.keyboard.up(key)
                else:
                    loc=page.locator('#'+k);box=loc.bounding_box();x=box['x']+box['width']/2;y=box['y']+box['height']/2
                    client=page.context.new_cdp_session(page)
                    client.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
                    r=page.evaluate(f'fixture.step({n})')
                    client.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
                    client.detach()
                assert k in r['held'],r
                assert page.evaluate('fixture.snapshot().held')==[]
                return r
            lift=press('up','Space',120);assert lift['y']>10 and not lift['landed'],lift
            fwd=press('ahead','KeyW',150);assert fwd['z']>15 and fwd['speed']>10,fwd
            page.locator('#cam').click();page.screenshot(path=f'evidence/{label}-{side}-flight.png')
            land=press('down','KeyC',720);assert land['landed'] and land['y']==0,land
            assert not errors,errors
            out.append(dict(profile=label,side=side,start=start,lift=lift,forward=fwd,land=land,pageErrors=errors))
            page.close()
    browser.close()
server.shutdown()
for i in [0,2]:
    for phase in ['start','lift','forward','land']:
        a,b=out[i][phase],out[i+1][phase]
        assert {k:v for k,v in a.items() if k!='info'}=={k:v for k,v in b.items() if k!='info'},(a,b)
Path('evidence/browser-results.json').write_text(json.dumps(out,indent=2)+'\n')
print(json.dumps(out))
