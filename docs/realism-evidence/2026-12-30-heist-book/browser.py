"""Paired local Heist renderer + practice-input probe. Staged exact source directories
heist-before/heist-after, generated r170 vendor from public/the-holler/vendor.
Never sends external or account requests. Test-only module suffix used identically."""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
import os, json, copy
from playwright.sync_api import sync_playwright

OUT=Path(__file__).resolve().parent
HOOK=r"""
window.__probe={
  step(n){for(let i=0;i<n;i++)loop(last+1000/60);},
  state(){return {phase:st.phase,practice:st.practice,x:me.x,z:me.z,hp:me.hp,
    ammo:st.ammo,loot:st.loot,door:st.door,guardCount:combat.alive,draws:window.__rngCount,
    save:localStorage.getItem(SAVE_KEY),mx:touch.mx,mz:touch.mz}},
  bookView(){
    const b=scene.children.find(o=>o.isMesh&&o.geometry?.type==='BoxGeometry'
      &&Math.abs(o.geometry.parameters.width-.9)<1e-8&&Math.abs(o.geometry.parameters.height-.14)<1e-8
      && Math.abs(o.geometry.parameters.depth-.65)<1e-8);
    if(!b)throw Error('original book not found');
    viewmodel&&(viewmodel.visible=false);
    document.querySelectorAll('body > div:not(#stage)').forEach(o=>o.style.display='none');
    const target=new THREE.Vector3(b.position.x,1.17,b.position.z);
    camera.position.copy(target).add(new THREE.Vector3(1.45,.91,-1.6));
    camera.lookAt(target);renderer.render(scene,camera);
    return {calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,
      camera:camera.position.toArray(),quaternion:camera.quaternion.toArray(),
      bookTriangles:b.geometry.index.count/3,
      bookMaterials:Array.isArray(b.material)?b.material.length:1,
      colorAttribute:!!b.geometry.attributes.color, gl:renderer.getContext().getParameter(renderer.getContext().VERSION)};
  }
};
"""
INIT="""(()=>{let s=0x9467ab21;window.__rngCount=0; Math.random=()=>{window.__rngCount++;s=(1664525*s+1013904223)>>>0;return s/4294967296;};
window.requestAnimationFrame=()=>1;window.cancelAnimationFrame=()=>{};
HTMLCanvasElement.prototype.requestPointerLock=function(){return Promise.resolve()};
})();"""
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
# Run against a copy; restore exact files afterwards.
orig={}
for variant in ('before','after'):
    p=Path(f'heist-{variant}/heist.js')
    orig[p]=p.read_text()
    p.write_text(orig[p]+HOOK)
server=ThreadingHTTPServer(('127.0.0.1',0),Quiet); Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
rows=[]
try:
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM','/tmp/chromium'),
          headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-background-networking','--mute-audio'])
        for mobile in (False,True):
            for variant in ('before','after'):
                label=('touch' if mobile else 'desktop')+'-'+variant
                ctx=browser.new_context(viewport={'width':390,'height':844} if mobile else {'width':1280,'height':720},
                    device_scale_factor=1,has_touch=mobile,is_mobile=mobile,reduced_motion='reduce')
                ctx.add_init_script(INIT)
                blocked=[]; errors=[]; failed=[]; console_err=[]
                def route(r):
                    req=r.request
                    if req.url.startswith(url) and req.url.endswith('/campaign/pack.json'):
                        return r.fulfill(status=200,content_type='application/json',body='{"on":false,"signs":[],"banners":[],"videos":[]}')
                    if req.url.startswith(url) and '/casino/me' in req.url:
                        return r.fulfill(status=200,content_type='application/json',body='{}')
                    if req.url.startswith(url):
                        if req.method!='GET': raise AssertionError('unexpected local mutation')
                        return r.continue_()
                    blocked.append(req.url.split('?')[0]); return r.abort()
                ctx.route('**/*',route)
                page=ctx.new_page()
                page.on('pageerror',lambda e:errors.append(str(e)))
                page.on('response',lambda r:failed.append([r.status,r.url]) if r.status>=400 and '/casino/me' not in r.url else None)
                page.on('console',lambda msg:console_err.append(msg.text) if msg.type=='error' else None)
                page.goto(url+f'heist-{variant}/heist.html?quality=low&crew=off',wait_until='domcontentloaded')
                page.wait_for_function('window.__probe && window.Heist',timeout=20000)
                page.evaluate('__probe.step(2)')
                page.locator('#hx-practice').click()
                page.wait_for_function("Heist.st.phase==='job'")
                page.evaluate('__probe.step(2)')
                initial=page.evaluate('__probe.state()')
                if mobile:
                    cdp=ctx.new_cdp_session(page)
                    cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':65,'y':440,'id':1}]})
                    cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':65,'y':370,'id':1}]})
                else:
                    page.keyboard.down('w')
                page.evaluate('__probe.step(18)')
                moved=page.evaluate('__probe.state()')
                if mobile:
                    cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
                else: page.keyboard.up('w')
                page.evaluate('__probe.step(2)')
                released=page.evaluate('__probe.state()')
                assert initial['practice'] and initial['phase']=='job' and moved['z']>initial['z']+.3,(label,initial,moved)
                assert moved['z']==released['z'],(label,moved,released)
                assert released['loot']==0 and released['door']==False and released['save'] is None,(label,released)
                # Separate deterministic diagnostic camera; no gameplay teleport.
                metrics=page.evaluate('__probe.bookView()')
                page.screenshot(path=str(OUT/(label+'.png')))
                assert not errors and not failed,(label,errors,failed,console_err)
                row={'label':label,'browser':browser.version,'initial':initial,'moved':moved,'released':released,'metrics':metrics,'blocked':blocked,'console_errors':console_err}
                rows.append(row)
                print(label,'PASS movement',round(moved['z']-initial['z'],4),'m, book triangles',metrics['bookTriangles'],flush=True)
                ctx.close()
        browser.close()
    for device in ('desktop','touch'):
        a,b=[r for r in rows if r['label'].startswith(device)]
        for state in ('initial','moved','released'):
            for key in a[state]:
                av,bv=a[state][key],b[state][key]
                if key in ('x','z'): assert abs(av-bv)<1e-12,(device,state,key,av,bv)
                else: assert av==bv,(device,state,key,av,bv)
        for key in ('calls','camera','quaternion','bookMaterials'): assert a['metrics'][key]==b['metrics'][key],(device,key)
        assert a['metrics']['bookTriangles']==12 and b['metrics']['bookTriangles']==48
        print(device,'paired state (position within 1e-12m) and camera equality PASS; draw calls',a['metrics']['calls'], 'triangles',a['metrics']['triangles'],'->',b['metrics']['triangles'])
finally:
    (OUT/'browser-results.json').write_text(json.dumps(rows,indent=2)+'\n')
    for p,s in orig.items():p.write_text(s)
    server.shutdown()
