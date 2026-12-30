"""Offline title-only browser gate. Usage: python fan_wheelchair_browser.py BASELINE CANDIDATE THREE_R160 OUTPUT.
Both roots contain public/misfits/number-one-fan. No production or remote video requests.
Requires Python Playwright and a Chromium executable (CHROMIUM env override).
"""
import base64, functools, hashlib, http.server, json, math, os, pathlib, sys, threading
from playwright.sync_api import sync_playwright

baseline, candidate, three, output = map(lambda p: pathlib.Path(p).resolve(), sys.argv[1:])
output.mkdir(parents=True, exist_ok=True)
assert hashlib.sha1(b"blob "+str(three.stat().st_size).encode()+b"\0"+three.read_bytes()).hexdigest()=="0c2f4ba351000d47f413873d8bb9c1a2f18cb37a"
servers=[]
for root in (baseline,candidate):
    server=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(root/"public")))
    threading.Thread(target=server.serve_forever,daemon=True).start();servers.append(server)

MEASURE = """() => {
 const s=new THREE.Scene(), g=buildWheelchair(s,0,0);
 const other=buildWheelchair(new THREE.Scene(),4,5);
 const box=new THREE.Box3().setFromObject(g,true), dims=box.getSize(new THREE.Vector3()).toArray();
 const meshes=[],otherMeshes=[];g.traverse(o=>{if(o.isMesh)meshes.push(o)});other.traverse(o=>{if(o.isMesh)otherMeshes.push(o)});
 const tires=meshes.filter(o=>o.geometry.type==='TorusGeometry'&&!o.name.includes('handrim'));
 const bounds=tires.map(o=>{const bb=new THREE.Box3().setFromObject(o,true);return {name:o.name,min:bb.min.toArray(),max:bb.max.toArray(),size:bb.getSize(new THREE.Vector3()).toArray()};});
 const candidate=typeof rollWheelchair==='function';
 const seat=candidate?g.getObjectByName('seat'):g.children[4];
 const sb=new THREE.Box3().setFromObject(seat,true);
 const shared=meshes.every(o=>otherMeshes.some(p=>p.geometry===o.geometry&&p.material===o.material));
 const triangles=meshes.reduce((a,m)=>a+(m.geometry.index?m.geometry.index.count:m.geometry.attributes.position.count)/3,0);
 const report={tier:g.userData.qualityTier||'original',dims,tires:bounds,seat:{min:sb.min.toArray(),max:sb.max.toArray()},meshes:meshes.length,triangles,geometries:new Set(meshes.map(m=>m.geometry)).size,materials:new Set(meshes.map(m=>m.material)).size,shared,three:THREE.REVISION};
 if(candidate){
   const wings=g.children.filter(o=>o.userData.rollRadius);
   const d=.17;rollWheelchair(g,d);
   report.roll= wings.map(w=>({radius:w.userData.rollRadius,angle:w.rotation.x}));
   report.stationary=g.position.toArray();
   report.materialsPBR=[g.getObjectByName('seat'),g.getObjectByName('rear-wheel-L').getObjectByName('rear-tire'),g.getObjectByName('rear-axle-L')].map(o=>[o.material.roughness,o.material.metalness]);
   rollWheelchair(g,-d);
 }
 s.background=new THREE.Color(0x363e46);
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(8,8),new THREE.MeshStandardMaterial({color:0x93918c,roughness:0.95}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;s.add(floor);
 s.add(new THREE.HemisphereLight(0xffedcf,0x506075,1.6));
 const sun=new THREE.DirectionalLight(0xffecd1,2.2);sun.position.set(-3,5,4);sun.castShadow=true; sun.shadow.mapSize.set(1024,1024);s.add(sun);
 const cam=new THREE.PerspectiveCamera(36,640/480,.05,40);cam.position.set(2.4,1.68,2.85);cam.lookAt(0,0.5,0);
 renderer.setPixelRatio(1);renderer.setSize(640,480,false);renderer.render(s,cam);
 report.png=renderer.domElement.toDataURL('image/png').split(',')[1];
 return report;
}"""
def touch_hold(page, selector, duration, horizontal=0, vertical=0, until=None):
    box=page.locator(selector).bounding_box()
    assert box, selector
    x=box['x']+box['width']*(0.5+horizontal);y=box['y']+box['height']*(.5+vertical)
    session=page.context.new_cdp_session(page)
    session.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
    if until:page.wait_for_function(until,timeout=15000)
    else:page.wait_for_timeout(duration)
    session.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    session.detach()

