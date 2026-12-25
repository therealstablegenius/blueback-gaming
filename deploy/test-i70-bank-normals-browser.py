"""Paired local I-70 tests (no production traffic).
Arguments: built public root, original snowfall JS, current floor source root,
evidence directory. Set CHROMIUM_EXECUTABLE_PATH if browser isn't installed by Playwright.
The build root must be generated from the audited baseline; known source deltas
are served from the explicitly supplied floor source without modifying the build.
"""
import functools, http.server, json, os, pathlib, sys, threading
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

root, before, floor, output = map(pathlib.Path, sys.argv[1:])
output.mkdir(parents=True,exist_ok=True)
overlays=['truth-ave-atlas.js','bb-music.js','local-city-streets.js','prospect-core.js']
DIAG = """async ({w,h})=>{
 const T=await import('/casino-floor/three.module.js');
 const {createBanks}=await import('/casino-floor/i70-snowfall.js');
 const {gamePointAtMile,gameTangentAtMile}=await import('/casino-floor/i70-route.js');
 const {snowShader}=await import('/casino-floor/i70-snow.js');
 const scene=new T.Scene();
 scene.background=new T.Color(0xbac4cd);
 const s=6000,d=17.5;
 const pos=(s,d,y,out=new T.Vector3())=>{
   const p=gamePointAtMile(s/55,55),t=gameTangentAtMile(s/55,55);
   return out.set(p.x-t.z*d,y,p.z+t.x*d);
 };
 const bank=createBanks({THREE:T,scene,pos,bare:s=>Math.abs(s-6038)<12});
 bank.update(s,1,1);
 // Same material and snow treatment used by the game.
 bank.material.onBeforeCompile=shader=>snowShader('bank',shader,{value:1},false);
 bank.material.customProgramCacheKey=()=>'i70-bank-normal-diagnostic';
 const ground=new T.Mesh(new T.PlaneGeometry(240,240),new T.MeshLambertMaterial({color:0xb3b8be}));
 ground.rotation.x=-Math.PI/2;ground.position.copy(pos(s,0,-.032));scene.add(ground);
 const asphalt=new T.Mesh(new T.PlaneGeometry(11,80),new T.MeshLambertMaterial({color:0x343b40}));
 asphalt.rotation.x=-Math.PI/2;asphalt.position.copy(pos(s+15,12,0));
 const t=gameTangentAtMile((s+15)/55,55);asphalt.rotation.z=-Math.atan2(t.x,t.z);scene.add(asphalt);
 const sun=new T.DirectionalLight(0xfff8ee,1.7);
 sun.position.copy(pos(s+3,27,6));sun.target.position.copy(pos(s+5,18,0));
 scene.add(sun,sun.target,new T.HemisphereLight(0xdfefff,0x8d949b,.7));
 const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
 renderer.setSize(w,h,false);renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.ACESFilmicToneMapping;
 document.body.style='margin:0;overflow:hidden';document.body.replaceChildren(renderer.domElement);
 const camera=new T.PerspectiveCamera(46,w/h,.1,180);
 camera.position.copy(pos(s-6,14.1,1.65));camera.lookAt(pos(s+13,18.9,.25));
 renderer.render(scene,camera);
 return {revision:T.REVISION,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,bank:bank.info(),vertices:bank.mesh.geometry.attributes.position.count};
}"""

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
    def translate_path(self,path):
        pathname=urlparse(path).path
        if pathname=='/casino-floor/i70-snowfall.js':
            return str(self.server.variant)
        if pathname.startswith('/casino-floor/') and pathname.split('/')[-1] in overlays:
            return str(floor/pathname.split('/')[-1])
        if pathname.startswith('/truth-ave-episodes/'):
            source=floor.parent.parent/pathname.lstrip('/')
            if source.is_file(): return str(source)
        return super().translate_path(path)
    def do_GET(self):
        if urlparse(self.path).path=='/__bank_diag.html':
            self.send_response(200);self.send_header('Content-Type','text/html');self.end_headers()
            self.wfile.write(b'<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body></body></html>');return
        return super().do_GET()

