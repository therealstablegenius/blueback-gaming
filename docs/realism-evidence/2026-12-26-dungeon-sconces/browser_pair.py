"""Local source-page paired WebGL and keyboard/touch regression. No production calls."""
from pathlib import Path
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from threading import Thread
from urllib.parse import urlsplit
import os, json, base64
from playwright.sync_api import sync_playwright
ROOT=Path(os.environ.get('DUNGEON_PAIR_ROOT','.')).resolve()
OUT=Path(os.environ.get('EVIDENCE_DIR','evidence')).resolve()
CHROMIUM=os.environ.get('CHROMIUM','/usr/bin/chromium')
class Handler(BaseHTTPRequestHandler):
 def log_message(self,*a): pass
 def do_GET(self):
  path=urlsplit(self.path).path
  if path=='/underground':
   self.send_response(200);self.send_header('Content-Type','text/html');self.end_headers();self.wfile.write(b'<title>Local exit fixture</title>');return
  parts=path.strip('/').split('/')
  if len(parts)!=2 or parts[0] not in ('before','after') or parts[1] not in ('dungeon-chamber.html','dungeon-chamber.css','dungeon-chamber.js','three.module.js'):
   self.send_error(404);return
  p=ROOT.joinpath(*parts); data=p.read_bytes()
  if p.name=='dungeon-chamber.js':
   # Freeze RAF after initial real rendered frame; drive unchanged step on exact
   # 50 ms ticks with actual browser events, to keep camera and gameplay paired.
   data=data.replace(b'requestAnimationFrame(animate);',b'if(!window.__holdDungeon)requestAnimationFrame(animate);')
   data+=b'\nwindow.__testDungeon={scene,camera,renderer,player,keys,st,step,maiden,ledger,portcullis,exitGlow,torches,THREE};'
  self.send_response(200);self.send_header('Content-Type',{'html':'text/html','css':'text/css','js':'text/javascript'}[p.suffix[1:]]);self.end_headers();self.wfile.write(data)
srv=ThreadingHTTPServer(('127.0.0.1',0),Handler)
Thread(target=srv.serve_forever,daemon=True).start()
origin='http://127.0.0.1:'+str(srv.server_port)
results=[]
with sync_playwright() as pw:
 for name,width,height,touch,quality in [('desktop-high',960,540,False,'high'),('touch-low',390,844,True,'low')]:
  for version in ('before','after'):
   browser=pw.chromium.launch(executable_path=CHROMIUM,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--single-process','--no-zygote'])
   ctx=browser.new_context(viewport={'width':width,'height':height},device_scale_factor=1,is_mobile=touch,has_touch=touch,reduced_motion='reduce',service_workers='block')
   page=ctx.new_page();page.set_default_timeout(45000);errors=[]
   page.on('pageerror',lambda e:errors.append(str(e)))
   page.on('console',lambda m: errors.append(m.text()) if 'WebGLProgram: Shader Error' in m.text() else None)
   page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin+'/') else r.abort())
   page.add_init_script('window.__holdDungeon=true; let seed=1; Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296')
   page.goto(f'{origin}/{version}/dungeon-chamber.html?quality={quality}',wait_until='domcontentloaded')
   page.wait_for_function('window.__testDungeon')
   stats=page.evaluate('''() => {
    const d=__testDungeon,c=d.camera,r=d.renderer,gl=r.getContext();
    d.step(0); c.position.set(5.78,3.05,4.70);c.lookAt(8.30,3.07,2.60);c.updateMatrixWorld();
    r.render(d.scene,c);gl.finish();
    const e=gl.getExtension('WEBGL_debug_renderer_info');
    return {image:r.domElement.toDataURL('image/jpeg',.84),calls:r.info.render.calls,triangles:r.info.render.triangles,textures:r.info.memory.textures,gpu:e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):'unknown',buffer:[r.domElement.width,r.domElement.height],camera:c.position.toArray(),lampPositions:d.torches.map(t=>t.light.parent.position.toArray())};
   }''')
   (OUT/f'{version}-{name}.jpg').write_bytes(base64.b64decode(stats.pop('image').split(',')[1]))
   def step(n):
    page.evaluate('(n)=>{for(let i=0;i<n;i++)__testDungeon.step(.05)}',n)
   def move(key,n):
    if touch:
     b=page.locator('[data-move='+key+']').bounding_box();q=ctx.new_cdp_session(page)
     q.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':b['x']+b['width']/2,'y':b['y']+b['height']/2}]})
     assert page.evaluate('(k)=>__testDungeon.keys[k]',key)
     step(n);q.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});q.detach()
    else:
     k=key[-1].lower();page.keyboard.down(k);assert page.evaluate('(k)=>__testDungeon.keys[k]',key);step(n);page.keyboard.up(k)
    assert not page.evaluate('(k)=>__testDungeon.keys[k]',key)
   # Walk all the way from spawn to the existing objective, use actual UI actions.
   move('KeyD',21);move('KeyW',68)
   pos=page.evaluate('__testDungeon.player.position.toArray()')
   assert abs(pos[0]-5.25)<.001 and abs(pos[2]+8.5)<.001,pos
   assert not page.locator('#interact').is_disabled()
   if touch:page.locator('#wolf').tap()
   else:page.keyboard.press('f')
   assert page.evaluate('__testDungeon.st.wolf')
   if touch:page.locator('#wolf').tap()
   else:page.keyboard.press('f')
   assert not page.evaluate('__testDungeon.st.wolf')
   if touch:page.locator('#interact').tap()
   else:page.keyboard.press('e')
   assert page.evaluate('__testDungeon.st.open')
   step(10)
   if touch:page.locator('#interact').tap()
   else:page.keyboard.press('e')
   assert page.evaluate('__testDungeon.st.claimed && !__testDungeon.ledger.visible && __testDungeon.exitGlow.visible')
   step(30);assert page.evaluate('__testDungeon.portcullis.position.y>4')
   # Render actual post-interaction view once, then walk through exit.
   page.evaluate('''()=>{const d=__testDungeon;d.renderer.render(d.scene,d.camera);d.renderer.getContext().finish()}''')
   move('KeyA',21);move('KeyW',58)
   assert page.evaluate('__testDungeon.st.leaving')
   page.wait_for_url('**/underground',wait_until='commit')
   assert not errors,errors
   stats.update(profile=name,version=version,movement=pos,quest_claimed=True,exit_fixture=True,page_errors=errors)
   results.append(stats);print(json.dumps(stats),flush=True)
   (OUT/'browser-results.json').write_text(json.dumps(results,indent=2)+'\n');ctx.close();browser.close()
srv.shutdown()
