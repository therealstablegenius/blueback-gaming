"""Paired loopback-only browser witness; actual old/new Three view, fictional pose and injected clock."""
import json, os, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
HTML=b"""<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Local observed buffer lifecycle QA</title>
<canvas id="render" width="360" height="260"></canvas><output id="label"></output>
<script type="module">
import * as THREE from '/floor/three.module.js';
import {ObservedAirView} from '/floor/kmkc-air-view.js';
const canvas=document.querySelector('canvas'),label=document.querySelector('output');
const renderer=new THREE.WebGLRenderer({canvas,antialias:false});
renderer.setSize(360,260);const scene=new THREE.Scene();
scene.add(new THREE.AmbientLight(0xffffff,2));
const camera=new THREE.PerspectiveCamera(45,360/260,.1,100);camera.position.set(16,12,20);camera.lookAt(1,0,2);
const view=new ObservedAirView(scene,{toMeters:(a,b)=>({x:a,z:b})},400,{fetcher:()=>{throw Error('Do not poll');},onStatus:s=>label.textContent=s});
const t=1800000000000,marker=ts=>({source:'OBSERVED',id:'fictional-marker',lat:1,lon:2,alt_msl_m:400,heading_deg:90,ts_ms:ts,speed_mps:50,kind:'prop'});
const frame=(tracks,at=t)=>({source:'OBSERVED',state:'AVAILABLE',at,attribution:'Fictional QA only',tracks});
view.setEnabled(true);view.next=Infinity;view.buffer.ingest(frame([marker(t)]),t);
function sample(now){view.update(true,now);renderer.render(scene,camera);return {count:view.models.size,children:view.group.children.length,state:view.buffer.state,status:label.textContent,drawCalls:renderer.info.render.calls}}
window.qa={fresh:sample(t),rollback:sample(t-10000),catchup:sample(t)};
view.buffer.ingest(frame([marker(t)]),t);window.qa.refreshed=sample(t);
window.qa.expired=sample(t+45001);view.buffer.ingest(frame([],t+45001),t+45001);window.qa.empty=sample(t+45001);
view.setEnabled(false);window.qa.disabled=sample(t+45001);
const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
window.qa.info={renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unavailable',webgl:gl.getParameter(gl.VERSION),reduced:matchMedia('(prefers-reduced-motion: reduce)').matches};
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
base=serve(os.environ['BB_AIR_PARENT']);candidate=serve('.')
results=[]
with sync_playwright() as pw:
 kwargs=dict(headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 if os.environ.get('CHROMIUM_EXECUTABLE'):kwargs['executable_path']=os.environ['CHROMIUM_EXECUTABLE']
 browser=pw.chromium.launch(**kwargs)
 for name,mobile,viewport in [('desktop',False,{'width':1280,'height':800}),('touch-reduced',True,{'width':390,'height':844})]:
  for side,url in [('parent',base),('candidate',candidate)]:
   ctx=browser.new_context(viewport=viewport,device_scale_factor=1,has_touch=mobile,is_mobile=mobile,reduced_motion='reduce' if mobile else 'no-preference')
   outbound=[];errors=[]
   ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url+'/') else (outbound.append('blocked non-loopback'),r.abort()))
   page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)));page.goto(url)
   page.wait_for_function('window.qa && window.qa.info')
   d=page.evaluate('window.qa')
   assert d['fresh']['count']==d['refreshed']['count']==1 and d['fresh']['drawCalls']>0
   assert d['empty']['count']==d['disabled']['count']==0 and d['empty']['state']=='AVAILABLE'
   assert not errors and not outbound,(errors,outbound)
   if side=='parent':
    assert d['rollback']['count']==d['catchup']['count']==1 and d['expired']['state']=='AVAILABLE'
   else:
    assert d['rollback']['count']==d['catchup']['count']==0 and d['rollback']['drawCalls']==0
    assert d['rollback']['children']==0 and d['rollback']['state']==d['expired']['state']=='STALE'
    assert d['expired']['drawCalls']==0 and d['rollback']['status'].startswith('Observed feed stale')
   results.append({'profile':name,'build':side,'browser':browser.version,'viewport':viewport,'deviceScaleFactor':1,'errors':errors,'nonLoopbackRequests':outbound,**d})
   ctx.close()
 browser.close()
print(json.dumps(results,indent=2))
