"""Read-only local exact baseline / reserve preview, no external requests."""
import json,os,threading
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path('desk-replay-evidence');out.mkdir(exist_ok=True,parents=True)
class Handler(SimpleHTTPRequestHandler):
 def do_GET(self):
  self.path=self.path.replace('/simulation-lab/','/casino-floor/',1);super().do_GET()
 def log_message(self,*args):pass
def server(d):
 s=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=d));threading.Thread(target=s.serve_forever,daemon=True).start();return f'http://127.0.0.1:{s.server_port}'
base=server('desk-parent');cand=server('dist-school-preview')
def timing(p):
 return p.evaluate("""() => new Promise(resolve=>{const a=[];let prev,skip=12;function f(t){if(skip-->0){requestAnimationFrame(f);return}if(prev!==undefined)a.push(t-prev);prev=t;if(a.length<60)requestAnimationFrame(f);else{a.sort((x,y)=>x-y);resolve([.5,.95,.99].map(q=>+a[Math.ceil(q*a.length)-1].toFixed(1)))}}requestAnimationFrame(f)})""")
def shot(p,n):p.evaluate('scrollTo(0,0)');p.screenshot(path=out/(n+'.jpg'),quality=65,full_page=True)
res=[]
with sync_playwright() as w:
 browser=w.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE') or None,headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for mobile in (False,True):
  name='mobile-reduced-motion' if mobile else 'desktop';size={'width':390,'height':844} if mobile else {'width':1280,'height':800}
  ctx=browser.new_context(viewport=size,device_scale_factor=1,has_touch=mobile,is_mobile=mobile,reduced_motion='reduce' if mobile else 'no-preference',accept_downloads=True)
  p=ctx.new_page();p.set_default_timeout(30000);errs=[];ext=[]
  p.on('pageerror',lambda e:errs.append(str(e)));p.on('request',lambda r:ext.append(r.url) if not r.url.startswith((base,cand)) else None)
  p.goto(base+'/simulation-lab/');p.get_by_text('Corrections accountability',exact=True).click();p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace ready'");assert 'accountability.html' in p.url
  a=timing(p);shot(p,name+'-baseline')
  p.add_init_script("""window.narrationRequests=0;if(window.speechSynthesis) speechSynthesis.speak=()=>window.narrationRequests++;""")
  p.goto(cand+'/simulation-lab/');p.get_by_text('Corrections accountability',exact=True).click();p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace ready'");assert 'accountability.html' in p.url
  b=timing(p);shot(p,name+'-candidate')
  def press(id):
   if mobile:p.locator(id).tap()
   else:p.locator(id).focus();p.keyboard.press('Space')
  def station_xy(x,y=1.55,z=.73):
   return p.locator('#view').evaluate("""async (c,pos)=>{const T=await import('./three.module.js');const w=c.clientWidth,h=c.clientHeight,k=Math.max(1,1.35/(w/h)),cam=new T.PerspectiveCamera(41,w/h,.1,80);cam.position.set(0,4.35*k,7.4*k);cam.lookAt(0,1.36,-.1);cam.updateMatrixWorld(true);const point=new T.Vector3(...pos).project(cam);return {x:(point.x+1)*w/2,y:(1-point.y)*h/2}}""",[x,y,z])
  def mesh(x,y=1.55,z=.73):
   xy=station_xy(x,y,z)
   if mobile:p.locator('#view').tap(position=xy)
   else:p.locator('#view').click(position=xy)
  def wait(text):p.wait_for_function("(t)=>document.querySelector('#packet').textContent===t",arg=text)
  press('#narrate')
  if p.evaluate("'speechSynthesis' in window"):assert p.evaluate('window.narrationRequests')==1
  p.evaluate("""async()=>{const T=await import('./three.module.js');const old=T.WebGLRenderer.prototype.render;
   const hook=T.Object3D.prototype.updateMatrixWorld;
   T.Object3D.prototype.updateMatrixWorld=function(...args){
    if(this.name==='receipt-tab')window.tabAngle=this.rotation.x;
    return hook.apply(this,args);
   }}""")
  assert p.locator('#inspect').is_disabled() and p.locator('#record').is_disabled() and p.locator('#export').is_disabled()
  # Synthetic browser events explicitly labeled; positive path below uses real browser tap/click.
  def synthetic(kind,x,pid=98,primary=True,button=0):
   xy=station_xy(x)
   p.locator('#view').evaluate("""(c,args)=>{const r=c.getBoundingClientRect();c.dispatchEvent(new PointerEvent(args.kind,{bubbles:true,clientX:r.left+args.xy.x,clientY:r.top+args.xy.y,pointerId:args.pid,isPrimary:args.primary,button:args.button,pointerType:'touch'}))}""",{'kind':kind,'xy':xy,'pid':pid,'primary':primary,'button':button})
  synthetic('pointerup',-2.2);synthetic('pointerup',-2.2,99,False,2)
  assert p.locator('#packet').inner_text()=='Sealed request at intake'
  synthetic('pointerdown',-2.2);synthetic('pointercancel',-2.2);synthetic('pointerup',-2.2)
  assert p.locator('#packet').inner_text()=='Sealed request at intake'
  synthetic('pointerdown',-2.2);synthetic('pointermove',0);synthetic('pointermove',-2.2);synthetic('pointerup',-2.2)
  assert p.locator('#packet').inner_text()=='Sealed request at intake'
  if not mobile:
   v=p.locator('#view');v.scroll_into_view_if_needed();r=v.bounding_box();i=station_xy(-2.2);j=station_xy(0)
   p.mouse.move(r['x']+i['x'],r['y']+i['y']);p.mouse.down()
   p.mouse.move(r['x']+j['x'],r['y']+j['y']);p.mouse.move(r['x']+i['x'],r['y']+i['y']);p.mouse.up()
   assert p.locator('#packet').inner_text()=='Sealed request at intake'
  mesh(-2.2);p.wait_for_function("document.querySelector('#packet').textContent==='IN TRANSIT'")
  press('#pause');wait('PAUSED');paused=p.locator('#ticks').inner_text();p.wait_for_timeout(300);assert p.locator('#ticks').inner_text()==paused
  # Synchronous programmatic native clicks stress retention, separate from real pointer/keyboard checks.
  p.evaluate("""()=>{for(let i=0;i<40;i++){document.querySelector('#resume').click();document.querySelector('#pause').click()}}""")
  assert p.locator('#ticks').inner_text()==paused
  press('#resume')
  # A standalone release at a newly docked review station is never an inspection.
  active=timing(p);wait('Sealed request at review');synthetic('pointerup',0);assert p.locator('#review').inner_text()=='Awaiting inspection'
  mesh(0);p.wait_for_function("document.querySelector('#review').textContent.startsWith('INCOMPLETE')");assert p.locator('#sendSummary').is_disabled();shot(p,name+'-fault')
  mesh(0);wait('Sealed request at intake');press('#repair');assert p.locator('#sendSummary').is_disabled()
  mesh(-2.2);wait('Sealed request at review');mesh(0);p.wait_for_function("document.querySelector('#review').textContent.startsWith('VERIFIED')")
  mesh(0);p.wait_for_function("document.querySelector('#summary').textContent==='Summary at response'")
  assert abs(p.evaluate('window.tabAngle')+1.5707963267948966)<1e-10
  assert p.locator('#packet').inner_text()=='Sealed request at review';mesh(2.2);p.wait_for_function("document.querySelector('#summary').textContent==='RECEIPT ACKNOWLEDGED'")
  assert p.evaluate('window.tabAngle')==0
  press('#record');assert p.locator('#export').is_enabled()
  with p.expect_download() as e:press('#export')
  log=json.loads(Path(e.value.path()).read_text());assert log['trainingOnly'] and log['synthetic'] and log['fixedTicks']==480 and log['privateRecordRemainedAtReview'] and log['repaired']
  assert log['droppedEvents']>0 and len(log['events'])<=64
  assert [e['action'] for e in log['events'] if e['action'] not in ('pause','resume')]==['toReview','packetDocked','inspect','returnPacket','packetDocked','repair','toReview','packetDocked','inspect','sendSummary','summaryDocked','ack','record']
  shot(p,name+'-verified');assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  renderer=p.locator('#view').evaluate("c=>{const gl=c.getContext('webgl2');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}")
  p.locator('#view').evaluate("c=>c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()");p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace unavailable'");assert p.locator('#export').is_disabled() and p.locator('#reset').is_disabled()
  p.locator('#view').evaluate("c=>c.getContext('webgl2').getExtension('WEBGL_lose_context').restoreContext()")
  p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace ready'")
  assert p.locator('#export').is_enabled() and p.locator('#ticks').inner_text()=='480'
  with p.expect_download() as restored:press('#export')
  assert json.loads(Path(restored.value.path()).read_text())==log
  press('#reset');press('#toReview')
  p.locator('#view').evaluate("c=>c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()")
  p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace unavailable'")
  tick=p.locator('#ticks').inner_text()
  p.locator('#view').evaluate("c=>c.getContext('webgl2').getExtension('WEBGL_lose_context').restoreContext()")
  p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace ready'")
  wait('PAUSED');assert p.locator('#ticks').inner_text()==tick
  press('#resume');wait('Sealed request at review');assert p.locator('#ticks').inner_text()=='120'
  assert not errs and not ext,(errs,ext)
  row={'profile':name,'browser':browser.version,'viewport':size,'renderer':renderer,'dpr':1,'baselineIdleRafMs':a,'candidateIdleRafMs':b,'sampleCount':60,'activeTransferRafMs':active,'actualWebGL':True,'raycastStations':True,'syntheticPointerCancellation':True,'desktopRealMouseDragCancellation':not mobile,'pauseVerified':True,'restoredExport':True,'restoredTransfer':True,'contextLossBlockedExport':True,'record':log,'errors':errs,'external':ext}
  res.append(row);(out/'browser-results.json').write_text(json.dumps(res,indent=2));print(json.dumps(row),flush=True);ctx.close()
 ctx=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,reduced_motion='reduce')
 p=ctx.new_page();p.add_init_script("const old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...args){return String(t).includes('webgl')?null:old.call(this,t,...args)}")
 p.goto(cand+'/simulation-lab/accountability.html');p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace unavailable'");assert p.locator('#toReview').is_disabled() and p.locator('#export').is_disabled();shot(p,'mobile-no-webgl');print('No WebGL: controls/export disabled',flush=True);ctx.close();browser.close()
