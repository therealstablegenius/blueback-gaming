from pathlib import Path
from playwright.sync_api import sync_playwright
import json,time,sys,os,threading,subprocess
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit
from functools import partial
from io import BytesIO
import mimetypes
# Serve the built candidate, replacing only the exact 3D module for the baseline.
# Test hooks are in HTTP responses only; never in the shipped module.
dist=Path(os.environ.get("DIST_DIR","dist-casino")).resolve()
evidence=Path(os.environ.get("EVIDENCE_DIR","sunken-town-evidence")).resolve()
evidence.mkdir(parents=True,exist_ok=True)
baseline=os.environ.get("BASELINE_3D")
sources={"before":Path(baseline).read_text() if baseline else subprocess.check_output(["git","show","933ebdfae554bdfdb3c16215f8d565af8a7132b2:axiom0-casino/floor/sunken-town-3d.js"],text=True),"after":(dist/"casino-floor/sunken-town-3d.js").read_text()}
def instrument(source):
    hooks=[
        ("  // The 8 golden ciphers", """  window.__staticSig=(()=>{let h=2166136261,count=0,inst=0;const m=new THREE.Matrix4();for(const o of scene.children){if(!o.isInstancedMesh||o.name==='town-contact-occlusion')continue;count++;inst+=o.count;for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);for(const n of m.elements)h=Math.imul(h^Math.round(n*1e5),16777619)>>>0;}}return {h,count,inst};})();
  // The 8 golden ciphers"""),
        ("    camera.rotation.set(0, 0, 0);", "    if(window.__bbView){const v=window.__bbView;camera.position.set(v.x,v.y,v.z);yaw=v.yaw;pitch=v.pitch;}\n    camera.rotation.set(0, 0, 0);"),
        ("updateAnimated();renderer.render(scene, camera);","updateAnimated();renderer.render(scene, camera);window.__bbProbe={scene,camera,renderer,S};")
    ]
    for a,b in hooks:
        assert source.count(a)==1, f"Expected one test hook: {a}"
        source=source.replace(a,b)
    return source
class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*a,**kw):super().__init__(*a,directory=str(dist),**kw)
    def do_GET(self):
        path=urlsplit(self.path).path
        parts=path.split("/",2)
        if len(parts)==3 and parts[1] in sources:
            if parts[2]=="casino-floor/sunken-town-3d.js":
                payload=instrument(sources[parts[1]]).encode()
                self.send_response(200);self.send_header("Content-Type","text/javascript; charset=utf-8");self.send_header("Content-Length",str(len(payload)));self.end_headers();self.wfile.write(payload);return
            self.path="/"+parts[2]+(("?"+urlsplit(self.path).query) if urlsplit(self.path).query else "")
        super().do_GET()
    def log_message(self,*a):pass
