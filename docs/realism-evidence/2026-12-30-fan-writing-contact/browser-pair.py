import base64, json, threading, os, pathlib, time, math, hashlib
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path.cwd()
E=ROOT/'evidence'
PATH='public/misfits/number-one-fan'
APPEND=r"""
window.__fanProbe = {
 state:()=>({level:levelNum, pages:L.pages, x:player.pos.x,z:player.pos.z,
   save:JSON.parse(localStorage.getItem(SAVE_KEY)||'{}'),joy:joy.active,touchE:touchE,revision:THREE.REVISION,
   hud:$('level-title').textContent}),
 capture:()=>{
   const tray=world.children.find(o=>o.isMesh&&o.position.x===HOUSE.typePos.x&&o.position.y===.95);
   const writer=world.children.find(o=>o.isGroup&&o.position.x===HOUSE.typePos.x&&o.position.y===1.12);
   if(!tray||!writer)throw Error('missing actual house meshes');
   const s=new THREE.Scene();s.background=new THREE.Color(0x201814);
   const a=tray.clone(true),b=writer.clone(true);a.position.x=b.position.x=0;a.position.z=b.position.z=0;s.add(a,b);
   const floor=new THREE.Mesh(new THREE.PlaneGeometry(6,6),MAT.floor);floor.rotation.x=-Math.PI/2;
   floor.receiveShadow=true;s.add(floor);
   s.add(new THREE.HemisphereLight(0xffedd7,0x514034,2));
   const l=new THREE.DirectionalLight(0xffdfb5,2.2);l.position.set(3,5,4);s.add(l);
   const c=new THREE.PerspectiveCamera(42,innerWidth/innerHeight,.1,20);c.position.set(2.6,1.7,2.8);c.lookAt(0,.66,0);
   renderer.render(s,c);
   const info={calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,legs:tray.children.length,runners:writer.children.length-2,projection:c.projectionMatrix.toArray(),pose:c.position.toArray()};
   const url=renderer.domElement.toDataURL('image/png');return {info,url};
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
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio'])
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
      content=(ROOT/mode/PATH/'game.js').read_text()+APPEND
      r.fulfill(status=200,content_type='application/javascript',body=content)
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
    page.wait_for_timeout(500)
    start=page.evaluate('window.__fanProbe.state()');assert start['revision']=='160' and start['pages']==0, start
    shot=page.evaluate('window.__fanProbe.capture()')
    assert shot['info']['legs']==(0 if mode=='baseline' else 4),shot['info']
    assert shot['info']['runners']==(0 if mode=='baseline' else 2),shot['info']
    (E/f'{kind}-{mode}-fixture.png').write_bytes(base64.b64decode(shot['url'].split(',')[1]))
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
    end=page.evaluate('window.__fanProbe.state()')
    assert end['save']==start['save'] and not end['joy'] and not end['touchE'],end
    assert not errors and not http,(errors,http)
    page.screenshot(path=str(E/f'{kind}-{mode}-played.png'),timeout=30000)
    entry.update(passed=True,start=start,written=written,end=end,fixture=shot['info'])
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
