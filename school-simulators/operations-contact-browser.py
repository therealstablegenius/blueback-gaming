"""Loopback actual source scene + real mouse/touch actions, exact parent vs reserve."""
import json, math, os, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
PROBE=r"""
window.__opsContactQA=()=>{
 const bb=o=>{o.updateWorldMatrix(true,true);return new THREE.Box3().setFromObject(o,true)};
 const is=(o,w,h,d)=>o.geometry?.parameters?.width===w&&o.geometry.parameters.height===h&&o.geometry.parameters.depth===d;
 const deck=bb(scene.children.find(o=>is(o,7.56,.15,4.48))),pads=scene.children.filter(o=>is(o,.62,.03,.58)).map(bb);
 const ov=(a,b,k)=>Math.min(a.max[k],b.max[k])-Math.max(a.min[k],b.min[k]);
 const original=s,row={samples:0,hover:0,maxAbsGap:0,maxHookGap:0,minOverlapX:Infinity,minOverlapZ:Infinity};
 try{
 for(let bay=0;bay<2;bay++){
 s=C.create(true);C.select(s,'B');C.dispatch(s,bay);for(let i=0;i<90;i++)C.tick(s);
 function sample(){
  visuals();const q=C.cranePose(s);
  C.cartridgePositions(s).forEach((p,i)=>{
   const b=bb(tools[i]),sup=pads.find(k=>p[0]>=k.min.x&&p[0]<=k.max.x&&p[2]>=k.min.z&&p[2]<=k.max.z)||deck;
   const same=(v)=>Math.abs(p[0]-v[0])<1e-8&&Math.abs(p[2]-v[2])<1e-8;
   const carried=q.engaged&&((s.transfer?.elapsed??0)<30?i===bay:i===2);
   if(carried)row.maxHookGap=Math.max(row.maxHookGap,Math.abs(bb(hook).min.y-b.max.y));
   if(!carried&&[C.toolAt(0),C.toolAt(1),C.RESERVE,C.QUARANTINE].some(same)){
   const gap=b.min.y-sup.max.y;row.samples++;if(gap>1e-7)row.hover++;row.maxAbsGap=Math.max(row.maxAbsGap,Math.abs(gap));row.minOverlapX=Math.min(row.minOverlapX,ov(b,sup,'x'));row.minOverlapZ=Math.min(row.minOverlapZ,ov(b,sup,'z'));}
  });
 }
 sample();C.recover(s);for(let i=0;i<=60;i++){sample();if(i<60)C.tick(s)}
 if(s.tick!==150||s.repairCount!==1||s.jobs.B.remaining!==115)throw Error('fixture changed');
 }
 }finally{s=original;visuals();draw()}
 const gl=renderer.getContext();return {...row,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,renderer:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),webgl:gl.getParameter(gl.VERSION)};
};
"""
class Handler(SimpleHTTPRequestHandler):
 def do_GET(self):
  self.path=self.path.replace('/simulation-lab/','/casino-floor/',1)
  if self.path=='/casino-floor/workshop.js':
   b=(Path(self.directory)/'casino-floor/workshop.js').read_bytes()+('\n'+PROBE).encode()
   self.send_response(200);self.send_header('Content-Type','text/javascript');self.send_header('Content-Length',str(len(b)));self.end_headers();self.wfile.write(b)
  else:super().do_GET()
 def log_message(self,*args):pass
def server(d):
 s=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=d));threading.Thread(target=s.serve_forever,daemon=True).start();return f'http://127.0.0.1:{s.server_port}'
out=Path('ops-contact-evidence');out.mkdir(exist_ok=True)
base=server(os.environ['OPS_PARENT']);cand=server('dist-school-preview')
def timings(p,n=60):
 return p.evaluate("""n=>new Promise(resolve=>{let prev,skip=4,a=[];function f(t){if(skip-->0){requestAnimationFrame(f);return}if(prev!==undefined)a.push(t-prev);prev=t;if(a.length<n)requestAnimationFrame(f);else{a.sort((x,y)=>x-y);resolve([.5,.95,.99].map(q=>+a[Math.ceil(q*a.length)-1].toFixed(1)))}}requestAnimationFrame(f)})""",n)
