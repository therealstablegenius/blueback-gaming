from playwright.sync_api import sync_playwright
from pathlib import Path
import os
Path("evidence").mkdir(exist_ok=True)
import functools, http.server, threading, json, time, statistics
from PIL import Image, ImageChops, ImageStat
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
servers=[]
for name,port in [('before',8767),('after',8768)]:
    s=http.server.ThreadingHTTPServer(('127.0.0.1',port),functools.partial(Quiet,directory=str(Path(name)/'public')))
    threading.Thread(target=s.serve_forever,daemon=True).start();servers.append(s)
def diff(a,b):
    return round(statistics.mean(ImageStat.Stat(ImageChops.difference(Image.open(a).convert('RGB'),Image.open(b).convert('RGB'))).mean),4)
results={}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN'),headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for name,port in [('before',8767),('after',8768)]:
  for device,vp,touch in [('desktop',{'width':960,'height':640},False),('touch',{'width':390,'height':844},True)]:
   ctx=b.new_context(viewport=vp,device_scale_factor=1,has_touch=touch,is_mobile=touch)
   pg=ctx.new_page(); errors=[]; failed=[]; log=[]
   pg.on('pageerror',lambda e:errors.append(str(e)))
   pg.on('console',lambda m:errors.append(m.text) if m.type=='error' and 'favicon' not in m.text and 'Failed to load resource' not in m.text else None)
   pg.on('response',lambda r:failed.append([r.status,r.url]) if r.status>=400 and 'favicon' not in r.url else None)
   pg.add_init_script("""(() => {let ts=100, queue=[]; window.requestAnimationFrame=fn=>{queue.push(fn);return queue.length}; window.__tick=(delta=100)=>{ts+=delta;const q=queue;queue=[];for(const cb of q)cb(ts);return q.length};})()""")
   pg.goto(f'http://127.0.0.1:{port}/genine/index.html?chapter=1'); pg.wait_for_selector('#enterGame')
   assert pg.locator('#warning').is_visible()
   def click(sel):
     if touch:pg.locator(sel).tap(force=True)
     else:pg.locator(sel).click(force=True)
   def tick(n=1,dt=100):
     for _ in range(n):pg.evaluate('dt=>window.__tick(dt)',dt)
   click('#enterGame');pg.wait_for_selector('#experience',state='visible',timeout=30000)
   pg.wait_for_function("document.querySelector('#renderStatus').textContent.includes('3D')")
   # deterministic frame after assets settle
   pg.wait_for_function("document.querySelector('#renderStatus').textContent.includes('3/3')")
   tick(2);assert pg.locator('#performance').is_visible()
   pg.screenshot(path=f'evidence/{name}-{device}-scene.png')
   click('#stepRight');tick(1);click('#skipScene');tick(3)
   assert pg.locator('#hud').is_visible()
   start=pg.locator('#distance').inner_text()
   click('#right');tick(3); assert pg.locator('#distance').inner_text()!=start
   pg.screenshot(path=f'evidence/{name}-{device}-drive.png')
   click('#pause');tick(1);assert pg.locator('#intro').is_visible();assert pg.locator('#inspect').is_visible()
   # same checkpoint and exact captures with slider at +/-90 and initial view
   click('#inspect');tick(1);assert pg.locator('#showroom').is_visible()
   def angle(v,label):
     pg.locator('#angle').evaluate('(e,v)=>{e.value=v;e.dispatchEvent(new Event("input",{bubbles:true}));}',v)
     tick(1)
     pg.screenshot(path=f'evidence/{name}-{device}-{label}.png')
     pg.locator('#view').screenshot(path=f'evidence/{name}-{device}-{label}-canvas.png')
   angle(-90,'left');angle(90,'right');angle(180,'front')
   click('#backToStory');tick(1);click('#start');tick(1);assert pg.locator('#hud').is_visible()
   click('#pause');tick();click('#select');assert pg.locator('#library').is_visible();click('#close')
   assert not errors,errors
   # browser exposes source location and stored save while never requesting playback
   results[name+'-'+device]={'status':pg.locator('#renderStatus').inner_text(),'distance':start,'persisted':pg.evaluate("JSON.parse(localStorage.getItem('blueback.genine.v1')).last"),'sound':pg.locator('#sound').inner_text(),'errors':errors,'failed':failed,'orbit_mae':diff(f'evidence/{name}-{device}-left-canvas.png',f'evidence/{name}-{device}-right-canvas.png')}
   print(name,device,results[name+'-'+device],flush=True)
   ctx.close()
 b.close()
Path('evidence/browser.json').write_text(json.dumps(results,indent=2))
