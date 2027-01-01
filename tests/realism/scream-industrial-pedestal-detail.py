"""Pair the real isolated game and identical static camera render from two pinned checkout roots.
Usage: BROWSER_PATH=/path/to/chromium python scream-industrial-pedestals-pair.py BASELINE_ROOT CANDIDATE_ROOT OUTPUT
Each root contains public/no-one-can-hear-you-scream. Only localhost is used.
"""
import os, sys, json, pathlib, threading, functools, http.server
from playwright.sync_api import sync_playwright
roots = [pathlib.Path(s).resolve() for s in sys.argv[1:3]]
out=pathlib.Path(sys.argv[3]).resolve();out.mkdir(parents=True,exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
 def end_headers(self):
  self.send_header('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self'; object-src 'none'; frame-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
  super().end_headers()
FIXTURE="""<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="./style.css"></head><body><script type="module" src="./industrial-detail.js"></script></body></html>"""
JS="""import * as THREE from './vendor/three.module.js';
import {makeWorld,disposeWorld} from './src/world.js';
import {LEVELS} from './src/levels.js';
import {objectivePositions} from './src/systems/Adventure.js';
const rnd=Math.random;let seed=1337;Math.random=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
const i=Number(new URLSearchParams(location.search).get("chapter"))-1;const level=LEVELS[i],world=makeWorld(level,objectivePositions(i));Math.random=rnd;
const scene=new THREE.Scene();scene.background=new THREE.Color(level.bg);
scene.fog=new THREE.FogExp2(level.fogColor,level.fogDensity*.72);scene.add(world.group);
const hemi=new THREE.HemisphereLight(new THREE.Color(level.fillLight).lerp(new THREE.Color(0xb8ceed),.65),0x42352d,1.6);scene.add(hemi);
const key=new THREE.DirectionalLight(new THREE.Color(level.keyLight).lerp(new THREE.Color(0xffe3c8),.65),1.7);key.position.set(4,9,6);scene.add(key);
const torch=new THREE.SpotLight(0xffe3bc,75,22,.52,.7,1.3);torch.position.set(10.9,2.3,-.6);torch.target.position.set(9.3,.65,-4);scene.add(torch,torch.target);
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(1);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.35;
document.body.append(renderer.domElement);const camera=new THREE.PerspectiveCamera(52,innerWidth/innerHeight,.1,100);camera.position.set(10.9,1.38,-.6);camera.lookAt(9.3,.75,-4);renderer.render(scene,camera);
const gl=renderer.getContext();window.industrialFixture={calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,camera:camera.matrixWorld.toArray(),projection:camera.projectionMatrix.toArray(),webgl:gl.getParameter(gl.VERSION),lost:gl.isContextLost()};"""
def install_fixture(root):
 game=root/'public/no-one-can-hear-you-scream'
 (game/'industrial-detail.html').write_text(FIXTURE)
 (game/'industrial-detail.js').write_text(JS)
 return game

with sync_playwright() as p:
 results=[]
 for root,label in zip(roots,['baseline','candidate']):
  game=install_fixture(root);srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(game)))
  threading.Thread(target=srv.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{srv.server_port}/'
  try:
   for mobile in (False,True):
    browser=p.chromium.launch(executable_path=os.environ.get('BROWSER_PATH'),headless=True,args=['--no-sandbox','--single-process','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--disable-gpu-sandbox','--no-first-run','--in-process-gpu','--no-zygote','--use-gl=angle'])
    try:
     context=browser.new_context(viewport={'width':390,'height':740} if mobile else {'width':900,'height':600},device_scale_factor=1,is_mobile=mobile,has_touch=mobile)
     page=context.new_page();errors=[];failed=[];page.on('pageerror',lambda e: errors.append(str(e)));page.on('response',lambda r: failed.append(r.url) if r.status>=400 and not r.url.endswith('favicon.ico') else None)
     page.route('**/*',lambda route:route.continue_() if route.request.url.startswith(url) else route.abort())
     for i in (6,8):
      page.goto(url+f'industrial-detail.html?chapter={i}');page.wait_for_function('!!window.industrialFixture',timeout=30000)
      f=page.evaluate('window.industrialFixture');assert not f['lost'] and f['calls']>0 and f['triangles']>0;assert not errors,errors;assert not failed,failed
      viewport='touch' if mobile else 'desktop'
      page.screenshot(path=str(out/f'{label}-{viewport}-chapter{i}-detail.jpg'),type='jpeg',quality=88)
      results.append({'label':label,'viewport':viewport,'chapter':i,'fixture':f})
      print(label,viewport,i,f['calls'],f['triangles'],flush=True)
     context.close()
    finally:browser.close()
  finally:srv.shutdown()
 for i in range(4):
  a,b=results[i]['fixture'],results[i+4]['fixture'];assert a['camera']==b['camera'] and a['projection']==b['projection']
 (out/'detail-results.json').write_text(json.dumps(results,indent=2)+'\n')
