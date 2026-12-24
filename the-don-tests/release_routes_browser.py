"""Inspect release aliases, HTML MIME and CSP; verify all four pages initialize under production-like headers."""
import os,json
from playwright.sync_api import sync_playwright
BASE=os.getenv('THE_DON_BASE_URL','http://127.0.0.1:8784/the-don/index.html').rsplit('/',1)[0]
with sync_playwright() as p:
 b=p.chromium.launch(**({'executable_path':os.environ['CHROMIUM_EXECUTABLE']} if 'CHROMIUM_EXECUTABLE' in os.environ else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 pg=b.new_page(viewport={'width':1366,'height':768});errors=[];csp=[];pg.on('pageerror',lambda e:errors.append(str(e)));pg.on('console',lambda m:csp.append(m.text) if 'violates the following Content Security Policy' in m.text else None)
 for path in ['','index.html','mobility.html','skyshield.html','garden.html']:
  r=pg.goto(BASE+'/'+path,wait_until='domcontentloaded')
  assert r.status==200 and 'text/html' in r.headers['content-type']
  assert r.headers.get('x-frame-options')==('SAMEORIGIN' if path=='mobility.html' else 'DENY')
  pg.wait_for_function("()=>(document.body.dataset.ready==='true')",timeout=40000)
  assert not errors and not csp,(errors,csp)
  print(json.dumps({'page':pg.url,'http':r.status,'type':r.headers['content-type'],'csp_errors':csp,'ready':True}),flush=True)
 pg.goto(BASE+'/index.html');pg.wait_for_function("()=>(document.body.dataset.ready==='true')");pg.locator('#choose').click();assert pg.locator('#episode-grid button').count()==9
 b.close()
