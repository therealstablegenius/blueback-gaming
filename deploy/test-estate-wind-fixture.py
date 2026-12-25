"""Paired real estate-world.js buildEstate asset scene. No full-game claims.
Use same inputs and identical mast-relative camera for each before/after image.
"""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
import os,json,base64
work=Path(os.environ['BB_WORK']);out=work/'evidence';base=Path(os.environ['BB_DIST'])
class H(SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(base),**kw)
 def log_message(self,*a):pass
 def copyfile(self,s,o):
  try:super().copyfile(s,o)
  except (BrokenPipeError,ConnectionResetError):pass
server=ThreadingHTTPServer(('127.0.0.1',0),H);Thread(target=server.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{server.server_port}'
HTML="""<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0}canvas{display:block;touch-action:none}</style></head><body><script type="module">
import * as T from '/casino-floor/three.module.js';import * as W from '/casino-floor/estate-world.js';import {ESTATE} from '/casino-floor/estates-data.js';
try {
 const r=new T.WebGLRenderer({antialias:true});r.setPixelRatio(1);r.setSize(innerWidth,innerHeight);document.body.append(r.domElement);
 const scene=new T.Scene();scene.background=new T.Color(0xa5c4e0);scene.add(new T.HemisphereLight(0xe4efff,0x76705b,2.0));
 const sun=new T.DirectionalLight(0xfff1da,2.3);sun.position.set(11,30,17);scene.add(sun);
 r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.05;
 const b=W.buildEstate(ESTATE.kc,{low:true});
 b.root.position.set(0,0,0);scene.add(b.root);
 const ground=new T.Mesh(new T.PlaneGeometry(1400,1400),new T.MeshStandardMaterial({color:0x677b44,roughness:.94}));ground.rotation.x=-Math.PI/2;ground.position.y=-.05;scene.add(ground);
 const mast=new T.Vector3(60,6.55,b.runway.z-b.e.z+36);
 const cam=new T.PerspectiveCamera(innerWidth<500?58:45,innerWidth/innerHeight,.1,5000);
 const reset=()=>{cam.position.set(mast.x+7.5,mast.y+2.1,mast.z+9.9);cam.lookAt(mast.x+1.65,mast.y-.1,mast.z);cam.updateMatrixWorld(true);};reset();
 let touched=0;const render=()=>r.render(scene,cam);
 addEventListener('keydown',e=>{if(e.code==='ArrowRight'){cam.position.x+=.5;cam.lookAt(mast.x+1.65,mast.y-.1,mast.z);render();}});
 r.domElement.addEventListener('pointerdown', e=>{touched++;cam.position.x+=.5;cam.lookAt(mast.x+1.65,mast.y-.1,mast.z);render();});
 window.fixture={T,W,b,r,scene,cam,mast,reset,render,get touched(){return touched}};
 b.tick(0,0,{dir:1.5*Math.PI,kt:15});render();
} catch(e){window.fixtureError=e.stack||String(e);throw e}
</script></body></html>"""
results={}
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ['CHROMIUM'],args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True)
 for profile in ('desktop','touch'):
  mobile=profile=='touch';width,height=(390,844) if mobile else (960,540)
  for ver in ('before','after'):
   c=browser.new_context(viewport={'width':width,'height':height},device_scale_factor=1,is_mobile=mobile,has_touch=mobile,reduced_motion='reduce',service_workers='block')
   def route(rr):
    url=rr.request.url
    if not url.startswith(origin+'/') or '/api/' in url:return rr.abort()
    if '/fixture?' in url:return rr.fulfill(body=HTML,content_type='text/html')
    if url.split('?')[0].endswith('/estate-world.js'):return rr.fulfill(path=str(work/(ver+'-world.js')),content_type='text/javascript')
    return rr.continue_()
   c.route('**/*',route)
   c.add_init_script("let seed=824911;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};")
   page=c.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   page.goto(origin+'/fixture?photo=off&quality='+('low' if mobile else 'medium'),wait_until='domcontentloaded',timeout=90000)
   page.wait_for_function('window.fixture||window.fixtureError',timeout=90000);assert not page.evaluate('window.fixtureError'),errors
   first=page.evaluate('fixture.cam.position.x')
   if mobile:page.locator('canvas').tap(position={'x':100,'y':200})
   else: page.keyboard.press('ArrowRight')
   assert abs(page.evaluate('fixture.cam.position.x')-first-.5)<1e-6
   d=page.evaluate("""ver=>{
     const {T,W,b,r,scene,cam,mast,reset}=fixture, gl=r.getContext();
     reset();b.tick(0,0,{dir:1.5*Math.PI,kt:15});
     const sock=b.sock, cloth=ver==='after'?sock.getObjectByName('wind-cone-fabric'):sock;
     const beforeYaw=sock.rotation.y;
     b.tick(0,0,{dir:0,kt:3});
     const compass=new T.Vector3(1,0,0).applyQuaternion(sock.quaternion).toArray();
     b.tick(0,0,{dir:1.5*Math.PI,kt:15});
     scene.updateMatrixWorld(true);
     const p=cloth.geometry.attributes.position;
     const bounds=new T.Box3().setFromObject(sock,true);
     r.info.autoReset=false;let draws,triangles;const frameMs=[];
     for(let i=0;i<4;i++){r.info.reset();let start=performance.now();r.render(scene,cam);gl.finish();frameMs.push(performance.now()-start);draws=r.info.render.calls;triangles=r.info.render.triangles;}
     const shot=r.domElement.toDataURL('image/jpeg',.90);r.info.autoReset=true;
     const info={bounds:[bounds.min.toArray(),bounds.max.toArray()],beforeYaw,compass,vertices:p.count,clothTriangles:cloth.geometry.index.count/3,totalTriangles:ver==='after'?sock.children.reduce((s,m)=>s+m.geometry.index.count/3,0):cloth.geometry.index.count/3,draws,triangles,frameMs,camera:cam.position.toArray(),mast:mast.toArray(),collider:b.blocks,runway:b.runway,parking:b.parking,horseCount:b.horses.length,fleetCount:b.fleet.length,interact:b.interact.map(x=>[x.kind,x.x,x.z,x.r]),shot,renderer:gl.getParameter(gl.RENDERER)};
     return info;
   }""",ver)
   (out/f'{ver}-{profile}.jpg').write_bytes(base64.b64decode(d.pop('shot').split(',')[1]));d['pageErrors']=errors
   results[f'{ver}-{profile}']=d;(out/'fixture-results.json').write_text(json.dumps(results,indent=2))
   print(profile,ver,'triangles',d['totalTriangles'],'draws',d['draws'],'scene tri',d['triangles'],'frame',d['frameMs'],'errors',errors,flush=True)
   assert not errors,errors
   if ver=='after':assert max(abs(a-b) for a,b in zip(d['compass'],[0,0,1]))<1e-6
   c.close()
  a,b=results['before-'+profile],results['after-'+profile]
  for k in ('camera','mast','collider','runway','parking','horseCount','fleetCount','interact'):assert a[k]==b[k],k
 browser.close()
server.shutdown()
