"""Actual source scene and input QA on the isolated school preview. Fixture only."""
import json, os, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
PROBE = """
window.__packetQA=()=>{
 const bb=o=>{o.updateWorldMatrix(true,true);return new THREE.Box3().setFromObject(o,true)};
 const isBox=(o,w,h,d)=>o.geometry?.parameters?.width===w&&o.geometry.parameters.height===h&&o.geometry.parameters.depth===d;
 const rail=bb(scene.children.find(o=>isBox(o,6.25,.035,.052)&&o.position.z===-.22));
 const guards=scene.children.filter(o=>isBox(o,1.66,.07,.035)||isBox(o,.045,.55,.70)).map(bb);
 const overlap=(a,b,k)=>Math.min(a.max[k],b.max[k])-Math.max(a.min[k],b.min[k]);
 const orig=s,row={samples:0,hover:0,penetration:0,maxAbsGap:0,maxDepth:0,minX:Infinity,minZ:Infinity};
 try {
 s=C.create('missing');
 function sample(){visuals();const foot=bb(packet.children[0]),gap=foot.min.y-rail.max.y;row.samples++;row.maxAbsGap=Math.max(row.maxAbsGap,Math.abs(gap));if(gap>1e-6)row.hover++;
 row.minX=Math.min(row.minX,overlap(foot,rail,'x'));row.minZ=Math.min(row.minZ,overlap(foot,rail,'z'));
 let depth=0;for(const b of packet.children.filter(o=>o.visible).map(bb))for(const a of guards){const v=['x','y','z'].map(k=>overlap(a,b,k));if(v.every(x=>x>1e-6))depth=Math.max(depth,Math.min(...v));}
 if(depth)row.penetration++;row.maxDepth=Math.max(row.maxDepth,depth);}
 const go=a=>{if(!C.act(s,a))throw Error('invalid fixture');while(s.active){C.tick(s);sample()}};
 sample();go('toReview');C.act(s,'inspect');go('returnPacket');C.act(s,'repair');go('toReview');
 } finally{s=orig;visuals();draw()}
 const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
 return {...row,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null,webgl:gl.getParameter(gl.VERSION)};
};
"""
class Handler(SimpleHTTPRequestHandler):
 def do_GET(self):
  self.path=self.path.replace('/simulation-lab/','/casino-floor/',1)
  if self.path=='/casino-floor/accountability.js':
   data=(Path(self.directory)/'casino-floor/accountability.js').read_bytes()+PROBE.encode()
   self.send_response(200);self.send_header('Content-Type','text/javascript');self.end_headers();self.wfile.write(data);return
  super().do_GET()
 def log_message(self,*a):pass
def serve(root):
 s=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(Path(root).resolve())))
 threading.Thread(target=s.serve_forever,daemon=True).start()
 return f'http://127.0.0.1:{s.server_port}'
