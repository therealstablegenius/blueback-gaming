"""Run against locally installed Chromium (BROWSER_PATH optional)."""
import os, pathlib, threading, http.server, json, time
from playwright.sync_api import sync_playwright
root=pathlib.Path(__file__).resolve().parents[1];os.chdir(root)
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('BROWSER_PATH') or None,headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--single-process','--disable-dev-shm-usage'])
 page=browser.new_page(viewport={'width':640,'height':400},device_scale_factor=1)
 errors=[];bad=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('response',lambda r:bad.append(f'{r.status} {r.url}') if r.status>=400 else None)
 page.goto(url);page.wait_for_function('!!window.bluebackDiagnostics')
 page.select_option('#quality','low');page.click('#primary');page.wait_for_function('!bluebackDiagnostics().paused')
 def snap(): return page.evaluate('bluebackDiagnostics()')
 def hold(key,axis,target):
  value=snap()['player'][axis];positive=target>value
  page.keyboard.down(key)
  try:
   page.wait_for_function('(a)=>a[2]?bluebackDiagnostics().player[a[0]]>=a[1]:bluebackDiagnostics().player[a[0]]<=a[1]',arg=[axis,target,positive],timeout=25000)
  finally: page.keyboard.up(key)
 hold('a','x',-5);hold('w','z',6.6);page.keyboard.press('e');page.wait_for_function('bluebackDiagnostics().objectives[0]')
 # Cross through the clear route at z=6; second marker on opposite side.
 hold('d','x',5);hold('w','z',-6.4);page.keyboard.press('e');page.wait_for_function('bluebackDiagnostics().objectives[1]')
 hold('w','z',-17);hold('a','x',.6);page.keyboard.press('e');page.wait_for_function("bluebackDiagnostics().phase==='complete'");print('Chapter 1 playable from start through exit',flush=True)
 page.click('#primary');page.wait_for_function('bluebackDiagnostics().chapter===2&&!bluebackDiagnostics().paused')
 results=[]
 for chapter in range(2,10):
  if chapter>2:
   page.click('#pause');page.click('#explore');page.locator('#chapters button').nth(chapter-1).click()
  page.wait_for_function('(n)=>bluebackDiagnostics().chapter===n&&!bluebackDiagnostics().paused&&bluebackDiagnostics().frameCalls>0',arg=chapter)
  s=snap();assert not s['contextLost'];results.append({'chapter':chapter,'calls':s['frameCalls'],'triangles':s['triangles']})
 print('All chapters loaded:',json.dumps(results),flush=True)
 page.click('#pause');page.click('#primary');page.wait_for_function('!bluebackDiagnostics().paused')
 page.reload();page.wait_for_function('!!window.bluebackDiagnostics');assert page.locator('#continue').is_visible()
 page.click('#continue');page.wait_for_function('bluebackDiagnostics().chapter===9&&!bluebackDiagnostics().paused')
 assert not errors,errors;assert not bad,bad
 print('Pause/resume, checkpoint reload, no page errors or HTTP errors',flush=True)
 browser.close()
