"""Loopback-only actual source scene geometry witness; no live sites."""
import json, os, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
PROBE = """
window.__ledgerFasciaQA=()=>{
 const bb=(o)=>{o.updateWorldMatrix(true,true);return new THREE.Box3().setFromObject(o,true)};
 const hit=(a,b)=>['x','y','z'].every(k=>Math.min(a.max[k],b.max[k])-Math.max(a.min[k],b.min[k])>1e-6);
 const row={samples:0,cartridgeHits:0,deckHits:0,guideHits:0,ledHits:0,minClearance:Infinity,racks:[]};
 for(const id of peers){
  const solids=rack[id].children.filter(o=>o.visible).map(bb),front=Math.min(...solids.map(b=>b.min.z)),item=cartridge[id],saved=item.position.clone();
  const label=scene.children.find(o=>o.isMesh&&o.geometry.type==='PlaneGeometry'&&o.position.x===rack[id].position.x&&o.position.y===2.25);
  const lamps=slots[id].map(bb),track=scene.getObjectByName('replica-'+id+'-rail');
  row.racks.push({id,z:rack[id].position.z,labelRelative:label.position.z-rack[id].position.z,ledRelative:slots[id][0].position.z-rack[id].position.z,base:bb(rack[id]).min.y,visibleSolids:solids.length});
  for(const o of track.children){if(o.name.endsWith('-deck')&&solids.some(a=>hit(a,bb(o))))row.deckHits++;if(o.name.endsWith('-guide')&&solids.some(a=>hit(a,bb(o))))row.guideHits++}
  const ds=[...Array.from({length:1001},(_,i)=>C.distance*i/1000),...Array.from({length:115},(_,i)=>i*C.MODEL.dt*C.MODEL.speed),C.MODEL.rackZ-C.MODEL.dockZ];
  for(const d of ds){const p=C.position(id,d);item.position.set(p.x,p.y,p.z);const parts=item.children.filter(o=>o.isMesh).map(bb);row.samples++;if(parts.some(b=>solids.some(a=>hit(a,b))))row.cartridgeHits++;
   if(parts.some(b=>lamps.some(a=>hit(a,b))))row.ledHits++;
   row.minClearance=Math.min(row.minClearance,front-Math.max(...parts.map(b=>b.max.z)));
  }
  item.position.copy(saved);item.updateWorldMatrix(true,true);
 }
 const gl=renderer.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info');
 return {...row,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,renderer:info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):'unavailable',webgl:gl.getParameter(gl.VERSION)};
};
"""
out=Path("ledger-fascia-evidence");out.mkdir(exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
 def do_GET(self):
  self.path=self.path.replace('/simulation-lab/','/casino-floor/',1)
  if self.path=='/casino-floor/ledger-room.js':
   data=(Path(self.directory)/'casino-floor/ledger-room.js').read_bytes()+PROBE.encode()
   self.send_response(200);self.send_header('Content-Type','text/javascript');self.end_headers();self.wfile.write(data);return
  super().do_GET()
 def log_message(self,*args):pass
def server(d):
 s=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(Path(d).resolve())));threading.Thread(target=s.serve_forever,daemon=True).start();return f'http://127.0.0.1:{s.server_port}'
old=server(os.environ['LEDGER_BASELINE']);new=server('dist-school-preview')
rows=[]
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for side,url in [('parent',old),('candidate',new)]:
  for profile,viewport,mobile in [('desktop',{'width':1280,'height':800},False),('touch-reduced',{'width':390,'height':844},True)]:
   ctx=browser.new_context(viewport=viewport,device_scale_factor=1,is_mobile=mobile,has_touch=mobile,reduced_motion='reduce' if mobile else 'no-preference',service_workers='block')
   external=[];errors=[]
   ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url+'/') else (external.append('blocked non-loopback'),r.abort()))
   page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
   page.goto(url+'/simulation-lab/ledger-room.html')
   page.wait_for_function("typeof window.__ledgerFasciaQA==='function' && document.querySelector('#graphics').textContent==='3D workspace ready'")
   row=page.evaluate('window.__ledgerFasciaQA()')
   assert row['samples']==2234 and row['ledHits']==0 and row['drawCalls']>0
   for r in row['racks']:
    assert abs(r['labelRelative']+.45)<1e-6 and abs(r['ledRelative']+.475)<1e-6 and abs(r['base'])<1e-6 and r['visibleSolids']==8
   if side=='parent':
    assert row['cartridgeHits']==36 and row['deckHits']==row['guideHits']==2 and abs(row['minClearance']+.045)<1e-6
   else:
    assert row['cartridgeHits']==row['deckHits']==row['guideHits']==0 and abs(row['minClearance']-.005)<1e-6
   assert not errors and not external
   page.locator('#view').screenshot(path=str(out/f'{side}-{profile}.jpg'),type='jpeg',quality=72)
   rows.append({'side':side,'profile':profile,'viewport':viewport,'browser':browser.version,'dpr':1,'pageErrors':errors,'nonLoopback':external,**row})
   ctx.close()
 browser.close()
for profile in ['desktop','touch-reduced']:
 a,b=[r for r in rows if r['profile']==profile]
 assert a['drawCalls']==b['drawCalls'] and a['triangles']==b['triangles']
(out/'scene-results.json').write_text(json.dumps(rows,indent=2)+'\n')
print(json.dumps(rows,indent=2))
