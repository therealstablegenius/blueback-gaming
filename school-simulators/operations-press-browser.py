"""Exact parent/candidate loopback rendered comparison; no live access."""
import json,os,threading
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path('ops-press-evidence');out.mkdir(exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
 def do_GET(self):
  self.path=self.path.replace('/simulation-lab/','/casino-floor/',1);super().do_GET()
 def log_message(self,*args):pass
def server(d):
 s=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=d));threading.Thread(target=s.serve_forever,daemon=True).start();return f'http://127.0.0.1:{s.server_port}'
base=server('ops-parent/dist-school-preview');cand=server('dist-school-preview')
def timings(p):
 return p.evaluate("""() => new Promise(resolve=>{const a=[];let prev,skip=12;function f(t){if(skip-->0){requestAnimationFrame(f);return}if(prev!==undefined)a.push(t-prev);prev=t;if(a.length<60)requestAnimationFrame(f);else{a.sort((x,y)=>x-y);resolve([.5,.95,.99].map(q=>+a[Math.ceil(q*a.length)-1].toFixed(1)))}}requestAnimationFrame(f)})""")
A=[-2.4,1.53,1.76];B=[0,1.53,1.76];D=[-1.35,1.53,.60]
rows=[]
with sync_playwright() as w:
 browser=w.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for before,url in [(True,base),(False,cand)]:
  for mobile in (False,True):
   label=('parent' if before else 'candidate')+('-mobile-reduced' if mobile else '-desktop')
   ctx=browser.new_context(viewport={'width':390,'height':844} if mobile else {'width':1280,'height':800},device_scale_factor=1,has_touch=mobile,is_mobile=mobile,reduced_motion='reduce' if mobile else 'no-preference',accept_downloads=True,service_workers='block')
   ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url+'/') else r.abort())
   p=ctx.new_page();p.set_default_timeout(60000);errs=[];ext=[]
   p.on('pageerror',lambda e:errs.append(str(e)));p.on('request',lambda r:ext.append(r.url) if not r.url.startswith(url+'/') else None)
   p.goto(url+'/simulation-lab/');p.locator('a[href="/simulation-lab/workshop.html"]').first.click()
   p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace ready'")
   view=p.locator('#view')
   def enabled(id):
    try:p.wait_for_function("(id)=>!document.querySelector(id).disabled",arg=id,timeout=30000)
    except Exception:
     print('FAILED',label,id,{k:p.locator('#'+k).inner_text() for k in ['feedback','ticks','completed','reserve','b0','b1','carriage']},flush=True);shot('failed-'+id[1:]);raise
   def press(id):
    if mobile:p.locator(id).tap()
    else:p.locator(id).focus();p.keyboard.press('Space')
   def xy(pos):
    view.scroll_into_view_if_needed()
    return view.evaluate("""async (c,pos)=>{const T=await import('./three.module.js');const w=c.clientWidth,h=c.clientHeight,k=Math.max(1,1.45/(w/h)),cam=new T.PerspectiveCamera(40,w/h,.1,80);cam.position.set(0,5.8*k,8.5*k);cam.lookAt(0,1.45,0);cam.updateMatrixWorld(true);const point=new T.Vector3(...pos).project(cam);return {x:(point.x+1)*w/2,y:(1-point.y)*h/2}}""",pos)
   def absolute(pos):
    q=xy(pos);r=view.bounding_box();return (r['x']+q['x'],r['y']+q['y'])
   def mesh(pos):
    q=xy(pos)
    if mobile:view.tap(position=q)
    else:view.click(position=q)
   def shot(suffix):p.evaluate('scrollTo(0,0)');p.screenshot(path=out/(label+'-'+suffix+'.jpg'),quality=65,full_page=True)
   def selected():return p.locator('#feedback').inner_text()
   def reset():
    press('#reset');assert p.locator('#bay0').is_disabled();assert p.locator('#ticks').inner_text()=='0'
   def orphan(pos,options):
    q=xy(pos);view.evaluate("""(c,a)=>{const r=c.getBoundingClientRect();c.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,clientX:r.left+a.q.x,clientY:r.top+a.q.y,pointerId:99,isPrimary:true,button:0,...a.options}))}""",{'q':q,'options':options})
   idle=timings(p);shot('idle')
   cases={}
   for name,opts in [('orphan',{}),('right-button',{'button':2}),('secondary',{'isPrimary':False})]:
    orphan(A,opts);bad='Pallet A selected' in selected();cases[name]=bad;assert bad==before,(label,name,selected());reset()
   orphan(A,{});orphan(D,{'isPrimary':False});bad=not p.locator('#pause').is_disabled();cases['unowned-dispatch']=bad;assert bad==before;reset()
   if not mobile:
    ax,ay=absolute(A);bx,by=absolute(B);p.mouse.move(ax,ay);p.mouse.down();p.mouse.move(bx,by,steps=5);p.mouse.up()
    bad='Pallet B selected' in selected();cases['real-drag-cross-station']=bad;assert bad==before,(label,selected());reset()
    # Real mouse down on bay, then keyboard changes selection while held.
    mesh(A);enabled('#bay0');dx,dy=absolute(D);p.mouse.move(dx,dy);p.mouse.down();press('#B')
    dx,dy=absolute(D);p.mouse.move(dx,dy);p.mouse.up()
    bad=not p.locator('#pause').is_disabled();cases['changed-intent']=bad;assert bad==before,(label,selected());reset()
   shot('cancelled-station');print(label,'negative gesture cases',json.dumps(cases),flush=True)
   mesh(A);enabled('#bay0');mesh(D);enabled('#pause');press('#pause');shot('paused-transfer')
   frozen=p.locator('#ticks').inner_text();p.wait_for_timeout(250);assert p.locator('#ticks').inner_text()==frozen
   assert p.locator('#B').is_disabled()
   press('#resume');press('#B');enabled('#bay1');press('#pause');assert p.locator('#bay1').is_disabled()
   press('#resume');enabled('#bay1');press('#bay1')
   enabled('#repair');p.wait_for_function("document.querySelector('#completed').textContent==='1 / 3'");shot('fault');enabled('#repair');press('#repair')
   p.wait_for_function("document.querySelector('#reserve').textContent!=='available'")
   print(label,'repair accepted',flush=True)
   enabled('#C');press('#C');enabled('#bay0');press('#bay0')
   print(label,'C dispatch accepted',flush=True);enabled('#export')
   with p.expect_download() as dl:press('#export')
   record=json.loads(Path(dl.value.path()).read_text());assert record['completed']==['A','B','C'] and record['recoveries']==1
   shot('verified');assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
   renderer=view.evaluate("c=>{const gl=c.getContext('webgl2');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}")
   view.evaluate("c=>c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()")
   p.wait_for_function("document.querySelector('#graphics').textContent.startsWith('3D unavailable')");assert p.locator('#export').is_disabled()
   orphan(A,{});assert p.locator('#bay0').is_disabled()
   assert not errs and not ext,(errs,ext)
   row={'profile':label,'browser':browser.version,'renderer':renderer,'viewport':p.viewport_size,'dpr':1,'idleRafMs':idle,'negativeMutations':cases,'record':record,'errors':errs,'external':ext,'contextLossBlocked':True}
   rows.append(row);print(json.dumps(row),flush=True);(out/'browser-results.json').write_text(json.dumps(rows,indent=2));ctx.close()
 for mobile in ('desktop','mobile-reduced'):
  p,c=[r['record'] for r in rows if r['profile'].endswith(mobile)]
  for key in ['schema','completed','faultInjected','recoveries','toolInventory']:
   assert p[key]==c[key],(mobile,key)
 browser.close()