http=ThreadingHTTPServer(("127.0.0.1",0),Handler)
threading.Thread(target=http.serve_forever,daemon=True).start()
origin=f"http://127.0.0.1:{http.server_port}/"
profiles=[('desktop-low',1024,640,False,True,'low'),('mobile-low',390,844,True,True,'low'),('desktop-high',800,480,False,True,'high')]
views=[('bank',-5.5,-117.5,21,2.1,-.21),('street',0,-113,21,3.14,-.17)]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--autoplay-policy=user-gesture-required'])
 res=[]
 for var in ['before','after']:
  for name,w,h,touch,rm,q in profiles:
   c=b.new_context(viewport={'width':w,'height':h},has_touch=touch,is_mobile=touch,device_scale_factor=1,reduced_motion='reduce' if rm else 'no-preference')
   pg=c.new_page();pg.add_init_script('''{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=fn=>setTimeout(()=>raf(fn),120);let seed=12345;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;}''')
   pg.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin) and r.request.resource_type!='media' else r.abort())
   errors=[];pg.on('pageerror',lambda e:errors.append(str(e))); rec={'variant':var,'profile':name,'resolution':[w,h],'quality':q,'checks':{},'errors':errors}
   hit='e=>{const r=e.getBoundingClientRect(),a=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return !!a&&(a===e||e.contains(a))}'
   try:
    pg.goto(f'{origin}{var}/casino-floor/sunken-town.html?quality={q}',wait_until='domcontentloaded')
    pg.locator('#dive3dBtn').click(timeout=8000);pg.wait_for_function('window.__bbProbe && document.querySelector("#gl canvas")',timeout=20000)
    rec['checks']['boot']=True
    rec['checks']['stage_inert']=pg.locator('#stage').evaluate('e=>e.inert')
    for k in ['d3exit','d3up','d3fwd','d3down']:rec['checks']['hit_'+k]=pg.locator('#'+k).evaluate(hit)
    rec['static']=pg.evaluate('window.__staticSig')
    rec['surface']=pg.evaluate("""()=>{const {renderer:r,scene:s}=__bbProbe,g=r.getContext(),d=g.getExtension('WEBGL_debug_renderer_info');return {renderer:d?g.getParameter(d.UNMASKED_RENDERER_WEBGL):'unknown',buffer:[r.domElement.width,r.domElement.height],calls:r.info.render.calls,triangles:r.info.render.triangles,geometries:r.info.memory.geometries,textures:r.info.memory.textures,shadowCount:s.getObjectByName('town-contact-occlusion')?.count||0}}""")
    start=pg.evaluate('__bbProbe.camera.position.y')
    if touch:
      session=c.new_cdp_session(pg);r=pg.locator('#d3down').bounding_box();x=r['x']+r['width']/2;y=r['y']+r['height']/2
      session.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y,'id':1}]});pg.wait_for_timeout(800);session.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    else:pg.keyboard.down('f');pg.wait_for_timeout(800);pg.keyboard.up('f')
    pg.wait_for_timeout(350);a=pg.evaluate('__bbProbe.camera.position.y');pg.wait_for_timeout(500);end=pg.evaluate('__bbProbe.camera.position.y')
    rec['move']=[start,a,end];rec['checks']['sink_release']=a<start-.1 and abs(end-a)<.05
    for label,x,y,z,yaw,pitch in views:
      pg.evaluate('(v)=>window.__bbView=v',dict(x=x,y=y,z=z,yaw=yaw,pitch=pitch))
      pg.wait_for_timeout(1200)
      snap=pg.evaluate("""()=>{const {renderer:r,scene:s,camera:c}=__bbProbe,o=s.getObjectByName('town-contact-occlusion');return {calls:r.info.render.calls,triangles:r.info.render.triangles,geometries:r.info.memory.geometries,textures:r.info.memory.textures,count:o?.count||0,camera:c.position.toArray(),shadow:o?{depthWrite:o.material.depthWrite,texture:[o.material.map.image.width,o.material.map.image.height],opacity:o.material.opacity,visible:o.visible}:null}}""")
      rec[label]=snap
      pg.screenshot(path=str(evidence/f'{var}-{name}-{label}.png'),timeout=20000)
    pg.evaluate('window.__bbView=null')
    pg.locator('#d3exit').click(timeout=5000)
    rec['checks']['return_story']=not pg.locator('#stage').evaluate('e=>e.inert') and pg.locator('#gl canvas').count()==0 and pg.evaluate('document.activeElement.id')=='dive3dBtn'
   except Exception as e:rec['failure']=str(e)
   res.append(rec);print(json.dumps(rec),flush=True);c.close()
 b.close()
(evidence/'report.json').write_text(json.dumps(res,indent=2))
http.shutdown()
assert len(res)==6
for r in res:
    assert not r.get('failure') and not r['errors'] and len(r['checks'])==8 and all(r['checks'].values()),r
for name,*_ in profiles:
    a,b=(next(x for x in res if x['profile']==name and x['variant']==v) for v in ('before','after'))
    assert a['static']==b['static'],(name,'existing instances')
    assert a['surface']['calls']==b['surface']['calls'] and a['surface']['triangles']==b['surface']['triangles'],(name,'surface')
    for view,*_ in views:
        assert b[view]['count']==17 and a[view]['count']==0,(name,view,'contact count')
        assert b[view]['calls']-a[view]['calls']==1 and b[view]['triangles']-a[view]['triangles']==34,(name,view,'draw budget')
        assert b[view]['geometries']-a[view]['geometries']==1 and b[view]['textures']-a[view]['textures']==1,(name,view,'resources')
        assert b[view]['shadow']['texture']==[64,64] and not b[view]['shadow']['depthWrite']
print("PASS 48 interaction assertions; six camera pairs preserve static instances and bounded draw budget.")