out=Path('corrections-packet-evidence');out.mkdir(exist_ok=True)
base=serve(os.environ['CORRECTIONS_PARENT']);cand=serve('dist-school-preview');rows=[]
def timing(p,n=60):
 return p.evaluate("""n=>new Promise(resolve=>{const a=[];let prev,skip=10;function f(t){if(skip-->0){requestAnimationFrame(f);return}if(prev!==undefined)a.push(t-prev);prev=t;if(a.length<n)requestAnimationFrame(f);else{a.sort((x,y)=>x-y);resolve([.5,.95,.99].map(q=>+a[Math.ceil(q*a.length)-1].toFixed(1)))}}requestAnimationFrame(f)})""",n)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for profile,mobile,size in [('desktop',False,{'width':1280,'height':800}),('touch-reduced',True,{'width':390,'height':844})]:
  for side,url in [('parent',base),('candidate',cand)]:
   ctx=b.new_context(viewport=size,device_scale_factor=1,is_mobile=mobile,has_touch=mobile,reduced_motion='reduce' if mobile else 'no-preference',accept_downloads=True,service_workers='block')
   p=ctx.new_page();p.set_default_timeout(45000);errs=[];ext=[]
   ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url+'/') else (ext.append('blocked non-loopback'),r.abort()))
   p.on('pageerror',lambda e:errs.append(str(e)))
   p.goto(url+'/simulation-lab/');p.get_by_text('Corrections accountability',exact=True).click();p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace ready' && typeof window.__packetQA==='function'")
   geo=p.evaluate('window.__packetQA()'); assert geo['samples']==361 and geo['minX']>.89 and geo['minZ']>.0519 and geo['drawCalls']>0
   if side=='parent':assert geo['hover']==361 and geo['penetration']==328 and abs(geo['maxAbsGap']-.0221)<1e-6
   else:assert geo['hover']==geo['penetration']==0 and geo['maxAbsGap']<1e-6
   idle=timing(p); p.locator('#view').screenshot(path=out/f'{side}-{profile}-initial.jpg',type='jpeg',quality=75)
   def press(id):
    if mobile:p.locator(id).tap()
    else:p.locator(id).focus();p.keyboard.press('Space')
   def mesh(x):
    pos=p.locator('#view').evaluate("""async (c,x)=>{const T=await import('./three.module.js');const w=c.clientWidth,h=c.clientHeight,k=Math.max(1,1.35/(w/h)),cam=new T.PerspectiveCamera(41,w/h,.1,80);cam.position.set(0,4.35*k,7.4*k);cam.lookAt(0,1.36,-.1);cam.updateMatrixWorld(true);const point=new T.Vector3(x,1.55,.73).project(cam);return {x:(point.x+1)*w/2,y:(1-point.y)*h/2}}""",x)
    if mobile:p.locator('#view').tap(position=pos)
    else:p.locator('#view').click(position=pos)
   def wait(sel,t):p.wait_for_function("([s,t])=>document.querySelector(s).textContent===t",arg=[sel,t])
   # Actual station touch/click, keyboard/DOM alternative, pause, missing marker and return.
   assert p.locator('#inspect').is_disabled() and p.locator('#export').is_disabled()
   mesh(-2.2);wait('#packet','IN TRANSIT');press('#pause');wait('#packet','PAUSED');tick=p.locator('#ticks').inner_text();p.wait_for_timeout(250);assert p.locator('#ticks').inner_text()==tick;press('#resume')
   active=timing(p,30);wait('#packet','Sealed request at review');mesh(0);wait('#review','INCOMPLETE · return for correction');assert p.locator('#sendSummary').is_disabled()
   p.locator('#view').screenshot(path=out/f'{side}-{profile}-fault.jpg',type='jpeg',quality=75)
   mesh(0);wait('#packet','Sealed request at intake');press('#repair');mesh(-2.2);wait('#packet','Sealed request at review');mesh(0);wait('#review','VERIFIED · request remains private');mesh(0);wait('#summary','Summary at response');mesh(2.2);wait('#summary','RECEIPT ACKNOWLEDGED');press('#record')
   with p.expect_download() as e:press('#export')
   report=json.loads(Path(e.value.path()).read_text());assert report['fixedTicks']==480 and report['repaired'] and report['privateRecordRemainedAtReview'] and report['synthetic']
   p.locator('#view').screenshot(path=out/f'{side}-{profile}-verified.jpg',type='jpeg',quality=75)
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
   p.locator('#view').evaluate("c=>c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()");wait('#graphics','3D workspace unavailable');assert p.locator('#export').is_disabled() and p.locator('#reset').is_disabled()
   p.reload();wait('#graphics','3D workspace ready');assert p.locator('#export').is_disabled() and p.locator('#packet').inner_text()=='Sealed request at intake'
   assert not errs and not ext,(errs,ext)
   row={'side':side,'profile':profile,'viewport':size,'dpr':1,'browser':b.version,'idleRafMs':idle,'activeAndPossibleDockRafMs':active,'idleSamples':60,'activeSamples':30,'realStationInput':True,'paused':True,'contextLossBlockedExport':True,'reloadFreshExercise':True,'record':report,'pageErrors':errs,'nonLoopback':ext,**geo}
   rows.append(row);(out/'results.json').write_text(json.dumps(rows,indent=2)+'\n');print(profile,side,geo,idle,active,flush=True);ctx.close()
 for profile in ['desktop','touch-reduced']:
  a,c=[r for r in rows if r['profile']==profile]
  # Real pause presses occur at different wall-time ticks; require each hold
  # to stop ticks, and compare all deterministic milestones and report fields.
  def semantic(r):
   record=dict(r['record']); events=record.pop('events')
   controls=[e for e in events if e['action'] in ('pause','resume')]
   assert [e['action'] for e in controls]==['pause','resume'] and controls[0]['tick']==controls[1]['tick']
   return record,[e for e in events if e['action'] not in ('pause','resume')]
  assert semantic(a)==semantic(c) and a['drawCalls']==c['drawCalls'] and a['triangles']==c['triangles']
 b.close()
