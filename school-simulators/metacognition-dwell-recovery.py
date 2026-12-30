"""Paired local only: settle evidence screenshot and candidate reload after context loss."""
import json,os,threading
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path('docs/engineering/evidence/metacognition-dwell-20261230')
out.mkdir(exist_ok=True,parents=True)
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
def serve(d):
 s=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=d))
 threading.Thread(target=s.serve_forever,daemon=True).start()
 return f'http://127.0.0.1:{s.server_port}'
urls={'parent':serve(os.environ['BASELINE_PREVIEW']),'candidate':serve('dist-school-preview')}
results=[]
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ['CHROMIUM_EXECUTABLE'],args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for mode,size in [('desktop',{'width':1280,'height':800}),('mobile',{'width':390,'height':844})]:
  for variant,url in urls.items():
   p=b.new_page(viewport=size,device_scale_factor=1,is_mobile=mode=='mobile',has_touch=mode=='mobile',reduced_motion='reduce' if mode=='mobile' else 'no-preference')
   errors=[]; external=[]
   p.on('pageerror',lambda e:errors.append(str(e)))
   p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url+'/') else (external.append(r.request.url),r.abort()))
   p.goto(url+'/casino-floor/evidence.html')
   def ready():p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace ready'")
   def enabled(id):p.wait_for_function("(id)=>!document.querySelector(id).disabled",arg=id)
   ready()
   p.locator('#insert').click();p.locator('#close').click();enabled('#read')
   burst=p.evaluate("() => { const tick=document.querySelector('#ticks').textContent,b=document.querySelector('#read');for(let j=0;j<3;j++)b.click();return {tick,raw:document.querySelector('#raw').textContent,blocked:b.disabled} }")
   if variant=='parent':
    assert burst=={'tick':'50','raw':'1.120 / 0.020 (3/3)','blocked':True}
   else:
    assert burst['tick']=='62' and burst['raw'].endswith('(1/3)') and burst['blocked']
    for _ in range(2):enabled('#read');p.locator('#read').click()
    assert p.locator('#ticks').inner_text()=='86'
   p.evaluate('scrollTo(0,0)');p.screenshot(path=out/(mode+'-'+variant+'-contact.jpg'),quality=65,full_page=True)
   res={'profile':mode,'variant':variant,'burst':burst,'afterThreeReadingsTick':p.locator('#ticks').inner_text(),'canvas':p.locator('#view').bounding_box(),'browser':b.version}
   if variant=='candidate':
    p.locator('#view').evaluate("c=>c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()")
    p.wait_for_function("document.querySelector('#graphics').textContent.startsWith('3D unavailable')")
    assert p.locator('#read').is_disabled() and p.locator('#export').is_disabled()
    p.reload();ready();assert p.locator('#insert').is_enabled() and p.locator('#export').is_disabled() and p.locator('#ticks').inner_text()=='0'
    res['contextLossBlocked']=True;res['reloadFreshReady']=True
   assert not errors and not external,(errors,external)
   res['pageErrors']=errors;res['external']=external
   results.append(res);p.close();print(json.dumps(res),flush=True)
 b.close()
(out/'contact-recovery.json').write_text(json.dumps(results,indent=2))