def run(browser,base,tag,name,w,h,touch):
    ctx=browser.new_context(viewport={'width':w,'height':h},has_touch=touch,is_mobile=touch,
        device_scale_factor=1,reduced_motion='reduce',service_workers='block')
    page=ctx.new_page()
    page.on('pageerror',lambda e:errors.append(str(e)))
    errors=[];shader=[];missing=[]
    page.on('console',lambda m:shader.append(m.text[:500]) if any(x in m.text for x in ['WebGLProgram: Shader Error','GL_INVALID','VALIDATE_STATUS']) else None)
    page.on('response',lambda r:missing.append(r.url) if r.url.startswith(base) and r.status>=400 and urlparse(r.url).path.endswith(('.js','.webp','.glb','.css')) else None)
    page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) and '/api/' not in r.request.url else r.abort())
    page.goto(base+'/__bank_diag.html')
    metrics=page.evaluate(DIAG,{'w':w,'h':h})
    assert metrics['revision']=='170' and metrics['bank']['triangles']==3840 and metrics['vertices']==2420
    page.screenshot(path=str(output/f'{tag}-{name}-bank.jpg'),type='jpeg',quality=88)
    assert not errors and not shader,(errors,shader)
    if os.environ.get('DIAG_ONLY'):
        ctx.close()
        return {'diagnostic':metrics,'pageErrors':errors,'shaderErrors':shader,'missingAssets':missing}
    # Actual game menu and driving input on the low tier. WEATHER=snow forces
    # the game's existing test override and waits for visible snowbanks.
    ctx.add_init_script("""window.__bbTime='2026-12-25T18:00:00Z'; let seed=1970;
    Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);""")
    page.goto(base+'/casino-floor/i70.html?night=0&wx='+os.environ.get('WEATHER','clear')+'&season=winter&quality=low',wait_until='domcontentloaded',timeout=90000)
    try:
        page.wait_for_function("window.I70 && I70.st && I70.snow",timeout=30000)
    except Exception as exc:
        result={'diagnostic':metrics,'playableFailure':str(exc),'pageErrors':errors,'shaderErrors':shader,'missingAssets':missing}
        print(tag,name,result,flush=True);ctx.close();return result
    def press(sel): return page.locator(sel).tap(timeout=30000) if touch else page.locator(sel).click(timeout=30000)
    press('[data-mode="open"]');press('#i70-go')
    page.wait_for_function("I70.st.phase==='drive'",timeout=30000)
    if os.environ.get('WEATHER')=='snow':
        page.wait_for_function("I70.snow.active && I70.snow.banks.mesh.visible",timeout=120000)
    before_s=page.evaluate('I70.st.s')
    if touch:
        box=page.locator('#t-gas').bounding_box()
        assert box
        cdp=ctx.new_cdp_session(page)
        cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':box['x']+box['width']/2,'y':box['y']+box['height']/2}]})
    else: page.keyboard.down('ArrowUp')
    page.wait_for_function("start=>I70.st.s>start+2 && I70.st.v>1",arg=before_s,timeout=45000)
    if touch: cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    else: page.keyboard.up('ArrowUp')
    state=page.evaluate("""()=>({phase:I70.st.phase,s:I70.st.s,speed:I70.st.v,cover:I70.snow.cover,
      visible:I70.snow.banks.mesh.visible,info:I70.snow.banks.info(),tier:I70.gfx.tier})""")
    assert state['phase']=='drive' and state['s']>before_s
    if os.environ.get('WEATHER')=='snow': assert state['visible'] and state['cover']==1
    assert not errors and not shader and not missing,(errors,shader,missing)
    ctx.close()
    return {'diagnostic':metrics,'playable':state,'pageErrors':errors,'shaderErrors':shader,'missingAssets':missing}

results={}
with sync_playwright() as p:
    args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE_PATH'),headless=True,args=args)
    for tag,variant in [('before',before),('after',floor/'i70-snowfall.js')]:
        server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)))
        server.variant=variant
        threading.Thread(target=server.serve_forever,daemon=True).start()
        base=f'http://127.0.0.1:{server.server_port}'
        try:
            if os.environ.get('VARIANT') and os.environ['VARIANT'] != tag: continue
            results[tag]={}
            for name,w,h,touch in [('desktop',1280,720,False),('touch',390,844,True)]:
                results[tag][name]=run(browser,base,tag,name,w,h,touch)
                print(tag,name,results[tag][name],flush=True)
                (output/('browser-results.json' if os.environ.get('DIAG_ONLY') else 'playable-results.json')).write_text(json.dumps(results,indent=2)+'\n')
        finally:server.shutdown();server.server_close()
    browser.close()
assert not any('playableFailure' in case for variant in results.values() for case in variant.values()),'game did not initialize'
