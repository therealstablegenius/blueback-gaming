"""Paired local school preview test. No external traffic. Append a read-only probe to
the served law module in this test only, measuring actual room meshes after draws."""
import json,os,sys,threading,platform
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
OUT=Path(os.environ.get('LAW_EVIDENCE','law-packet-evidence'));OUT.mkdir(exist_ok=True)
PROBE="""
window.__lawPacketProbe=()=>{
 const bounds=o=>{o.updateWorldMatrix(true,true);return new THREE.Box3().setFromObject(o,true);};
 const cartDeck=cart.children.find(o=>o.geometry?.parameters?.width===.88&&o.geometry.parameters.height===.09);
 const archiveDeck=scene.children.find(o=>o.geometry?.parameters?.width===.60&&o.geometry.parameters.height===.08);
 const rows={};for(const id of ['A','B']){
  const p=packets[id],carried=s.carried===id,support=carried?cartDeck:archiveDeck,pb=bounds(p),db=bounds(support);
  rows[id]={kind:carried?'cart':'archive',gapM:pb.min.y-db.max.y,
    edgeM:Math.min(pb.min.x-db.min.x,db.max.x-pb.max.x,pb.min.z-db.min.z,db.max.z-pb.max.z),
    sealed:seals[id].visible,z:p.position.z,stage:s.packets[id]};
 }
 return {rows,position:s.z,carried:s.carried,recorded:s.recorded,ticks:s.ticks,dirty};
};
"""
class Handler(SimpleHTTPRequestHandler):
 def do_GET(self):
  self.path=self.path.replace('/simulation-lab/','/casino-floor/',1)
  if self.path=='/casino-floor/law-room.js':
   data=(Path(self.directory)/'casino-floor/law-room.js').read_text()+PROBE
   body=data.encode();self.send_response(200);self.send_header('Content-Type','text/javascript');self.send_header('Content-Length',str(len(body)));self.end_headers();self.wfile.write(body)
  else:super().do_GET()
 def log_message(self,*args):pass
def server(path):
 s=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=path));threading.Thread(target=s.serve_forever,daemon=True).start();return f'http://127.0.0.1:{s.server_port}'
urls={'baseline':server(os.environ.get('LAW_BASELINE','../baseline/dist-school-preview')),'candidate':server('dist-school-preview')}
def timing(p):
 return p.evaluate("""() => new Promise(resolve=>{let a=[],prev;function f(t){if(prev!==undefined)a.push(t-prev);prev=t;if(a.length<24)requestAnimationFrame(f);else{a.sort((x,y)=>x-y);resolve([.5,.95,.99].map(q=>+a[Math.ceil(q*a.length)-1].toFixed(1)))}}requestAnimationFrame(f)})""")
def frame(p):
 p.evaluate("() => new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
 return p.evaluate("window.__lawPacketProbe()")
results=[]
with sync_playwright() as pw:
 kw=dict(headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 if os.environ.get('CHROMIUM_EXECUTABLE'):kw['executable_path']=os.environ['CHROMIUM_EXECUTABLE']
 browser=pw.chromium.launch(**kw)
 for mobile in (False,True):
  profile='mobile-touch-reduced' if mobile else 'desktop'
  order=['B','A'] if mobile else ['A','B'];size={'width':390,'height':844} if mobile else {'width':1280,'height':800}
  reports={}
  for label,url in urls.items():
   ctx=browser.new_context(viewport=size,device_scale_factor=1,has_touch=mobile,is_mobile=mobile,reduced_motion='reduce' if mobile else 'no-preference',accept_downloads=True)
   p=ctx.new_page();p.set_default_timeout(60000);errs=[];external=[];measure=[]
   p.on('pageerror',lambda e:errs.append(str(e)))
   p.route('**/*',lambda route:route.continue_() if route.request.url.startswith(url+'/') else (external.append(route.request.url),route.abort()))
   p.goto(url+'/simulation-lab/law-room.html')
   p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace ready'&&typeof window.__lawPacketProbe==='function'")
   def press(sel):
    if mobile:p.locator(sel).tap()
    else:p.locator(sel).focus();p.keyboard.press('Space')
   def at(d):p.wait_for_function("(d)=>document.querySelector('#dock').textContent===d",arg=d)
   def sample(stage,carried=None,sealed=None):
    p.wait_for_function("(id)=>window.__lawPacketProbe().carried===id&&!window.__lawPacketProbe().dirty",arg=carried)
    q=frame(p);assert q['carried']==carried
    for id,r in q['rows'].items():
     expected=0 if label=='candidate' else (.0402 if r['kind']=='cart' else .0352)
     assert abs(r['gapM']-expected)<1e-6,(stage,id,r,expected)
     assert r['edgeM']>.016,(stage,id,r)
     assert r['sealed']==(r['stage'] in ['reviewed','returned']),r
    measure.append({'stage':stage,**q})
   def shot(stage):p.locator('#view').screenshot(path=OUT/f'{profile}-{label}-{stage}.png')
   renderer=p.locator('#view').evaluate("c=>{const gl=c.getContext('webgl2');const ext=gl.getExtension('WEBGL_debug_renderer_info');return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)}")
   press('#detail');sample('archive-start');shot('archive-start');idle=timing(p)
   assert p.locator('#record').is_disabled() and p.locator('#review').is_disabled()
   for i,id in enumerate(order):
    press('#take'+id);sample('load-'+id,id);press('#toReview')
    if i==0:
     p.wait_for_function("Number(document.querySelector('#position').textContent)<1.5 && document.querySelector('#dock').textContent==='in aisle'")
     press('#pause');pos=p.locator('#position').inner_text();sample('paused-'+id,id);p.wait_for_timeout(300)
     assert p.locator('#position').inner_text()==pos and p.locator('#review').is_disabled()
     shot('outbound-pause');press('#toReview');active=timing(p)
    at('review');sample('review-dock-'+id,id);press('#review');sample('sealed-'+id,id);shot('review-sealed-'+id)
    press('#toArchive');at('archive');sample('archive-dock-'+id,id);press('#store');sample('stored-'+id)
   press('#record');sample('recorded');shot('archive-complete')
   with p.expect_download() as event:press('#export')
   log=json.loads(Path(event.value.path()).read_text());reports[label]=log
   assert log['recorded'] and log['trainingOnly'] and log['packets']=={'A':'returned','B':'returned'} and abs(log['distanceM']-20)<1e-8
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
   press('#reset');sample('reset');assert p.locator('#record').is_disabled()
   p.locator('#view').evaluate("c=>c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()")
   p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace unavailable'")
   assert p.locator('#export').is_disabled() and p.locator('#reset').is_disabled()
   assert not errs and not external,(errs,external)
   row={'label':label,'profile':profile,'order':order,'browser':browser.version,'renderer':renderer,'resolution':size,'dpr':1,'idleRafMs':idle,'activeWindowRafMs':active,'samples':24,'localReport':log,'pause':True,'contextLossBlocked':True,'errors':len(errs),'external':len(external),'measurements':measure}
   results.append(row);(OUT/'results.json').write_text(json.dumps(results,indent=2));print(json.dumps({k:v for k,v in row.items() if k!='measurements'}),flush=True);ctx.close()
  assert reports['baseline']==reports['candidate'],reports
 browser.close()
print('PASS: paired reports identical; actual rendered geometry; HOST '+platform.platform(),flush=True)
