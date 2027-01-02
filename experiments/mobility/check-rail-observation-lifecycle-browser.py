"""Actual existing Three.js rail marker render lifecycle, paired loopback-only fictional fixture."""
import json, os, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
HTML=b"""<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Rail lifecycle QA</title>
<canvas id="render" width="360" height="260"></canvas><output id="label"></output>
<script type="module">
import * as THREE from '/floor/three.module.js';
import {KCRailView} from '/floor/kc-rail-view.js';
const canvas=document.querySelector('canvas'),label=document.querySelector('output');
const renderer=new THREE.WebGLRenderer({canvas,antialias:false});
renderer.setSize(360,260);const scene=new THREE.Scene();
scene.add(new THREE.AmbientLight(0xffffff,2));const camera=new THREE.PerspectiveCamera(45,360/260,.1,120);camera.position.set(25,20,35);camera.lookAt(1,1.5,2);
const t=1800000000000,mark=(ts,source='LIVE')=>({source,id:'fictional-marker',lat:1,lon:2,heading_deg:45,ts_ms:ts,speed_mps:2,kind:'streetcar'});
const frame=(tracks,source='LIVE',state='AVAILABLE')=>({source,state,attribution:'Fictional QA only',tracks});
let next,requests=0;
const view=new KCRailView(scene,{toMeters:(x,z)=>({x,z})},()=>0,{fetcher:async url=>{if(url!=='/api/kc-rail')throw Error('Unexpected request');requests++;return {ok:true,json:async()=>next}},onStatus:s=>label.textContent=s});
view.setEnabled(true);
async function ingest(f){next=f;await view.poll();view.next=Infinity;}
function sample(now){view.update(now);renderer.render(scene,camera);return {count:view.models.size,children:view.group.children.length,state:view.state,status:label.textContent,buffer:view.tracks.length,drawCalls:renderer.info.render.calls,requests};}
const result={};await ingest(frame([mark(t)]));
result.fresh=sample(t);result.rollback=sample(t-10000);result.catchup=sample(t);
await ingest(frame([mark(t+1)]));result.refreshed=sample(t+1);result.expired=sample(t+30002);result.expiredRollback=sample(t+1000);
await ingest(frame([]));result.empty=sample(t+30002);
await ingest(frame([mark(t+30002,'GTFS_SIM')],'GTFS_SIM'));result.sim=sample(t+30002);result.simRollback=sample(t+20000);result.simCatchup=sample(t+30002);
view.setEnabled(false);result.disabled=sample(t+30002);
const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
result.info={renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unavailable',webgl:gl.getParameter(gl.VERSION),reduced:matchMedia('(prefers-reduced-motion: reduce)').matches};
window.qa=result;
window.qaFrame=async()=>{view.setEnabled(true);await ingest(frame([mark(t)]));return sample(t);};
window.qaRollback=()=>sample(t-10000);window.qaCatchup=()=>sample(t);
</script>"""
class Handler(SimpleHTTPRequestHandler):
 def do_GET(self):
  if self.path=='/':
   self.send_response(200);self.send_header('Content-Type','text/html');self.end_headers();self.wfile.write(HTML);return
  if self.path.startswith('/floor/'):self.path=self.path.replace('/floor/','/axiom0-casino/floor/',1)
  return super().do_GET()
 def log_message(self,*a):pass
def serve(root):
 s=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(Path(root).resolve())))
 threading.Thread(target=s.serve_forever,daemon=True).start()
 return f'http://127.0.0.1:{s.server_port}'
base=serve(os.environ['BB_RAIL_PARENT']);candidate=serve('.')
out=Path('rail-browser-evidence');out.mkdir(exist_ok=True);results=[]
with sync_playwright() as pw:
 kwargs=dict(headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 if os.environ.get('CHROMIUM_EXECUTABLE'):kwargs['executable_path']=os.environ['CHROMIUM_EXECUTABLE']
 browser=pw.chromium.launch(**kwargs)
 for name,mobile,viewport in [('desktop',False,{'width':1280,'height':800}),('touch-reduced',True,{'width':390,'height':844})]:
  for side,url in [('parent',base),('candidate',candidate)]:
   ctx=browser.new_context(viewport=viewport,device_scale_factor=1,has_touch=mobile,is_mobile=mobile,reduced_motion='reduce' if mobile else 'no-preference',service_workers='block')
   outbound=[];errors=[]
   ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url+'/') else (outbound.append('blocked non-loopback'),r.abort()))
   page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)));page.goto(url)
   page.wait_for_function('window.qa && window.qa.info')
   d=page.evaluate('window.qa')
   assert d['fresh']['count']==d['refreshed']['count']==1 and d['fresh']['drawCalls']==7
   assert d['rollback']['count']==d['expired']['count']==0 and d['rollback']['drawCalls']==0
   assert d['empty']['state']=='AVAILABLE' and d['empty']['count']==0
   assert d['sim']['count']==1 and d['sim']['status'].startswith('Schedule estimates')
   assert d['disabled']['count']==0 and d['disabled']['state']=='NOT_CONFIGURED'
   assert d['disabled']['requests']==4 and d['catchup']['requests']==1
   if side=='parent':
    assert d['catchup']['count']==d['expiredRollback']['count']==d['simCatchup']['count']==1
    assert d['rollback']['state']==d['expired']['state']=='AVAILABLE'
   else:
    assert d['catchup']['count']==d['expiredRollback']['count']==d['simCatchup']['count']==0
    assert d['rollback']['state']==d['expired']['state']==d['simRollback']['state']=='STALE'
   assert not errors and not outbound,(errors,outbound)
   page.evaluate('window.qaFrame()');page.evaluate('window.qaRollback()');page.evaluate('window.qaCatchup()');page.locator('canvas').screenshot(path=str(out/f'{side}-{name}-catchup.jpg'),type='jpeg',quality=75)
   results.append({'profile':name,'build':side,'browser':browser.version,'viewport':viewport,'dpr':1,'errors':errors,'nonLoopbackRequests':outbound,**d})
   ctx.close()
 browser.close()
(out/'paired-browser.json').write_text(json.dumps(results,indent=2)+'\n')
print(json.dumps([{'profile':r['profile'],'build':r['build'],**{k:r[k] for k in ['fresh','rollback','catchup','expired','expiredRollback','simCatchup']}} for r in results],indent=2))
