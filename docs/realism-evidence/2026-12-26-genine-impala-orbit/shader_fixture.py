from playwright.sync_api import sync_playwright
from pathlib import Path
import os
Path("evidence").mkdir(exist_ok=True)
import functools, http.server, threading, json
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
servers=[]
for name,port in [('before',8777),('after',8778)]:
 s=http.server.ThreadingHTTPServer(('127.0.0.1',port),functools.partial(Quiet,directory=str(Path(name)/'public')));threading.Thread(target=s.serve_forever,daemon=True).start();servers.append(s)
results={}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN'),headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for name,port in [('before',8777),('after',8778)]:
  page=b.new_page(viewport={'width':430,'height':430});errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(f'http://127.0.0.1:{port}/genine/index.html')
  metrics=page.evaluate("""async () => {
   const T=await import('/casino-floor/three.module.js'), {buildImpala}=await import('/genine/impala.js');
   const {car,update}=buildImpala(T);
   const wheels=car.children.filter(o=>o.isGroup);
   car.updateMatrixWorld(true);
   const bounds=wheels.map(w=>new T.Box3().setFromObject(w,true));
   const carMeshes=[]; car.traverse(o=>{if(o.isMesh)carMeshes.push(o)});
   const triangles=carMeshes.reduce((n,m)=>n+(m.geometry.index?.count??m.geometry.attributes.position.count)/3,0);
   const groundGap=bounds.map(b=>b.min.y);
   const radius=(bounds[0].max.y-bounds[0].min.y)/2;
   update({z:100,phase:'drive',braking:false});
   const rollingDistance=radius*wheels[0].rotation.x;
   const n=256,canvas=document.createElement('canvas');document.body.appendChild(canvas);
   const renderer=new T.WebGLRenderer({canvas,antialias:false,preserveDrawingBuffer:true});
   renderer.setSize(n,n);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.4;
   const scene=new T.Scene();scene.background=new T.Color(0x202020);
   const camera=new T.PerspectiveCamera(40,1,.1,10);camera.position.set(0,0,4);
   const paint=carMeshes.find(m=>m.material.uniforms?.metal?.value===.42).material;
   scene.add(new T.Mesh(new T.SphereGeometry(1,64,32),paint));
   function sample(roll){camera.lookAt(0,0,0);camera.rotateZ(roll);renderer.render(scene,camera);const gl=renderer.getContext(),data=new Uint8Array(n*n*4);gl.readPixels(0,0,n,n,gl.RGBA,gl.UNSIGNED_BYTE,data);return data;}
   const first=sample(0),rot=sample(Math.PI/2);
   let sum=0, count=0,max=0;
   // camera roll rotates the image; compare corresponding central surface pixels
   for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    if(Math.hypot(x+.5-n/2,y+.5-n/2)>70)continue;
    const i=(y*n+x)*4,j=((n-1-x)*n+y)*4;
    for(let c=0;c<3;c++){const d=Math.abs(first[i+c]-rot[j+c]);sum+=d;count++;max=Math.max(max,d);}
   }
   renderer.dispose();
   return {three:T.REVISION,meshCount:carMeshes.length,triangles,wheelCount:wheels.length,groundGap,radius,rollingDistance,rollMeanAbsoluteRGB:sum/count,rollMaxRGB:max,comparedChannels:count};
  }""")
  metrics['errors']=errors;results[name]=metrics;print(name,metrics,flush=True);page.close()
 b.close()
Path('evidence/shader.json').write_text(json.dumps(results,indent=2))
