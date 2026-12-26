from playwright.sync_api import sync_playwright
from pathlib import Path
import argparse,os
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
parser=argparse.ArgumentParser(description="Compare built baseline and candidate GENINE using disposable local HTTP servers and Chromium software WebGL.")
parser.add_argument("baseline_public",type=Path)
parser.add_argument("candidate_public",type=Path)
parser.add_argument("--out",type=Path,default=Path("genine-browser-evidence"))
parser.add_argument("--chromium",default=os.environ.get("CHROMIUM_PATH"))
args=parser.parse_args()
fixture=Path(__file__).with_name("impala-diagnostic.html").read_bytes()
class Handler(SimpleHTTPRequestHandler):
 def do_GET(self):
  if self.path=="/diagnostic.html":
   self.send_response(200);self.send_header("Content-Type","text/html");self.send_header("Content-Length",str(len(fixture)));self.end_headers();self.wfile.write(fixture)
  else: super().do_GET()
ports=[]
for directory in [args.baseline_public,args.candidate_public]:
 server=ThreadingHTTPServer(("127.0.0.1",0),partial(Handler,directory=str(directory)))
 ports.append(server.server_port);Thread(target=server.serve_forever,daemon=True).start()
from PIL import Image,ImageChops
import json,time,statistics
out=args.out;out.mkdir(parents=True,exist_ok=True)
report={}
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=args.chromium,headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for label,port in zip(('before','after'),ports):
  report[label]={}
  for device,opts in [('desktop',dict(viewport={'width':960,'height':640})),('touch',dict(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=1))]:
   page=browser.new_page(**opts)
   errors=[]; page.on('pageerror',lambda err:errors.append(str(err)));page.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' else None)
   page.goto(f'http://127.0.0.1:{port}/diagnostic.html')
   page.wait_for_function('window.ready && window.statusText?.includes("PBR 3/3")',timeout=30000)
   page.wait_for_timeout(700)
   row=report[label][device]={'mesh':page.evaluate('window.ready'), 'status':page.evaluate('window.statusText')}
   for angle,tag in [(None,'road'),(34,'angle34'),(124,'angle124')]:
    page.evaluate('(angle)=>window.pose(angle)',angle)
    page.wait_for_timeout(200)
    page.locator('canvas').screenshot(path=str(out/f'{label}-{device}-{tag}.jpg'),type='jpeg',quality=77)
   if device=='desktop':
    samples=page.evaluate('window.bench()');row['software_render_ms_median']=round(statistics.median(samples[2:]),2);row['software_render_ms_max']=round(max(samples[2:]),2)
   row['diagnostic_errors']=errors.copy()
   page.close()
   page=browser.new_page(**opts); errors=[];page.on('pageerror',lambda err:errors.append(str(err)));page.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' else None)
   page.goto(f'http://127.0.0.1:{port}/genine/index.html?chapter=1')
   assert page.locator('#warning').is_visible()
   page.locator('#reduced').check()
   page.locator('#enterGame').click()
   page.wait_for_function("document.body.dataset.phase==='scene'")
   page.locator('#skipScene').click()
   page.wait_for_function("document.body.dataset.phase==='drive'")
   page.wait_for_timeout(800)
   start=page.locator('#distance').inner_text()
   page.locator('#right').tap() if device=='touch' else page.keyboard.press('ArrowRight')
   page.wait_for_timeout(500)
   progressed=page.locator('#distance').inner_text()
   page.locator('#pause').click()
   page.wait_for_function("document.body.dataset.phase==='paused'")
   page.locator('#inspect').click()
   page.wait_for_function("document.body.dataset.phase==='inspect'")
   page.locator('#angle').evaluate("(el)=>{el.value=34;el.dispatchEvent(new Event('input',{bubbles:true}))}")
   page.wait_for_timeout(400)
   page.locator('#view').screenshot(path=str(out/f'{label}-{device}-play34.jpg'),type='jpeg',quality=77)
   page.locator('#angle').evaluate("(el)=>{el.value=124;el.dispatchEvent(new Event('input',{bubbles:true}))}")
   page.wait_for_timeout(400)
   page.locator('#view').screenshot(path=str(out/f'{label}-{device}-play124.jpg'),type='jpeg',quality=77)
   page.locator('#backToStory').click()
   page.wait_for_function("document.body.dataset.phase==='paused'")
   page.locator('#start').click()
   page.wait_for_function("document.body.dataset.phase==='drive'")
   page.wait_for_timeout(350)
   assert page.locator('#controls').is_visible()
   if device=='touch':
    page.locator('#brake').tap()
   else:
    page.keyboard.down('ArrowDown');page.wait_for_timeout(300);page.keyboard.up('ArrowDown')
   page.locator('#pause').click()
   row['play']={'start':start,'progressed':progressed,'paused_after_resume':page.evaluate('document.body.dataset.phase'),'errors':errors,'sound':page.locator('#sound').inner_text()}
   page.close()
 browser.close()
for label in report:
 for dev in report[label]:
  for kind,tags in [('diagnostic',['angle34','angle124']),('play',['play34','play124'])]:
   a,b=(Image.open(out/f'{label}-{dev}-{tag}.jpg').convert('RGB') for tag in tags)
   ch=ImageChops.difference(a,b);hist=ch.convert('L').histogram()
   report[label][dev][kind+'_pixels_changed_pct']=round(100*(sum(hist[8:])/(a.width*a.height)),3)
(out/'browser-results.json').write_text(json.dumps(report,indent=2))
print(json.dumps(report,indent=2))
for device in ("desktop","touch"):
 baseline=report["before"][device]
 candidate=report["after"][device]
 assert baseline["diagnostic_pixels_changed_pct"]>(15 if device=="desktop" else 4)
 assert candidate["diagnostic_pixels_changed_pct"]>(15 if device=="desktop" else 4)
 assert candidate["play_pixels_changed_pct"]>(12 if device=="desktop" else 3)
 assert not candidate["diagnostic_errors"] and not candidate["play"]["errors"]
 assert candidate["play"]["paused_after_resume"]=="paused"
 assert candidate["mesh"]["modelTriangles"]==baseline["mesh"]["modelTriangles"]
 wheels=candidate["mesh"]["zero"]
 assert abs(wheels[2]["center"][0]-wheels[0]["center"][0]-62.4*.0254)<1e-7
 assert abs(wheels[3]["center"][0]-wheels[1]["center"][0]-62.5*.0254)<1e-7
 assert abs(wheels[1]["center"][2]-wheels[0]["center"][2]-119*.0254)<1e-7
