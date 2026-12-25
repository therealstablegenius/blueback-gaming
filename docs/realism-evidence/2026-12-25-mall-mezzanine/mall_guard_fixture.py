"""Render matched architecture-only Three r170 snapshots from CPU geometry.json.
This is not a full-game screenshot or benchmark. Camera, lighting and non-guard assets fixed.
"""
import functools, json, pathlib, sys, threading, os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright
root=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else pathlib.Path(__file__).parent)
out=root/'evidence'; geometry=json.loads((out/'geometry.json').read_text())
template="""<!doctype html><html><style>html,body{margin:0;background:#d9cfc0;overflow:hidden}</style><canvas id="view"></canvas><script type="module">
import * as THREE from './axiom0-casino/floor/three.module.js';
const rows=await fetch('./boxes.json').then(r=>r.json());
const renderer=new THREE.WebGLRenderer({canvas:document.querySelector('canvas'),antialias:false,preserveDrawingBuffer:true});
renderer.setPixelRatio(1);renderer.setSize(innerWidth,innerHeight,false);renderer.toneMapping=THREE.ACESFilmicToneMapping;
const scene=new THREE.Scene(),fog=new THREE.Color(0xd9cfc0);scene.background=fog;scene.fog=new THREE.Fog(fog,26,120);
const hemi=new THREE.HemisphereLight(0xfff3df,0x6d6257,1.5),sun=new THREE.DirectionalLight(0xfff0d6,.9);
sun.position.set(3,20,6);scene.add(hemi,sun);
const groups=new Map();for(const r of rows){const k=JSON.stringify([r.color,r.roughness??.85,r.metalness??0]);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r);}
const box=new THREE.BoxGeometry(1,1,1),dummy=new THREE.Object3D();
for(const [k,rs] of groups){const [color,roughness,metalness]=JSON.parse(k);const m=new THREE.InstancedMesh(box,new THREE.MeshStandardMaterial({color,roughness,metalness}),rs.length);
rs.forEach((r,i)=>{dummy.position.set(r.x,r.y,r.z);dummy.scale.set(r.w,r.h,r.d);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix)});scene.add(m);}
const floor=new THREE.Mesh(new THREE.PlaneGeometry(16,32),new THREE.MeshStandardMaterial({color:0xc8c3b8,roughness:.48}));floor.rotation.x=-Math.PI/2;floor.position.z=-12;scene.add(floor);
const roof=new THREE.Mesh(new THREE.PlaneGeometry(17,32),new THREE.MeshStandardMaterial({color:0xcac5ba,roughness:.9,emissive:0x4a4032}));roof.rotation.x=Math.PI/2;roof.position.set(0,9.2,-12);scene.add(roof);
const camera=new THREE.PerspectiveCamera(innerWidth<innerHeight?80:68,innerWidth/innerHeight,.08,190);camera.rotation.order='YXZ';camera.position.set(0,1.7,-8);camera.rotation.set(.30,-.48,0);renderer.render(scene,camera);
window.result={calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,camera:{position:camera.position.toArray(),rotation:camera.rotation.toArray(),fov:camera.fov}};
</script></html>"""
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
results=[]
with sync_playwright() as pw:
 for row in geometry:
  rev,profile=row['revision'],row['profile'];touch=profile=='touch'
  (root/rev/'boxes.json').write_text(json.dumps(row['renderBoxes']))
  (root/rev/'guard-fixture.html').write_text(template)
  server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root/rev)))
  threading.Thread(target=server.serve_forever,daemon=True).start()
  browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--single-process','--no-zygote','--disable-gpu','--enable-unsafe-swiftshader'])
  try:
   pg=browser.new_page(viewport={'width':320 if touch else 480,'height':480 if touch else 360},device_scale_factor=1,has_touch=touch,is_mobile=touch)
   errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
   pg.goto('http://127.0.0.1:'+str(server.server_port)+'/guard-fixture.html',wait_until='load')
   pg.wait_for_function('window.result',polling=100,timeout=10000)
   data=pg.evaluate('window.result')
   pg.screenshot(path=str(out/f'fixture-{rev}-{profile}.jpg'),type='jpeg',quality=80,timeout=10000)
   assert not errors,errors
   results.append(dict(revision=rev,profile=profile,**data));(out/'fixture-results.json').write_text(json.dumps(results,indent=2))
   print(results[-1],flush=True)
  finally:browser.close();server.shutdown();server.server_close()
