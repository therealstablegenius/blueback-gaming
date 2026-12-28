"""Paired actual input, local parent and candidate school previews; no live writes."""
import json, math, os, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path(os.getenv('MARITIME_GUIDE_EVIDENCE','docs/engineering/evidence/maritime-duo-guide-20261228'))
out.mkdir(parents=True,exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
 def do_GET(self):
  self.path=self.path.replace('/simulation-lab/','/casino-floor/',1);super().do_GET()
 def log_message(self,*args):pass
def server(directory):
 s=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=directory))
 threading.Thread(target=s.serve_forever,daemon=True).start()
 return s,f'http://127.0.0.1:{s.server_port}'
bs,base=server('baseline-preview');cs,candidate=server('dist-school-preview')
def timing(page):
 return page.evaluate("""() => new Promise(resolve=>{const a=[];let prev,skip=12;function f(t){if(skip-->0){requestAnimationFrame(f);return}if(prev!==undefined)a.push(t-prev);prev=t;if(a.length<60)requestAnimationFrame(f);else{a.sort((x,y)=>x-y);resolve([.5,.95,.99].map(q=>+a[Math.ceil(q*a.length)-1].toFixed(1)))}}requestAnimationFrame(f)})""")
def shot(page,name):
 page.evaluate('scrollTo(0,0)');page.screenshot(path=out/(name+'.jpg'),quality=76,full_page=True)
def export(page):
 with page.expect_download() as ev:page.locator('#export').click()
 return json.loads(Path(ev.value.path()).read_text())
def clearance(r,id='cargo'):
 p=r['ships'][id]; b,l,x=(2.4,6.8,-6) if id=='cargo' else (2.8,8.4,6)
 ex=b/2*abs(math.cos(p['yaw']))+l/2*abs(math.sin(p['yaw']))
 ez=b/2*abs(math.sin(p['yaw']))+l/2*abs(math.cos(p['yaw']))
 return min((b+1.3-.095)/2-abs(p['x']-x)-ex,(l+4-.095)/2-abs(p['z']+10)-ez)
