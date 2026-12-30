# Read-only, local-only candidate lab. Run once for baseline and candidate at each viewport.
import json, sys, threading, pathlib, functools, http.server
from playwright.sync_api import sync_playwright
base=pathlib.Path(__file__).resolve().parent.parent
out=pathlib.Path(sys.argv[1]).resolve(); out.mkdir(parents=True,exist_ok=True)
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=base))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
results=[]
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,args=['--disable-dev-shm-usage','--no-sandbox'])
    for name,w,h,mobile in [('desktop',1280,800,False),('touch',390,844,True)]:
        for model in ['analytic','sgp4']:
            context=browser.new_context(viewport={'width':w,'height':h},has_touch=mobile,is_mobile=mobile,device_scale_factor=1)
            page=context.new_page(); errors=[]; bad=[]; external=[]
            page.on('pageerror',lambda err:errors.append(str(err)))
            page.on('response',lambda res:bad.append([res.status,res.url]) if res.status>=400 else None)
            def gate(route):
                if not route.request.url.startswith(url):
                    external.append(route.request.url);route.abort()
                else:route.continue_()
            page.route('**/*',gate)
            page.goto(url+'?model='+model,wait_until='networkidle')
            page.wait_for_function('!!window.educationalLab')
            act=lambda id:page.locator('#'+id).tap() if mobile else page.locator('#'+id).click()
            act('next'); act('next'); assert page.evaluate('educationalLab.read().sec')==1200
            state=page.evaluate('educationalLab.read()')
            assert state['model']==model and state['id']=='low'
            page.screenshot(path=str(out/f'{name}-{model}-low.png'),full_page=True)
            page.locator('#preset').select_option('high')
            assert page.evaluate('educationalLab.read().sec')==1200
            state2=page.evaluate('educationalLab.read()')
            page.screenshot(path=str(out/f'{name}-{model}-high.png'),full_page=True)
            b=page.evaluate('educationalLab.benchmark(1000)')
            assert b['samples']==1000 and b['ms']>=0
            act('reset'); assert page.evaluate('educationalLab.read().sec')==0
            act('sgp4' if model=='analytic' else 'analytic')
            assert page.evaluate('educationalLab.read().model')!=model
            assert page.locator('#status').inner_text().endswith('educational only')
            assert not(errors or bad or external),(errors,bad,external)
            results.append({'viewport':name,'startingModel':model,'low':state,'high':state2,'benchmark':b,'errors':errors,'httpErrors':bad,'external':external})
            context.close()
    browser.close()
for name in ['desktop','touch']:
    a,b=[r for r in results if r['viewport']==name]
    for field in ['low','high']:
        for prop in ['projection','basis','scale','sec','differenceM']:
            assert a[field][prop]==b[field][prop],(name,field,prop)
        assert a[field]['position']!=b[field]['position']
        u,v=a[field]['basis']
        assert abs(sum(x*x for x in u)-1)<1e-12 and abs(sum(x*x for x in v)-1)<1e-12
        assert abs(sum(x*y for x,y in zip(u,v)))<1e-12
(out/'browser.json').write_text(json.dumps(results,indent=2)+'\n')
print('4/4 local-only paired Playwright workflows; desktop and touch, 8 screenshots')
server.shutdown()
