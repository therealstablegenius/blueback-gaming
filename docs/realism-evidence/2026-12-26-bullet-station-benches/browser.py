from pathlib import Path
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import functools, threading, json, os, base64, traceback
root=Path.cwd(); out=root/'evidence'; results=[]
class H(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
def run(p,rev,mobile):
    name=f'{rev}-{"touch" if mobile else "desktop"}'
    row={'revision':rev,'profile':'touch' if mobile else 'desktop','checks':[],'pageErrors':[],'missing':[]}
    results.append(row)
    viewport={'width':390,'height':844} if mobile else {'width':960,'height':600}
    server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(root/rev)))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    origin=f'http://127.0.0.1:{server.server_port}'
    browser=None
    try:
        browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE_PATH','/tmp/bb-chrom158/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--no-zygote','--single-process','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio'])
        row['chromium']=browser.version
        ctx=browser.new_context(viewport=viewport,device_scale_factor=1,is_mobile=mobile,has_touch=mobile,reduced_motion='reduce' if mobile else 'no-preference',service_workers='block')
        page=ctx.new_page()
        page.on('pageerror',lambda err: row['pageErrors'].append(str(err)))
        page.on('response',lambda r: row['missing'].append(r.url.replace(origin,'')) if r.status>=400 and r.url.startswith(origin) else None)
        ctx.add_init_script("""(()=>{let s=8731;Math.random=()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296);try{localStorage.setItem('bb-bullet-quiz-voice','0')}catch{};window.speechSynthesis?.cancel();})()""")
        # Exact fetched source with test-only RAF/render hold and a same-camera station-only diagnostic.
        def route(r):
            url=r.request.url
            if not url.startswith(origin) or '/api/' in url or r.request.resource_type in ('media','websocket'):
                return r.abort()
            if url.endswith('/bullet-train.js'):
                src=(root/rev/'axiom0-casino/floor/bullet-train.js').read_text()
                src=src.replace('function loop(now) {\n  requestAnimationFrame(loop);','function loop(now) {\n  if(!window.__hold)requestAnimationFrame(loop);')
                src=src.replace('audioFrame(); renderer.render(scene, camera);','audioFrame(); if(!window.__hold)renderer.render(scene, camera);')
                src=src.replace('requestAnimationFrame(loop);\n$(\'bt-credit\')','window.__hold=true;\n$(\'bt-credit\')')
                src+="""
window.__testTrain={
 tick:()=>{loop(last+50);},state:()=>({phase:st.phase,notch:st.notch,view:st.view,dir:st.dir,s:st.s,mph:tr.mph,online:!!st.online.ws,riders:st.riders.length}),
 capture:()=>{
   const station=scene.children.find(o=>o.isGroup&&o.children.length===19&&o.children.filter(c=>c.isInstancedMesh).length===10);
   if(!station) throw new Error('station group missing');
   const preview=new THREE.Scene();preview.background=new THREE.Color(0x9cc4e4);
   const g=station.clone();g.position.set(0,0,0);g.rotation.set(0,0,0);preview.add(g);
   const hemi=new THREE.HemisphereLight(0xdfeeff,0x4a5a3a,1.1),sun=new THREE.DirectionalLight(0xfff1d6,2.4);sun.position.set(4,9,3);preview.add(hemi,sun);
   const aspect=renderer.domElement.width/renderer.domElement.height;const c=new THREE.PerspectiveCamera(aspect<.75?60:45,aspect,.1,1000);
   c.position.set(6.2,3.6,7.6);c.lookAt(9.8,2.55,4);
   renderer.render(preview,c);
   const gl=renderer.getContext(), ext=gl.getExtension('WEBGL_debug_renderer_info');
   return {png:renderer.domElement.toDataURL('image/png'),gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,camera:c.position.toArray()};
 },
 gameFrame:()=>{renderer.render(scene,camera);return renderer.domElement.toDataURL('image/png');}
};"""
                return r.fulfill(status=200,content_type='text/javascript',body=src)
            return r.continue_()
        page.route('**/*',route)
        page.goto(origin+'/axiom0-casino/floor/bullet-train.html?quality=low&noimagery&sky=day&wx=clear',wait_until='domcontentloaded',timeout=60000)
        page.wait_for_function('()=>window.__testTrain&&window.BulletTrain&&document.querySelectorAll(".bt-rider input").length===1',timeout=60000)
        row['checks'].append('actual source module and menu boot')
        page.locator('#bt-online').uncheck()
        page.locator('[data-dir="-1"]' if mobile else '[data-dir="1"]').click(timeout=20000)
        assert page.evaluate('__testTrain.state().phase')=='run'
        page.locator('.bbj-off').evaluate('(el)=>el.click()') # never request or play any external music; route blocks all
        if mobile:
            page.locator('[data-k="KeyW"]').tap(timeout=10000)
            page.locator('[data-k="KeyV"]').tap(timeout=10000)
        else:
            page.keyboard.press('KeyW');page.keyboard.press('KeyV')
        assert page.evaluate('__testTrain.state().notch')==1
        assert page.evaluate('__testTrain.state().view')=='chase'
        page.evaluate('()=>{for(let i=0;i<20;i++)__testTrain.tick()}')
        state=page.evaluate('__testTrain.state()');assert state['phase']=='run' and state['notch']==1 and not state['online']
        row['checks'].append('offline ride and real '+('touch buttons' if mobile else 'keyboard')+' throttle/camera, 20 controlled physics ticks')
        row['state']=state
        pic=page.evaluate('__testTrain.capture()')
        png=pic.pop('png'); (out/f'{name}.png').write_bytes(base64.b64decode(png.split(',')[1]));row['capture']=pic
        row['checks'].append('same-camera actual station geometry WebGL render')
        (out/'browser.json').write_text(json.dumps(results,indent=2)+'\n')
        gamepic=page.evaluate('__testTrain.gameFrame()')
        (out/f'{name}-game.png').write_bytes(base64.b64decode(gamepic.split(',')[1]))
        row['checks'].append('one actual chase-view scene frame, no continuous render')
        assert not row['pageErrors'],row['pageErrors']
    except Exception as e: row['error']=str(e)[:3000]
    finally:
        if browser: browser.close()
        server.shutdown()
        (out/'browser.json').write_text(json.dumps(results,indent=2)+'\n')
        print(name, row,flush=True)
with sync_playwright() as p:
    for mobile in (False,True):
        for rev in ('baseline','candidate'):
            run(p,rev,mobile)
