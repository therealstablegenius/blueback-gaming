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
FIXTURE="""<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="./style.css"></head><body><script type="module" src="./industrial-fixture.js"></script></body></html>"""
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
const torch=new THREE.SpotLight(0xffe3bc,75,22,.52,.7,1.3);torch.position.set(10.5,2.5,14);torch.target.position.set(9.3,.65,10);scene.add(torch,torch.target);
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(1);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.35;
document.body.append(renderer.domElement);const camera=new THREE.PerspectiveCamera(52,innerWidth/innerHeight,.1,100);camera.position.set(10.8,1.48,13.55);camera.lookAt(9.3,.90,10);renderer.render(scene,camera);
const gl=renderer.getContext();window.industrialFixture={calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,camera:camera.matrixWorld.toArray(),projection:camera.projectionMatrix.toArray(),webgl:gl.getParameter(gl.VERSION),lost:gl.isContextLost()};"""
def install_fixture(root):
 game=root/'public/no-one-can-hear-you-scream'
 (game/'industrial-fixture.html').write_text(FIXTURE)
 (game/'industrial-fixture.js').write_text(JS)
 return game
def snap(page): return page.evaluate('bluebackDiagnostics()')
def start_chapter(page,n):
 page.locator('#explore').click()
 page.locator('#chapters button').nth(n-1).click()
 page.wait_for_function('(n)=>bluebackDiagnostics().chapter===n&&!bluebackDiagnostics().paused&&bluebackDiagnostics().frameCalls>0',arg=n,timeout=30000)
def press_hold(page,mobile,key,axis,target):
 if mobile:
  r=page.locator(f'[data-hold="{key}"]').bounding_box();assert r
  client=page.context.new_cdp_session(page)
  client.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':r['x']+r['width']/2,'y':r['y']+r['height']/2}]})
  release=lambda:client.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
 else:
  page.keyboard.down(key);release=lambda:page.keyboard.up(key)
 try:page.wait_for_function('(a)=>a[2]?bluebackDiagnostics().player[a[0]]>=a[1]:bluebackDiagnostics().player[a[0]]<=a[1]',arg=[axis,target,key=='d'],timeout=30000)
 finally:release()
 page.wait_for_timeout(100)
def run(p,root,label,mobile):
 print('starting',label,mobile,flush=True);game=install_fixture(root);srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(game)))
 threading.Thread(target=srv.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{srv.server_port}/'
 browser=p.chromium.launch(executable_path=os.environ.get('BROWSER_PATH'),headless=True,args=['--no-sandbox','--single-process','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--disable-gpu-sandbox','--no-first-run','--in-process-gpu','--no-zygote','--use-gl=angle'])
 ctx=browser.new_context(viewport={'width':390,'height':740} if mobile else {'width':900,'height':600},device_scale_factor=1,is_mobile=mobile,has_touch=mobile)
 page=ctx.new_page();print('page opened',flush=True);errors=[];http_errors=[];external=[];voice=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('response',lambda r:(http_errors.append([r.status,r.url]) if r.status>=400 and not r.url.endswith('favicon.ico') else None,voice.append([r.status,r.url.rsplit('/',1)[-1]]) if '/assets/voice/' in r.url else None))
 def route(r):
  if r.request.url.startswith(url):r.continue_()
  else:external.append(r.request.url);r.abort()
 page.route('**/*',route)
 viewport='touch' if mobile else 'desktop';name=f'{label}-{viewport}'
 try:
  page.goto(url);print('navigated',flush=True);page.wait_for_function('!!window.bluebackDiagnostics',timeout=30000)
  page.select_option('#quality','low' if mobile else 'high')
  page.check('#reduced')
  start_chapter(page,6);print('chapter 6 loaded',flush=True)
  initial=snap(page);assert initial['player']['x']==0 and initial['player']['z']==15
  press_hold(page,mobile,'d','x',2.05)
  press_hold(page,mobile,'w','z',12.0)
  print('moved',flush=True);moved=snap(page);assert moved['player']['x']>=2.05 and moved['player']['z']<=12.0
  assert moved['objectives']==[False,False] and not moved['contextLost']
  page.screenshot(path=str(out/f'{name}-game.jpg'),type='jpeg',quality=82)
  page.click('#pause');page.wait_for_function('bluebackDiagnostics().paused');frozen=snap(page)
  page.wait_for_timeout(200);assert snap(page)['player']==frozen['player']
  page.click('#primary');page.wait_for_function('!bluebackDiagnostics().paused')
  page.click('#pause');start_chapter(page,8);press_hold(page,mobile,'d','x',2.05);press_hold(page,mobile,'w','z',12.0)
  reentered=snap(page);assert not reentered['contextLost'] and reentered['player']['x']>=2.05 and reentered['player']['z']<=12.0;page.screenshot(path=str(out/f'{name}-chapter8-game.jpg'),type='jpeg',quality=82)
  print('reentered',flush=True);page.reload();page.wait_for_function('!!window.bluebackDiagnostics');assert page.locator('#continue').is_visible()
  page.click('#continue');page.wait_for_function('bluebackDiagnostics().chapter===8&&!bluebackDiagnostics().paused')
  restored=snap(page);assert restored['player']['z']==15 and restored['objectives']==[False,False]
  assert all(any(x[0] in (200,206) and x[1]==f'{i}.mp3' for x in voice) for i in (6,8)),voice
  # same fixed camera/scene, actual WebGL; independent of gameplay timing.
  print('restored',flush=True);fixed={}
  for i in (6,8):
   page.goto(url+f'industrial-fixture.html?chapter={i}');page.wait_for_function('!!window.industrialFixture',timeout=30000)
   f=page.evaluate('window.industrialFixture');assert not f['lost'] and f['calls']>0 and f['triangles']>0;fixed[str(i)]=f
   page.screenshot(path=str(out/f'{name}-chapter{i}-fixed.jpg'),type='jpeg',quality=85)
  assert not errors,errors;assert not http_errors,http_errors;assert not external,external
  result={'label':label,'viewport':viewport,'browser':browser.version,'initial':initial,'moved':moved,'reentered':reentered,'restored':restored,'fixture':fixed,'voiceRequests':voice,'errors':errors,'httpErrors':http_errors,'externalRequests':external}
  print(json.dumps({'name':name,'fixture':fixed,'movement':moved['player'],'voiceRequests':voice}),flush=True)
  return result
 finally:ctx.close();browser.close();srv.shutdown()
with sync_playwright() as p:
 results=[]
 for root,label in zip(roots,['baseline','candidate']):
  for mobile in [False,True]:
   results.append(run(p,root,label,mobile))
   (out/'browser.json').write_text(json.dumps(results,indent=2)+'\n')
 for i in range(2):
  for chapter in ('6','8'):
   assert results[i]['fixture'][chapter]['camera']==results[i+2]['fixture'][chapter]['camera']
   assert results[i]['fixture'][chapter]['projection']==results[i+2]['fixture'][chapter]['projection']
 print('4 paired game sessions (8 chapter plays) and 8 fixed-camera WebGL renders passed.',flush=True)

