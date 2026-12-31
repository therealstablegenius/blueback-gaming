"""Exercise chapter 9 and separate lab with actual browser controls."""
import os, pathlib, threading, http.server, json
from playwright.sync_api import sync_playwright
root=pathlib.Path(__file__).resolve().parents[1];os.chdir(root)
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('BROWSER_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--single-process','--disable-dev-shm-usage'])
 page=browser.new_page(viewport={'width':800,'height':540},device_scale_factor=1)
 errors=[];bad=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('response',lambda r:bad.append(f'{r.status} {r.url}') if r.status>=400 else None)
 page.goto(url);page.wait_for_function('!!window.bluebackDiagnostics')
 page.select_option('#quality','low');page.uncheck('#narration')
 if os.environ.get('SKIP_LAB')!='1':
  page.select_option('#quality','low');page.uncheck('#narration');page.click('#surgicalPractice');page.wait_for_selector('#surgicalDialog[open]');assert page.locator('#simView canvas').count()==1
  page.click('#simApply');assert 'does not match' in page.locator('#simLabFeedback').inner_text()
  for tool,steps in [('Scan',['-1,0','0,-1']),('Align',['1,0','1,0']),('Patch',['-1,0','0,1','0,1']),('Scan',['0,-1'])]:
   page.click('[data-sim-tool="'+tool+'"]')
   for step in steps:page.click('[data-sim-move="'+step+'"]')
   page.click('#simApply')
  page.wait_for_function("bluebackDiagnostics().simulation.status==='complete'");page.screenshot(path=str(root/'lab-browser.png'))
  page.click('#simClose');assert not page.locator('#surgicalDialog').is_visible();print('Four-stage training lab passes via click controls + actual WebGL canvas',flush=True)
 page.click('#explore');page.locator('#chapters button').nth(8).click()
 page.wait_for_function("bluebackDiagnostics().chapter===9&&!bluebackDiagnostics().paused")
 def snap():return page.evaluate('bluebackDiagnostics()')
 def hold(key,axis,value):
  positive=value>snap()['player'][axis]
  page.keyboard.down('Shift');page.keyboard.down(key)
  try:page.wait_for_function('(a)=>a[2]?bluebackDiagnostics().player[a[0]]>=a[1]:bluebackDiagnostics().player[a[0]]<=a[1]',arg=[axis,value,positive],timeout=25000)
  finally:
   page.keyboard.up(key);page.keyboard.up('Shift');print('Movement',key,axis,value,snap(),flush=True)
 def enter_scene():
  hold('a','x',-4.6);hold('w','z',6.5);page.keyboard.press('e');page.wait_for_function('bluebackDiagnostics().objectives[0]')
  hold('d','x',4.5);hold('w','z',-6.4);page.keyboard.press('e');page.wait_for_selector('#surgicalDialog[open]',timeout=10000)
 enter_scene();assert page.locator('#simView canvas').count()==1;page.screenshot(path=str(root/'story-browser.png'))
 page.click('#simPause');v=snap()['simulation']['remaining'];page.wait_for_timeout(1200);assert snap()['simulation']['remaining']==v;page.click('#simPause')
 for i,a in enumerate([1,0,2,3,0,1]):
  page.click(f'[data-sim-answer="{a}"]');assert 'Correct' in page.locator('#simExplanation').inner_text();page.click('#simNext')
 page.wait_for_function("bluebackDiagnostics().simulation.status==='complete'")
 page.click('#simClose');page.wait_for_function("bluebackDiagnostics().objectives[1]&&!bluebackDiagnostics().escapeTrial")
 print('Chapter 9 actual movement, examination, pause and rescue gate passed',flush=True)
 hold('w','z',-17);hold('a','x',.6)
 page.wait_for_function("Math.hypot(bluebackDiagnostics().player.x-bluebackDiagnostics().rescue.x,bluebackDiagnostics().player.z-bluebackDiagnostics().rescue.z)<3.1",timeout=25000);page.keyboard.press('e');page.wait_for_function("bluebackDiagnostics().phase==='won'",timeout=10000)
 print('Marcus escorted to exit; ending reached',flush=True)
 # Repeat chapter for failed examination path; start from the saved final chapter.
 page.reload();page.wait_for_function('!!window.bluebackDiagnostics');page.uncheck('#narration');page.click('#continue');page.wait_for_function("bluebackDiagnostics().chapter===9&&!bluebackDiagnostics().paused")
 enter_scene()
 for a in [0,1,0]:
  page.click(f'[data-sim-answer="{a}"]');assert 'Incorrect' in page.locator('#simExplanation').inner_text();page.click('#simNext')
 page.wait_for_function("bluebackDiagnostics().simulation.status==='failed'");page.click('#simClose');page.wait_for_function("bluebackDiagnostics().phase==='dead'")
 print('Three wrong answers produce failure and retry, not release',flush=True)
 assert not errors,errors;assert not bad,bad
 page.set_viewport_size({'width':390,'height':844});page.reload();page.wait_for_function('!!window.bluebackDiagnostics');page.click('#surgicalPractice');assert page.locator('#simApply').is_visible()
 assert page.evaluate("document.querySelector('#surgicalDialog').scrollWidth <= document.querySelector('#surgicalDialog').clientWidth+1")
 print('390px mobile-width layout checked; no page or HTTP errors',flush=True)
 browser.close()
