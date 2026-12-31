"""Actual controls and WebGL smoke for original V4 city and continuous campaign."""
import os,pathlib,threading,http.server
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
 errors=[];bad=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('response',lambda r:bad.append(r.url) if r.status>=400 else None)
 page.goto(url);page.click('#cityEntry');page.wait_for_function('!!window.cityDiagnostics && cityDiagnostics().calls>0')
 page.click('#begin');page.keyboard.press('e');page.wait_for_function('cityDiagnostics().driving')
 page.keyboard.down('w');page.wait_for_function('cityDiagnostics().car.speed>3',timeout=20000);page.keyboard.up('w');page.keyboard.down(' ');page.wait_for_function('Math.abs(cityDiagnostics().car.speed)<1',timeout=20000);page.keyboard.up(' ');page.keyboard.press('e');page.wait_for_function('!cityDiagnostics().driving')
 assert not page.evaluate('cityDiagnostics().contextLost');page.screenshot(path='/tmp/scream-v4-city.png')
 print('City renders; enter car, accelerate, brake, exit pass',flush=True)
 page.goto(url+'index.html?action=1&chapter=0');page.wait_for_function('!!window.bluebackDiagnostics');page.select_option('#quality','low');page.click('#primary');page.wait_for_function("bluebackDiagnostics().scenario==='Street investigation'&&!bluebackDiagnostics().paused")
 def hold(key,axis,target):
  v=page.evaluate('bluebackDiagnostics().player')[axis];positive=target>v;page.keyboard.down(key)
  try:page.wait_for_function('(a)=>a[2]?bluebackDiagnostics().player[a[0]]>=a[1]:bluebackDiagnostics().player[a[0]]<=a[1]',arg=[axis,target,positive],timeout=30000)
  finally:page.keyboard.up(key)
 hold('a','x',-5);hold('w','z',6.6);page.keyboard.press('e');page.wait_for_function('bluebackDiagnostics().objectives[0]')
 hold('d','x',5);hold('w','z',-6.4);page.keyboard.press('e');page.wait_for_function('bluebackDiagnostics().objectives[1]')
 hold('w','z',-17);hold('a','x',.6);page.keyboard.press('e');page.wait_for_function("bluebackDiagnostics().chapter===2&&!bluebackDiagnostics().paused")
 print('Chapter 1 played through; automatic transition to Chapter 2 verified',flush=True)
 assert not errors,errors;assert not bad,bad
 browser.close()
