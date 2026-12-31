"""Exercise actual game scenes, shader compilation, mixer updates and scene swaps."""
import os,pathlib,threading,http.server,json
from playwright.sync_api import sync_playwright
root=pathlib.Path(__file__).resolve().parents[1];os.chdir(root)
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('BROWSER_PATH') or None,headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 page=browser.new_page(viewport={'width':640,'height':400},device_scale_factor=1)
 errors=[];bad=[];shader=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('response',lambda r:bad.append(r.url) if r.status>=400 else None)
 page.on('console',lambda m:shader.append(m.text) if m.type=='error' else None)
 page.goto(url);page.wait_for_function('!!window.bluebackDiagnostics && bluebackDiagnostics().trackedSurrealResources>0')
 page.select_option('#quality','low');page.click('#primary')
 def snap():return page.evaluate('bluebackDiagnostics()')
 def chapter(n):
  page.click('#pause');page.click('#explore');page.locator('#chapters button').nth(n-1).click()
  page.wait_for_function('(n)=>bluebackDiagnostics().chapter===n&&!bluebackDiagnostics().paused&&bluebackDiagnostics().surreal.elapsed>.08',arg=n,timeout=20000)
  s=snap();assert s['trackedSurrealResources']==s['surreal']['resources'];assert not s['contextLost'];assert s['frameCalls']>0;return s
 summaries=[]
 for n in range(2,10):
  s=chapter(n);summaries.append((n,s['trackedSurrealResources'],s['surreal']['mixers'],s['gpuObjects']))
  if n in (4,7):assert s['surreal']['mixers']>=1
  if n==9:assert s['surreal']['objects']>=3
 print('All scene shaders/mixers rendered:',json.dumps(summaries),flush=True)
 base=chapter(7);chapter(9);other=chapter(7)
 assert base['trackedSurrealResources']==other['trackedSurrealResources'];assert base['surreal']['mixers']==other['surreal']['mixers']
 print('Repeat chapter 7 resource and renderer object counts:',base['gpuObjects'],other['gpuObjects'],flush=True)
 assert other['gpuObjects']['textures']<=base['gpuObjects']['textures']+1,(base,other)
 assert other['gpuObjects']['geometries']<=base['gpuObjects']['geometries']+2,(base,other)
 assert not errors,errors;assert not bad,bad;assert not shader,shader
 browser.close()
