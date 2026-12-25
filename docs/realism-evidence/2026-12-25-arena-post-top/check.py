import http.server, functools, threading, os, sys, json, math, hashlib
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else Path(__file__).resolve().parent.parent
out=root/'evidence'; out.mkdir(exist_ok=True)
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(root)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{srv.server_port}'
init="""(() => {
let t=1000, seq=0, q=new Map(), seed=0x356ab321;
Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
Object.defineProperty(performance,'now',{value:()=>t});
Date.now=()=>1798200000000+t;
window.requestAnimationFrame=f=>{q.set(++seq,f);return seq}; window.cancelAnimationFrame=i=>q.delete(i);
window.stepFrames=n=>{for(let i=0;i<n;i++){t+=1000/60;let f=[...q.values()];q.clear();for(let cb of f)cb(t);}};
})();"""
results=[]
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM','/tmp/chromium'),args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking'],headless=True)
 for mobile in [False,True]:
  for version in ['base','candidate']:
   ctx=browser.new_context(viewport={'width':390 if mobile else 1280,'height':844 if mobile else 720},device_scale_factor=1,has_touch=mobile,is_mobile=mobile,reduced_motion='reduce')
   def route(r):
    u=r.request.url
    if not u.startswith(url+'/'): return r.abort()
    if '/api/' in u or u.endswith('/pack.json'): return r.fulfill(status=200,content_type='application/json',body='{}')
    return r.continue_()
   ctx.route('**/*',route)
   pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e))); pg.add_init_script(init)
   kind='touch' if mobile else 'desktop'
   rec={'profile':kind,'version':version,'errors':errs,'browser':browser.version}
   try:
    pg.goto(url+'/'+version+'/killa-city.html?kit-off=pbr,skyline,fountain'+('&quality=low' if mobile else ''),wait_until='domcontentloaded',timeout=90000)
    pg.wait_for_function("window.KillaCity && document.body.dataset.phase==='title'",polling=100,timeout=60000)
    pg.evaluate("() => {stepFrames(1); KillaCity.state.music=false;}")
    pg.locator('#btn-deploy-solo').click(timeout=15000)
    pg.evaluate("() => {stepFrames(2);}")
    rec['phase']=pg.evaluate("document.body.dataset.phase"); assert rec['phase']=='playing'
    rec['paused']=pg.evaluate("KillaCity.state.paused")
    assert not rec['paused'],rec
    # Actual game core, static initial camera near the same existing fixture; use the game's public debug hooks.
    pg.evaluate("() => {KillaCity.core.setPosition(14,45); KillaCity.look(0,.72); stepFrames(1);}")
    rec['camera']=pg.evaluate("()=>({position:KillaCity.camera.position.toArray(),quaternion:KillaCity.camera.quaternion.toArray(),fov:KillaCity.camera.fov,aspect:KillaCity.camera.aspect})")
    # screenshot same game camera after renderer has drawn; no camera asset substitution.
    path=out/f'{kind}-{version}-fixture.png'; pg.screenshot(path=str(path),timeout=60000)
    rec['screenshot']=hashlib.sha256(path.read_bytes()).hexdigest()
    pg.evaluate("() => {KillaCity.core.setPosition(11,49); KillaCity.look(0,0); stepFrames(1);}")
    rec['move_start']=pg.evaluate("()=>[KillaCity.core.x,KillaCity.core.z]")
    if mobile:
     c=ctx.new_cdp_session(pg); b=pg.locator('#stick').bounding_box(); x=b['x']+b['width']/2; y=b['y']+b['height']/2
     c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y,'id':1}]})
     c.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x,'y':y-35,'id':1}]})
    else: pg.keyboard.down('w')
    pg.evaluate("stepFrames(8)")
    if mobile: c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    else: pg.keyboard.up('w')
    rec['move_end']=pg.evaluate("()=>[KillaCity.core.x,KillaCity.core.z]")
    rec['distance']=math.dist(rec['move_start'],rec['move_end'])
    assert rec['distance']>0.01,rec
    pg.evaluate("stepFrames(2)")
    rec['post_release']=pg.evaluate("()=>[KillaCity.core.x,KillaCity.core.z]")
    rec['state']=pg.evaluate("()=>({phase:KillaCity.state.phase,paused:KillaCity.state.paused,health:KillaCity.state.health,wave:KillaCity.state.wave,online:KillaCity.state.online,street:!!KillaCity.street,lightCount:KillaCity.scene.children.filter(m=>m.isPointLight&&m.position.y===7).length,fixtureBatches:KillaCity.scene.children.filter(m=>m.name.startsWith('kc-streetlight-')).length})")
    assert not errs,errs
    rec['pass']=True
   except Exception as e: rec['pass']=False;rec['failure']=str(e)
   results.append(rec); print(json.dumps(rec),flush=True); (out/'browser-results.json').write_text(json.dumps(results,indent=2))
   ctx.close()
 browser.close()
srv.shutdown()
assert len(results)==4 and all(r['pass'] for r in results),results
for i in (0,2):
 a,b=results[i:i+2]
 assert a['camera']==b['camera'],(a,b)
 assert abs(a['distance']-b['distance'])<1e-7,(a,b)
 assert a['state']['lightCount']==b['state']['lightCount']
 assert a['state']['phase']==b['state']['phase']=='playing'
 assert a['state']['health']==b['state']['health']
print('4/4 exact-source local scene sessions; paired movement and camera parity.')
