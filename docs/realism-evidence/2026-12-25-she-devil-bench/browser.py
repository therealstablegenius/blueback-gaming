import json, os, time, pathlib, hashlib
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
root=pathlib.Path.cwd()
out=root/'evidence';out.mkdir(exist_ok=True)
fixture="""
window.__benchFixture = {renderer, scene, camera, kit, pose, renderBench() {
 const candidates = kit.plan.props.filter(o=>o.kind==='bench');
 const bench = candidates.find(o=>o.s>35 && o.s<130) || candidates[0];
 if (!bench) throw Error('No bench');
 const mat = new THREE.Matrix4().fromArray(bench.matrix);
 camera.position.set(1.5,1.35,2.5).applyMatrix4(mat);
 const focus = new THREE.Vector3(0,.48,0).applyMatrix4(mat);
 camera.lookAt(focus);camera.fov=46;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
 kit.update(bench.s,false,camera);renderer.render(scene,camera);
 let mesh=W.group.getObjectByName('sd-kit-bench');
 return {s:bench.s,side:bench.side,position:[bench.x,bench.z],matrix:bench.matrix,camera:camera.position.toArray(),quaternion:camera.quaternion.toArray(),near:mesh?.count,far:W.group.getObjectByName('sd-kit-bench-far')?.count,triangles:mesh?.geometry.index.count/3,render:renderer.info.render};
}};
"""
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
port=server.server_address[1]
init="""
(() => {
 let seed=123456;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const nativeDate=Date;const now=Date.parse('2026-12-25T18:00:00Z');
 window.Date=class extends nativeDate {constructor(...a){super(...(a.length?a:[now]))}static now(){return now}};
 let q=[],seq=performance.now();window.requestAnimationFrame=fn=>{q.push(fn);return q.length};
 window.__step=(n=1)=>{for(let i=0;i<n;i++){const callbacks=q;q=[];seq+=50;for(const f of callbacks)f(seq)}};
})()
"""
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio'],headless=True)
 results=[]
 for profile,opts in [('desktop',dict(viewport={'width':960,'height':540})),('touch',dict(viewport={'width':390,'height':700},has_touch=True,is_mobile=True,device_scale_factor=1))]:
  for variant in ['baseline','candidate']:
   c=b.new_context(**opts);pg=c.new_page();pg.add_init_script(init);errors=[];blocked=[];failed=[]
   pg.on('pageerror',lambda e:errors.append(str(e)))
   pg.on('console',lambda m:errors.append(m.text) if m.type=='error' and ('THREE.WebGLProgram' in m.text or 'Shader Error' in m.text) else None)
   pg.on('response',lambda r:failed.append(r.url.split('/')[-1]) if r.status>=400 else None)
   def route(r):
    url=r.request.url
    if not url.startswith(f'http://127.0.0.1:{port}/') or '/api/' in url or any(s in url for s in ('.mp3','.mp4','.ogg','.wav','.m4a','campaign/','/media/')):
     blocked.append(url.split('/')[-1][:120]);r.abort()
    elif url.endswith('/she-devil.js'):
     orig=(root/variant/'axiom0-casino/floor/she-devil.js').read_text()
     r.fulfill(status=200,content_type='application/javascript',body=orig+fixture)
    else:r.continue_()
   pg.route('**/*',route)
   url=f'http://127.0.0.1:{port}/{variant}/axiom0-casino/floor/she-devil.html?kit=off&sky=day&wx=clear&quality='+('high' if profile=='desktop' else 'low')
   pg.goto(url,wait_until='domcontentloaded',timeout=30000)
   pg.wait_for_function('window.SheDevil && window.__benchFixture.kit.ready',timeout=40000)
   pg.locator('#sd-go').click();pg.locator('#sd-card-go').click()
   pg.evaluate('__step(2)');start=pg.evaluate('SheDevil.you.s')
   if profile=='desktop':
    pg.keyboard.down('w');pg.evaluate('__step(10)');pg.keyboard.up('w')
   else:
    xy=pg.locator('#sd-t-gas').bounding_box()
    assert xy and xy['width']>0
    client=c.new_cdp_session(pg);pt={'x':xy['x']+xy['width']/2,'y':xy['y']+xy['height']/2}
    client.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[pt]})
    pg.evaluate('__step(10)')
    client.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
   after=pg.evaluate('({s:SheDevil.you.s,v:SheDevil.you.v,mode:SheDevil.you.mode,phase:SheDevil.run.phase,mission:SheDevil.run.mi,gems:SheDevil.run.gems})')
   assert after['s']>start and after['phase']=='play' and after['mode']=='foot',(start,after)
   pg.screenshot(path=str(out/f'{variant}-{profile}-play.jpg'),type='jpeg',quality=85,timeout=30000)
   # Same actual game scene and PBR pipeline; move just the camera for the detail frame.
   pg.evaluate("""document.querySelectorAll('#sd-hud,#sd-cap,#sd-page,#sd-call').forEach(e=>e.style.visibility='hidden')""")
   detail=pg.evaluate('window.__benchFixture.renderBench()')
   assert detail['near']>0 and detail['triangles']==(116 if variant=='baseline' else 172),detail
   pg.screenshot(path=str(out/f'{variant}-{profile}-bench.jpg'),type='jpeg',quality=85,timeout=30000)
   assert not errors,errors
   row={'profile':profile,'variant':variant,'start':start,'after':after,'detail':detail,'pageErrors':errors,'missing':failed,'blockedCount':len(blocked)}
   print(json.dumps(row),flush=True);results.append(row);c.close()
 b.close()
(out/'browser-results.json').write_text(json.dumps(results,indent=2))
for profile in ['desktop','touch']:
 a,d=[r for r in results if r['profile']==profile]
 for key in ['s','side','position','matrix','camera','quaternion','near','far']:
  assert a['detail'][key]==d['detail'][key],(key,a['detail'][key],d['detail'][key])
 assert a['after']==d['after'],(a['after'],d['after'])
 assert a['detail']['render']['calls']==d['detail']['render']['calls']
print('Both paired profiles: same player state/camera/bench transforms and draw calls.',flush=True)