def test(browser,server,variant,profile):
    is_mobile=profile=='mobile'
    ctx=browser.new_context(viewport={'width':390,'height':844} if is_mobile else {'width':1100,'height':720},device_scale_factor=2 if profile in ('high','mobile') else 1,has_touch=is_mobile,is_mobile=is_mobile)
    page=ctx.new_page();errors=[]; blocked=[]
    page.on('pageerror',lambda exc: errors.append(str(exc)))
    url=f'http://127.0.0.1:{server.server_port}/misfits/number-one-fan/'
    def route(r):
        u=r.request.url
        if u.startswith(f'http://127.0.0.1:{server.server_port}/'):r.continue_()
        elif u=='https://cdnjs.cloudflare.com/ajax/libs/three.js/0.160.0/three.min.js':r.fulfill(path=str(three),content_type='application/javascript')
        else:blocked.append(u.split('/')[2]);r.abort()
    page.route('**/*',route)
    page.add_init_script("""if(window===window.top) localStorage.setItem('numberOneFanSaveV1',JSON.stringify({unlocked:9,tagged:{},pages:0,chapters:[],ending:null,l7warned:false}));const raf=window.requestAnimationFrame;window.requestAnimationFrame=fn=>window.__freezeFrame?0:raf(fn);""")
    page.goto(url,wait_until='domcontentloaded')
    page.locator('#start-now').click(timeout=20000)
    page.evaluate('renderer.setPixelRatio(.75);resize()')
    page.locator('#level-select button').nth(2).click()
    page.wait_for_function("levelNum===3 && L.pages===0 && renderer.info.render.calls>0")
    assert page.locator('#level-title').inner_text().startswith('Level 3')
    if is_mobile:touch_hold(page,'#btn-e',1000,until='L.pages>0')
    else:
        page.keyboard.down('e');page.wait_for_function('L.pages>0',timeout=15000);page.keyboard.up('e')
    pages=page.evaluate('L.pages')
    assert 0<pages<25, pages
    pos0=page.evaluate('player.pos.toArray()')
    if is_mobile:touch_hold(page,'#stick',550,vertical=-.37,until=f'player.pos.z < {pos0[2]-.02}')
    else:
        page.keyboard.down('w');page.wait_for_function(f'player.pos.z < {pos0[2]-.02}',timeout=15000);page.keyboard.up('w')
    pos1=page.evaluate('player.pos.toArray()')
    assert math.dist(pos0,pos1)>0.02,(pos0,pos1)
    page.evaluate("window.__freezeFrame=true");page.wait_for_timeout(200)
    report=page.evaluate(MEASURE)
    png=base64.b64decode(report.pop('png')); filename=f'{variant}-{profile}.png';(output/filename).write_bytes(png)
    report['image']={'file':filename,'sha256':hashlib.sha256(png).hexdigest()}
    # Exercise the existing level-nine vehicle update, not the story confrontation; fixture
    # positions are loopback/test only. Use actual keyboard/touch for steer and release.
    page.evaluate("""() => {renderer.setPixelRatio(.75);resize();
       startLevel(9); L.phase='run'; L.skipPlayerMove=true; player.mesh.visible=false;
       L.chair={x:0,z:25,speed:0}; player.vehicleChair=buildWheelchair(scene,0,25);
       window.__freezeFrame=false; requestAnimationFrame(animate);
    }""")
    page.wait_for_function('L.chair.z>25.01')
    first=page.evaluate('({x:L.chair.x,z:L.chair.z})')
    if is_mobile:touch_hold(page,'#stick',600,.37,until='L.chair.x > '+str(first['x']+.01))
    else:
        page.keyboard.down('d');page.wait_for_function('L.chair.x > '+str(first['x']+.01),timeout=15000);page.keyboard.up('d')
    page.evaluate("window.__freezeFrame=true");page.wait_for_timeout(150)
    final=page.evaluate("""() => ({x:L.chair.x,z:L.chair.z,speed:L.chair.speed,
       pos:player.vehicleChair.position.toArray(),yaw:player.vehicleChair.rotation.y,
       wheels:player.vehicleChair.children.filter(w=>w.userData.rollRadius).map(w=>({radius:w.userData.rollRadius,a:w.rotation.x})),
       stillRun:L.phase==='run',save:JSON.parse(localStorage.getItem('numberOneFanSaveV1')),released:!keys.KeyD&&!joy.active})""")
    assert final['stillRun'] and final['released'] and final['x']>first['x']+.01 and final['z']>first['z'] and final['speed']>0, (first,final)
    assert abs(final['pos'][0]-final['x'])<1e-8 and abs(final['pos'][2]-final['z'])<1e-8
    if variant=='candidate':
        assert len(final['wheels'])==4
        for w in final['wheels']:
            expected=((final['z']-25)/w['radius'])%(2*math.pi)
            assert abs(math.atan2(math.sin(w['a']-expected),math.cos(w['a']-expected)))<1e-5,(w,expected)
        assert all(abs(t['min'][1])<1e-6 for t in report['tires']),report['tires']
        assert all(t['size'][0]<t['size'][1]*.35 and abs(t['size'][1]-t['size'][2])<1e-6 for t in report['tires'])
        assert report['shared'] and report['stationary']==[0,0,0] and report['tier']==profile
        assert all(abs(w['angle']-.17/w['radius'])<1e-8 for w in report['roll'])
        assert report['seat']['max'][1]>.48 and report['seat']['max'][1]<.51
        assert report['triangles']<10000
    assert report['three']=='160'
    assert final['save']['unlocked']==9 and final['save']['chapters']==[]
    assert not errors,errors
    report.update({'profile':profile,'variant':variant,'playing':{'pages':pages,'movementMetres':math.dist(pos0,pos1),'vehicle':final,'initialVehicle':first},'externalHostsBlocked':sorted(set(blocked)),'pageErrors':errors})
    ctx.close()
    print(f"{variant} {profile}: PASS {report['triangles']} triangles, {pages:.2f} pages, {final['z']-25:.3f} m forward",flush=True)
    return report

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    reports=[]
    try:
        for profile in ('medium','high','mobile'):
            for variant,server in zip(('baseline','candidate'),servers):
                reports.append(test(browser,server,variant,profile))
    finally:browser.close()
(output/'results.json').write_text(json.dumps(reports,indent=2)+'\n')
print('All six actual browser cases passed.')
