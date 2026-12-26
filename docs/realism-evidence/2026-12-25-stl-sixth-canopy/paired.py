"""Source-page regression, not the deployed build. No external requests/audio.
Usage: CHROME_PATH=/tmp/chromium python evidence/paired.py [baseline candidate]"""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
import json, math, os, sys, traceback, base64
from playwright.sync_api import sync_playwright
ROOT=Path.cwd(); OUT=ROOT/'evidence'
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT)))
Thread(target=server.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{server.server_port}'
out=[]
profiles=[('desktop',800,600,False),('touch',390,650,True)]
with sync_playwright() as pw:
 for variant in (sys.argv[1:] or ['baseline','candidate']):
  for name,w,h,touch in profiles:
   entry={'variant':variant,'profile':name,'errors':[],'missing':[]};out.append(entry)
   try:
    b=pw.chromium.launch(executable_path=os.getenv('CHROME_PATH','/tmp/chromium'),args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--single-process','--no-zygote','--mute-audio'])
    ctx=b.new_context(viewport={'width':w,'height':h},has_touch=touch,is_mobile=touch,device_scale_factor=1,reduced_motion='reduce')
    page=ctx.new_page();page.set_default_timeout(18000)
    page.on('pageerror',lambda e:entry['errors'].append(str(e)))
    page.on('response',lambda r:entry['missing'].append(r.url.split('/')[-1]) if r.status>=400 else None)
    page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin) else r.abort())
    page.add_init_script("""localStorage.setItem('stl-nights-v1',JSON.stringify({open:1,at:{},ledger:{},sound:false}));window.__realRAF=window.requestAnimationFrame;window.requestAnimationFrame=()=>0;let seed=177013;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);""")
    page.goto(f'{origin}/{variant}/axiom0-casino/floor/stl-nights.html#night-1',wait_until='domcontentloaded')
    page.wait_for_function("window.Heavell?.zone",polling=100)
    page.evaluate("()=>{Heavell.auto=false;window.requestAnimationFrame=window.__realRAF;}")
    entry['menu']=page.locator('#go').inner_text()
    page.evaluate("""() => {const H=Heavell;window.__render=H.renderer.render.bind(H.renderer);H.renderer.render=()=>{};H.renderer.compile=()=>{};document.exitPointerLock?.();HTMLCanvasElement.prototype.requestPointerLock=function(){}; }""")
    page.locator('#go').click(force=True)
    page.wait_for_function('Heavell.game && !Heavell.paused',polling=100)
    assert page.evaluate("Heavell.game.level.id") == 1
    # Real loaded source scene, same independent fixture camera in both variants. Render at
    # profile dimensions, reduced-motion; PBR media absent in source-only snapshot.
    entry['preview']=page.evaluate("""() => {
      const H=Heavell;H.auto=false;
      H.scene.updateMatrixWorld(true);H.zone.update(0,0,H.game.play,{x:4,y:0,z:-157});H.hands.g.visible=false;
      H.camera.position.set(3.1,1.62,-153);H.camera.lookAt(7.6,4.35,-168);H.camera.fov=74;H.camera.aspect=innerWidth/innerHeight;H.camera.updateProjectionMatrix();
      H.renderer.setSize(innerWidth,innerHeight,false);window.__render(H.scene,H.camera);
      const gl=H.renderer.getContext();gl.finish(); window.__capture=H.renderer.domElement.toDataURL('image/jpeg',.85); return {calls:H.renderer.info.render.calls,triangles:H.renderer.info.render.triangles,contextLost:gl.isContextLost(),renderer:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)};
    }""")
    (OUT/f'{variant}-{name}.jpg').write_bytes(base64.b64decode(page.evaluate('window.__capture').split(',')[1]))
    # Use real menu button, real input events and core fixed step. Hold render and
    # compile only during scripted input to avoid synchronous software GPU overload.
    page.evaluate('()=>{Heavell.hands.g.visible=true;}')
    entry['start']=page.evaluate("()=>({p:{...Heavell.game.play.p},where:document.getElementById('where').textContent,goal:document.getElementById('goal-t').textContent,stage:Heavell.game.play.stage.set})")
    if touch:
     stick=page.locator('#stick').bounding_box();cx=stick['x']+stick['width']/2;cy=stick['y']+stick['height']/2
     cdp=ctx.new_cdp_session(page)
     cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':cx,'y':cy}]})
     cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':cx,'y':cy-35}]})
    else: page.keyboard.down('w')
    page.evaluate('()=>{for(let i=0;i<60;i++)Heavell.frame(1/60)}')
    if touch: cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    else: page.keyboard.up('w')
    entry['end']=page.evaluate("()=>({p:{...Heavell.game.play.p},stage:Heavell.game.play.stage.set})")
    a=entry['start']['p'];z=entry['end']['p'];entry['moved']=math.hypot(z['x']-a['x'],z['z']-a['z'])
    page.locator('#pause').click(force=True);entry['paused']=page.evaluate('Heavell.paused');page.locator('#resume').click(force=True);entry['resumed']=not page.evaluate('Heavell.paused')
    page.evaluate("""()=>{window.__disposed=0;Heavell.zone.canopy?.traverse(o=>{if(o.isInstancedMesh)o.addEventListener('dispose',()=>window.__disposed++);});}""")
    page.locator('#pause').click(force=True);page.locator('#quit').click(force=True)
    entry['returnedToMenu']=page.evaluate("!Heavell.game && !document.getElementById('menu').hidden")
    entry['canopyDisposals']=page.evaluate('window.__disposed')
    entry['pass']=not entry['preview']['contextLost'] and entry['moved']>.5 and entry['paused'] and entry['resumed'] and entry['returnedToMenu'] and entry['canopyDisposals']==(3 if variant=='candidate' else 0) and not entry['errors']
   except Exception as e:
    entry['failure']=str(e)[:1200];entry['pass']=False
   finally:
    try:b.close()
    except Exception:pass
    print(json.dumps(entry),flush=True);(OUT/'browser-results.json').write_text(json.dumps(out,indent=2))
server.shutdown()