rows=[]
with sync_playwright() as w:
 browser=w.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for mobile in (False,True):
  for before,url in [(True,base),(False,cand)]:
   label=('parent' if before else 'candidate')+('-touch-reduced' if mobile else '-desktop')
   ctx=browser.new_context(viewport={'width':390,'height':844} if mobile else {'width':1280,'height':800},device_scale_factor=1,has_touch=mobile,is_mobile=mobile,reduced_motion='reduce' if mobile else 'no-preference',accept_downloads=True,service_workers='block')
   ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url+'/') else r.abort())
   p=ctx.new_page();p.set_default_timeout(45000);errs=[];ext=[];p.on('pageerror',lambda e:errs.append(str(e)));p.on('request',lambda r:ext.append(r.url) if not r.url.startswith(url+'/') else None)
   p.goto(url+'/simulation-lab/');p.locator('a[href="/simulation-lab/workshop.html"]').first.click()
   p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace ready'")
   view=p.locator('#view')
   def enabled(id):p.wait_for_function("(id)=>!document.querySelector(id).disabled",arg=id,timeout=45000)
   def press(id):
    if mobile:p.locator(id).tap()
    else:p.locator(id).focus();p.keyboard.press('Space')
   def mesh(pos):
    view.scroll_into_view_if_needed()
    q=view.evaluate("""async (c,pos)=>{const T=await import('./three.module.js');const w=c.clientWidth,h=c.clientHeight,k=Math.max(1,1.45/(w/h)),cam=new T.PerspectiveCamera(40,w/h,.1,80);cam.position.set(0,5.8*k,8.5*k);cam.lookAt(0,1.45,0);cam.updateMatrixWorld(true);const point=new T.Vector3(...pos).project(cam);return {x:(point.x+1)*w/2,y:(1-point.y)*h/2}}""",pos)
    if mobile:view.tap(position=q)
    else:view.click(position=q)
   def shot(suffix):view.screenshot(path=out/(label+'-'+suffix+'.jpg'),quality=75)
   geo=p.evaluate('window.__opsContactQA()');assert geo['samples']==308 and geo['hover']==(308 if before else 0)
   assert geo['maxHookGap']<1e-7 and geo['minOverlapX']>0 and geo['minOverlapZ']>0
   idle=timings(p);shot('initial')
   mesh([-2.4,1.53,1.76]);enabled('#bay0');mesh([-1.35,1.53,.60]);enabled('#pause');press('#pause')
   frozen=p.locator('#ticks').inner_text();p.wait_for_timeout(250);assert p.locator('#ticks').inner_text()==frozen
   assert p.locator('#B').is_disabled();press('#resume')
   active=timings(p,30)
   press('#B');enabled('#bay1');press('#bay1')
   enabled('#repair');p.wait_for_function("document.querySelector('#completed').textContent==='1 / 3'");shot('fault');enabled('#repair');press('#repair')
   enabled('#C');press('#C');enabled('#bay0');press('#bay0');enabled('#export')
   with p.expect_download() as dl:press('#export')
   record=json.loads(Path(dl.value.path()).read_text());assert record['completed']==['A','B','C'] and record['recoveries']==1 and record['faultInjected']
   shot('verified');assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
   view.evaluate("c=>c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()")
   p.wait_for_function("document.querySelector('#graphics').textContent.startsWith('3D unavailable')");assert p.locator('#export').is_disabled() and p.locator('#reset').is_disabled()
   p.reload();p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace ready'");assert p.locator('#export').is_disabled() and p.locator('#completed').inner_text()=='0 / 3'
   assert not errs and not ext,(errs,ext)
   row={'profile':label,'browser':browser.version,'viewport':p.viewport_size,'dpr':1,'idleRafMs':idle,'activeOrDockRafMs':active,'record':record,'errors':errs,'external':ext,'contextLossBlocked':True,'reloadFresh':True,'pauseFrozen':True,'stationInput':True,**geo}
   rows.append(row);print(label,json.dumps(row),flush=True);(out/'results.json').write_text(json.dumps(rows,indent=2));ctx.close()
 for profile in ('desktop','touch-reduced'):
  a,b=[r for r in rows if r['profile'].endswith(profile)]
  for key in ['schema','completed','faultInjected','recoveries','toolInventory']:assert a['record'][key]==b['record'][key],(profile,key)
  assert a['calls']==b['calls'] and a['triangles']==b['triangles']
 browser.close()