with sync_playwright() as w:
 browser=w.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for mobile in (False,True):
  name='mobile' if mobile else 'desktop';size={'width':390,'height':844} if mobile else {'width':1280,'height':800}
  ctx=browser.new_context(viewport=size,device_scale_factor=1,has_touch=mobile,is_mobile=mobile,reduced_motion='reduce' if mobile else 'no-preference',accept_downloads=True)
  page=ctx.new_page();page.set_default_timeout(45000);errors=[];external=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('request',lambda r:external.append(r.url) if not r.url.startswith((base,candidate)) else None)
  cdp=ctx.new_cdp_session(page) if mobile else None
  def navigate(origin):
   page.goto(origin+'/simulation-lab/maritime-duo.html');page.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace ready'")
  def hold(label,key,condition=None,duration=None):
   if mobile:
    btn=page.locator(f'[data-input="{label}"]');btn.scroll_into_view_if_needed();bb=btn.bounding_box();px=bb['x']+bb['width']/2;py=bb['y']+bb['height']/2
    cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':px,'y':py}]})
   else:
    page.locator('#view').focus();page.keyboard.down(key)
   try:
    if condition:page.wait_for_function(condition,timeout=40000)
    else:page.wait_for_timeout(duration)
   finally:
    if mobile:cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    else:page.keyboard.up(key)
  def wrong_route():
   # Read normal visible instruments; no JS state injection or direct pose edits.
   hold('forward','w',"Number(document.querySelector('#distance').textContent)<=3.0")
   hold('brake','Space',"Math.abs(Number(document.querySelector('#speed').textContent))<=0.0")
   hold('right','d',"Number(document.querySelector('#heading').textContent)<=-6.0")
   hold('brake','Space',duration=2100)
   hold('forward','w',"Number(document.querySelector('#speed').textContent)>=1.54")
   hold('brake','Space',duration=2200)
   # Let exactly-zero fixed tick stop. The speed is already below acceptance threshold.
   page.wait_for_timeout(900)
   return export(page)
  navigate(base);a=timing(page);old=wrong_route();old_clear=clearance(old)
  print(name,'before',old['ships']['cargo'],'clearance',old_clear,flush=True)
  assert old_clear<-.10 and old['contacts']==0
  page.locator('#dock').click();assert page.locator('#count').inner_text()=='1 / 2',page.locator('#feedback').inner_text()
  shot(page,name+'-before-false-pass')
  navigate(candidate);b=timing(page);bad=wrong_route();new_clear=clearance(bad)
  print(name,'after',bad['ships']['cargo'],'clearance',new_clear,flush=True)
  assert new_clear<-.10 and bad['contacts']==0
  assert 'crosses inner guide' in page.locator('#berth-fit').inner_text()
  page.locator('#dock').click();assert page.locator('#count').inner_text()=='0 / 2';assert 'crosses inner guide' in page.locator('#feedback').inner_text()
  after=export(page)
  # The model can still coast fractionally at this time. Confirm no dock event,
  # no credit or displacement caused by confirmation; compare bounded drift.
  assert not after['ships']['cargo']['docked'] and after['events']==bad['events']
  assert abs(after['ships']['cargo']['x']-bad['ships']['cargo']['x'])<.01 and abs(after['ships']['cargo']['z']-bad['ships']['cargo']['z'])<.01
  shot(page,name+'-after-held')
  page.locator('#reset').click()
  hold('back','s',"Number(document.querySelector('#contacts').textContent)>=1")
  assert 'Quay' in page.locator('#feedback').inner_text()
  page.locator('#reset').click()
  for id in ['cargo','cruise']:
   if id=='cruise':page.locator('[data-ship="cruise"]').click()
   hold('forward','w',"Number(document.querySelector('#distance').textContent)<1.2")
   hold('brake','Space',"document.querySelector('#berth-fit').dataset.state==='ready'")
   assert 'READY' in page.locator('#berth-fit').inner_text()
   shot(page,name+'-'+id+'-ready')
   page.locator('#dock').click();assert page.locator('#count').inner_text()==('1 / 2' if id=='cargo' else '2 / 2'),page.locator('#feedback').inner_text()
  done=export(page);assert done['completed'] and done['contacts']==0
  for ev in [e for e in done['events'] if e['type']=='berthed']:assert ev['berth']['clearance']>0
  shot(page,name+'-after-berthed')
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  gpu=page.locator('#view').evaluate("""c=>{const gl=c.getContext('webgl2');const ext=gl.getExtension('WEBGL_debug_renderer_info');return {name:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),width:c.width,height:c.height}}""")
  recovery='not run'
  if not mobile:
   page.evaluate("document.querySelector('#view').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()")
   page.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace unavailable'")
   assert page.locator('#dock').is_disabled() and page.locator('[data-input=forward]').is_disabled()
   page.reload();page.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace ready'")
   assert page.locator('#count').inner_text()=='0 / 2';recovery='loss disables; reload returns fresh state'
  assert not errors and not external,(errors,external)
  print(json.dumps({'profile':name,'browser':browser.version,'viewport':size,'dpr':1,'gpu':gpu,'parentRafP50P95P99':a,'candidateRafP50P95P99':b,'sampleCount':60,'wrongParent':old['ships']['cargo'],'wrongCandidate':bad['ships']['cargo'],'parentClearance':old_clear,'candidateClearance':new_clear,'finalBerths':[e for e in done['events'] if e['type']=='berthed'],'contacts':done['contacts'],'contextRecovery':recovery,'errors':errors,'external':external}),flush=True)
  ctx.close()
 nogl=browser.new_page();nogl.add_init_script("const old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return t.startsWith('webgl')?null:old.call(this,t,...a)};")
 nogl.goto(candidate+'/simulation-lab/maritime-duo.html');nogl.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace unavailable'")
 assert nogl.locator('#dock').is_disabled() and nogl.locator('[data-input=forward]').is_disabled()
 print('No-WebGL controls disabled',flush=True);nogl.close();browser.close()
bs.shutdown();cs.shutdown()
