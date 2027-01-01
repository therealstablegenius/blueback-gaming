"""Pair the real isolated game and identical static camera render from two pinned checkout roots.
Usage: BROWSER_PATH=/path/to/chromium python scream-industrial-pedestals-pair.py BASELINE_ROOT CANDIDATE_ROOT OUTPUT
Each root contains public/no-one-can-hear-you-scream. Only localhost is used.
"""
import os, sys, json, pathlib, threading, functools, http.server
from playwright.sync_api import sync_playwright
root=pathlib.Path(sys.argv[1]).resolve()
out=pathlib.Path(sys.argv[2]).resolve();out.mkdir(parents=True,exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
 def end_headers(self):
  self.send_header('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self'; object-src 'none'; frame-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
  super().end_headers()
def snap(page): return page.evaluate('bluebackDiagnostics()')
def start_chapter(page,n):
 page.locator('#explore').click()
 page.locator('#chapters button').nth(n-1).click()
 page.wait_for_function('(n)=>bluebackDiagnostics().chapter===n&&!bluebackDiagnostics().paused&&bluebackDiagnostics().frameCalls>0',arg=n,timeout=30000)
def press_hold(page,mobile,key,axis,target):
 if mobile:
  r=page.locator(f'[data-hold="{key}"]').bounding_box();assert r
  client=page.context.new_cdp_session(page)
  client.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':r['x']+r['width']/2,'y':r['y']+r['height']/2}]})
  release=lambda:client.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
 else:
  page.keyboard.down(key);release=lambda:page.keyboard.up(key)
 try:page.wait_for_function('(a)=>a[2]?bluebackDiagnostics().player[a[0]]>=a[1]:bluebackDiagnostics().player[a[0]]<=a[1]',arg=[axis,target,key=='d'],timeout=30000)
 finally:release()
 page.wait_for_timeout(100)
with sync_playwright() as p:
 results=[]
 game=root/'public/no-one-can-hear-you-scream'
 srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(game)))
 threading.Thread(target=srv.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{srv.server_port}/'
 try:
  for mobile,i in ((False,6),(True,8)):
   browser=p.chromium.launch(executable_path=os.environ.get('BROWSER_PATH'),headless=True,args=['--no-sandbox','--single-process','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--disable-gpu-sandbox','--no-first-run','--in-process-gpu','--no-zygote','--use-gl=angle'])
   context=browser.new_context(viewport={'width':390,'height':740} if mobile else {'width':900,'height':600},device_scale_factor=1,is_mobile=mobile,has_touch=mobile)
   page=context.new_page();errors=[];failures=[];external=[]
   page.on('pageerror',lambda e:errors.append(str(e)))
   page.on('response',lambda r: failures.append(r.url) if r.status>=400 and not r.url.endswith('favicon.ico') else None)
   def route(r):
    if r.request.url.startswith(url):r.continue_()
    else:external.append(r.request.url);r.abort()
   page.route('**/*',route)
   try:
    page.goto(url+f'?action=1&chapter={i-1}');page.wait_for_function('!!window.bluebackDiagnostics',timeout=30000)
    page.select_option('#quality','low' if mobile else 'high');page.check('#reduced')
    page.click('#primary');page.wait_for_function('(i)=>bluebackDiagnostics().chapter===i&&!bluebackDiagnostics().paused&&bluebackDiagnostics().frameCalls>0',arg=i,timeout=30000)
    initial=snap(page);assert initial['scenario'] and not initial['contextLost']
    press_hold(page,mobile,'d','x',1.05);moved=snap(page);assert moved['player']['x']>=1.05 and not moved['contextLost'] and moved['objectives']==[False,False]
    page.click('#pause');page.wait_for_function('bluebackDiagnostics().paused');frozen=snap(page)
    page.wait_for_timeout(200);assert snap(page)['player']==frozen['player']
    assert not errors and not failures and not external,(errors,failures,external)
    results.append({'chapter':i,'profile':'touch' if mobile else 'desktop','initial':initial,'moved':moved,'paused':frozen,'errors':errors,'failures':failures,'external':external})
    print(i,initial['scenario'],moved['player'],flush=True)
   finally:context.close();browser.close()
 finally:srv.shutdown()
 (out/'action-mode.json').write_text(json.dumps(results,indent=2)+'\n')
