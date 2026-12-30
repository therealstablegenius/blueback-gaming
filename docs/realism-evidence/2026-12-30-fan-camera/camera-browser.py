import json, threading, os, pathlib
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path.cwd()
E=ROOT/'evidence'
PATH='public/misfits/number-one-fan'
APPEND=r"""
window.__fanProbe = {
 matchedOrbit:()=>{ // Controlled QA stimulus only; same actor, same requested orbit for comparison.
   camYaw=Math.PI/2;camPitch=.32;camState.intro=0;
   for(let i=0;i<80;i++)updateCamera(.05);
   renderer.render(scene,camera);
 },
 state:()=>{
   const aim=player.pos.clone(); aim.y+=player.crawl?.9:1.65;
   const direction=camera.position.clone().sub(aim),distance=direction.length();
   const ray=new THREE.Ray(aim,direction.normalize()),hit=new THREE.Vector3();
   const structural=world.children.filter(o=>o.isMesh&&o.geometry.type==='BoxGeometry'&&
     ((o.position.y===3.05||o.position.y===4.65)&&o.geometry.parameters.width===26 ||
      o.geometry.parameters.height===3||o.geometry.parameters.height===4.6 ||
      o.position.z===10&&o.geometry.parameters.width===1.9));
   const crossings=structural.filter(o=>{const b=new THREE.Box3().setFromObject(o);return !b.containsPoint(aim)&&ray.intersectBox(b,hit)&&hit.distanceTo(aim)<distance-.001;});
   return {level:levelNum,pages:L.pages,x:player.pos.x,z:player.pos.z,save:JSON.parse(localStorage.getItem(SAVE_KEY)||'{}'),
     joy:joy.active,touchE:touchE,revision:THREE.REVISION,camera:camera.position.toArray(),distance,crossings:crossings.length,
     yaw:camYaw,pitch:camPitch,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,
     trayLegs:world.children.find(o=>o.isMesh&&o.position.x===HOUSE.typePos.x&&o.position.y===.95)?.children.length,
     perspective:camera.projectionMatrix.toArray(),dragging};
 }
};
"""
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
servers=[]
for mode in ['baseline','candidate']:
 server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(ROOT/mode)))
 threading.Thread(target=server.serve_forever,daemon=True).start();servers.append(server)
results=[]
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ['CHROMIUM_BIN'],headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio'])
 print(browser.version,flush=True)
 for kind,mobile in [('desktop',False),('touch',True)]:
  for idx,mode in enumerate(['baseline','candidate']):
   c=browser.new_context(viewport={'width':390 if mobile else 1000,'height':844 if mobile else 700},
      device_scale_factor=1,is_mobile=mobile,has_touch=mobile)
   c.add_init_script("localStorage.setItem('numberOneFanSaveV1',JSON.stringify({unlocked:3,tagged:{},pages:0,chapters:[],ending:null,l7warned:false}));")
   errors=[];blocked=[];http=[]
   def route(r):
    url=r.request.url
    if url.endswith('/three.js/0.160.0/three.min.js'):
     r.fulfill(path=str(ROOT/'three-r160.cjs'),content_type='application/javascript')
    elif url.startswith('http://127.0.0.1'):
     if url.endswith('/game.js'):
      r.fulfill(status=200,content_type='application/javascript',body=(ROOT/mode/PATH/'game.js').read_text()+APPEND)
     else:r.continue_()
    else:
     blocked.append(url);r.fulfill(status=200,content_type='application/javascript',body='/* external media disabled by local QA */')
   c.route('**/*',route)
   page=c.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
   page.on('response',lambda r:http.append([r.status,r.url]) if r.status>=400 else None)
   entry={'mode':mode,'device':kind}
   try:
    page.goto(f'http://127.0.0.1:{servers[idx].server_port}/{PATH}/index.html',wait_until='domcontentloaded',timeout=30000)
    page.wait_for_function('!!window.__fanProbe')
    page.locator('#start-now').click(timeout=15000);page.locator('#level-select button').nth(2).click(timeout=15000)
    page.wait_for_function('window.__fanProbe.state().level === 3')
    page.wait_for_timeout(2500)
    start=page.evaluate('window.__fanProbe.state()')
    assert start['revision']=='160' and start['pages']==0 and start['trayLegs']==4, start
    page.screenshot(path=str(E/f'{kind}-{mode}-start.png'),timeout=30000)
    page.evaluate('window.__fanProbe.matchedOrbit()')
    matched=page.evaluate('window.__fanProbe.state()')
    assert abs(matched['yaw']-1.5707963267948966)<1e-9
    page.screenshot(path=str(E/f'{kind}-{mode}-matched.png'),timeout=30000)
    if mobile:
     client=c.new_cdp_session(page)
     button=page.locator('#btn-e').bounding_box()
     pt={'x':button['x']+button['width']/2,'y':button['y']+button['height']/2}
     client.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[pt]})
    else:page.keyboard.down('e')
    page.wait_for_function('window.__fanProbe.state().pages > .5',timeout=20000)
    if mobile:client.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    else:page.keyboard.up('e')
    written=page.evaluate('window.__fanProbe.state()')
    if mobile:
     stick=page.locator('#stick').bounding_box()
     pt={'x':stick['x']+stick['width']*.83,'y':stick['y']+stick['height']/2}
     client.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[pt]})
    else:page.keyboard.down('d')
    page.wait_for_function('p=>Math.hypot(window.__fanProbe.state().x-p.x,window.__fanProbe.state().z-p.z)>.12',arg=written,timeout=20000)
    if mobile:client.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    else:page.keyboard.up('d')
    moved=page.evaluate('window.__fanProbe.state()')
    # actual drag gesture using same yaw delta for each profile
    if mobile:
     client.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':340,'y':400}]})
     client.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':78,'y':400}]})
     client.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    else:
     page.mouse.move(780,340);page.mouse.down();page.mouse.move(466,340,steps=6);page.mouse.up()
    page.wait_for_timeout(2500)
    end=page.evaluate('window.__fanProbe.state()')
    assert end['save']==start['save'] and not end['joy'] and not end['touchE'] and not end['dragging'],end
    assert abs(end['yaw']-matched['yaw'])>1.4,end
    assert not errors and not http,(errors,http)
    page.screenshot(path=str(E/f'{kind}-{mode}-dragged.png'),timeout=30000)
    if mode=='candidate':assert all(p['crossings']==0 for p in (start,matched,written,moved,end)),(start,end)
    entry.update(passed=True,start=start,matched=matched,written=written,moved=moved,end=end)
   except Exception as ex:
    entry.update(passed=False,error=str(ex))
    try:page.screenshot(path=str(E/f'{kind}-{mode}-failure.png'),timeout=5000)
    except Exception:pass
   finally:
    entry.update(pageErrors=errors,httpErrors=http,blockedMedia=blocked);results.append(entry);print(json.dumps(entry),flush=True);c.close()
 browser.close()
(E/'browser-results.json').write_text(json.dumps(results,indent=2)+'\n')
for server in servers:server.shutdown()
assert all(r['passed'] for r in results), results
