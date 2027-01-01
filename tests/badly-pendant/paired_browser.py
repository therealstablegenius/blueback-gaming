"""Paired offline Badly Broken actual chapter and original lamp. Voices disabled by existing user setting."""
import argparse
import base64
import functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import threading

from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument('--fixture', required=True)
parser.add_argument('--output', required=True)
args = parser.parse_args()
out = Path(args.output)
out.mkdir(parents=True, exist_ok=True)

class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *_): pass
    def do_GET(self):
        if self.path == '/favicon.ico':
            self.send_response(204); self.end_headers(); return
        super().do_GET()

server = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Handler, directory=args.fixture))
threading.Thread(target=server.serve_forever, daemon=True).start()
origin = f'http://127.0.0.1:{server.server_port}'
read = """async () => {
  const T = await import('./three.module.js'), {W,g,run} = Badly;
  let mesh;
  W.scene.traverse(m => {if(m.isInstancedMesh && m.geometry.parameters?.width === .16 && m.geometry.parameters?.height === .025) mesh=m;});
  if (!mesh) throw Error('missing actual chapter prop');
  const matrices=[], a=new T.Matrix4(), v=new T.Vector3();
  for(let i=0;i<mesh.count;i++){mesh.getMatrixAt(i,a);matrices.push([v.setFromMatrixPosition(a).x,v.y,v.z]);}
  const gap=Math.max(...matrices.slice(0,32).map(p=>Math.abs(p[1]-.0125-.815)));
  const upperGap=Math.max(0,...matrices.slice(32).map((p,i)=>Math.abs(p[1]-matrices[i][1]-.025)));
  const parts=['beam','canopy','stem','socket'].map(n=>W.scene.getObjectByName('ledger-lamp-'+n)).filter(Boolean);
  const bulb=[],lights=[]; W.scene.traverse(o=>{if(o.isMesh&&o.geometry.parameters?.radius===.09&&o.position.y===2.4&&o.position.z===-.5)bulb.push(o);if(o.isPointLight&&o.position.y===2.3&&o.position.z===-.5)lights.push(o);});
  if(bulb.length!==1||lights.length!==1)throw Error('original bulb or light missing');
  const aabb=o=>new T.Box3().setFromObject(o), b=parts.map(aabb), bb=aabb(bulb[0]);
  const gaps=b.length===4?[b[0].min.y-b[1].max.y,b[1].min.y-b[2].max.y,b[2].min.y-b[3].max.y,b[3].min.y-bb.max.y]:[];
  return {parts:parts.length, mountTriangles:parts.reduce((n,m)=>n+m.geometry.index.count/3,0),gaps,
    bulb:bulb[0].position.toArray(),light:lights[0].position.toArray(),chapter:g.chapter,cash:run().cash, count:mesh.count,uuid:mesh.uuid, gap,upperGap,
    calls:W.renderer.info.render.calls,triangles:W.renderer.info.render.triangles,
    geometryTriangles:mesh.geometry.index.count/3*mesh.count, save:JSON.parse(localStorage.getItem('badly.chapter')),
    canvas:[W.renderer.domElement.width,W.renderer.domElement.height], position:[W.eye.x,W.eye.y,W.eye.z]};
}"""
detail = """async () => {
  const T = await import('./three.module.js'), {W}=Badly;
  const aspect=innerWidth/innerHeight, height=1.85, width=height*aspect;
  const c=new T.OrthographicCamera(-width/2,width/2,height/2,-height/2,.08,25);
  c.position.set(0,3.0,2.3);c.lookAt(0,3.0,-.5);c.updateMatrixWorld();
  const projected=[];
  for(const x of [-.1,.1])for(const y of [2.31,3.72]) projected.push(new T.Vector3(x,y,-.5).project(c).toArray());
  if(projected.some(p=>Math.abs(p[0])>=.97||Math.abs(p[1])>=.97))throw Error('pendant is clipped in paired camera');
  let lamp;W.scene.traverse(m=>{if(m.isPointLight&&m.position.y===2.3&&m.position.z===-.5)lamp=m;});
  const old=lamp?.intensity, prev=W.hold; W.hold=true;if(lamp)lamp.intensity=15;
  try {W.renderer.render(W.scene,c);return {png:W.renderer.domElement.toDataURL('image/png').split(',')[1],camera:[width,height],projected};}
  finally {if(lamp)lamp.intensity=old;W.hold=prev;}
}"""
results=[]
try:
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox','--mute-audio'])
        for device, cfg in [('desktop',{'viewport':{'width':1280,'height':800}}),
                            ('touch',{'viewport':{'width':390,'height':844},'is_mobile':True,'has_touch':True,'device_scale_factor':1})]:
            for phase in ('before','after'):
                context=browser.new_context(**cfg)
                page=context.new_page()
                errors=[]; external=[]; failed=[]
                page.on('pageerror',lambda e:errors.append(str(e)))
                page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
                page.on('response',lambda r:failed.append([r.status,r.url]) if r.status>=400 else None)
                def gate(route):
                    if route.request.url.startswith(origin+'/'):
                        route.continue_()
                    else:
                        external.append(route.request.url);route.abort()
                page.route('**/*',gate)
                page.add_init_script("""localStorage.setItem('badly.chapter','4');localStorage.setItem('badly.run',JSON.stringify({cash:9}));localStorage.setItem('badly.voices','off');""")
                page.goto(f'{origin}/{phase}/badly-broken.html',wait_until='load',timeout=120000)
                page.wait_for_function('!!window.Badly',timeout=120000)
                action=lambda loc: loc.tap() if device=='touch' else loc.click()
                action(page.locator('#resume'))
                page.wait_for_function("window.Badly.g.chapter===4 && !document.querySelector('#talk').hidden && !document.querySelector('#veil').classList.contains('on')",timeout=120000)
                # Desktop's existing skin-rig async upgrade is part of this exact scene.
                rigs=page.evaluate("""async () => {const a=[];Badly.W.scene.traverse(o=>{if(o.userData.humanReady)a.push(o.userData.humanReady);});return Promise.all(a);}""")
                if device=='desktop': assert rigs and all(rigs),rigs
                assert all(rigs),rigs
                page.wait_for_timeout(300)
                initial=page.evaluate(read)
                assert initial['chapter']==4 and initial['count']==99 and initial['cash']==9 and initial['save']==4,initial
                assert initial['calls']>0 and initial['triangles']>0,initial
                page.screenshot(path=str(out/f'{phase}-{device}-play.png'),animations='disabled')
                close=page.evaluate(detail)
                (out/f'{phase}-{device}-detail.png').write_bytes(base64.b64decode(close.pop('png')))
                assert initial['gap']<1e-6 and initial['upperGap']<1e-6,initial
                assert initial['bulb']==[0,2.4,-.5] and initial['light']==[0,2.3,-.5],initial
                if phase=='after':
                    assert initial['parts']==4 and initial['mountTriangles']==156,initial
                    assert all(-.011<=n<=1e-6 for n in initial['gaps']),initial
                else:
                    assert initial['parts']==0 and initial['mountTriangles']==0,initial
                # Actual visible controls; choose the first in-game option and observe existing refill.
                action(page.locator('#picks button').first)
                page.wait_for_function("document.querySelectorAll('#picks button').length===3 && !document.querySelector('#talk').hidden",timeout=120000)
                action(page.locator('#picks button').first)
                page.wait_for_function('Badly.run().cash===5',timeout=120000)
                updated=page.evaluate(read)
                assert updated['count']==55 and updated['cash']==5 and updated['uuid']==initial['uuid'],updated
                assert updated['chapter']==4 and updated['save']==4,updated
                assert updated['gap']<1e-6 and updated['upperGap']<1e-6,updated
                assert updated['parts']==initial['parts'] and updated['mountTriangles']==initial['mountTriangles'],updated
                assert not errors and not external and not failed,{'errors':errors,'external':external,'failed':failed}
                result={'phase':phase,'device':device,'browser':browser.version,'humanReady':rigs,'start':initial,'refill':updated,'detail':close,'errors':errors,'external':external,'httpErrors':failed}
                results.append(result);print(json.dumps(result),flush=True);context.close()
        browser.close()
    for device in ('desktop','touch'):
        a,b=[r for r in results if r['device']==device]
        assert a['detail']['camera']==b['detail']['camera'] and a['start']['position']==b['start']['position']
        assert a['start']['geometryTriangles']==b['start']['geometryTriangles']
        assert a['refill']['geometryTriangles']==b['refill']['geometryTriangles']
    print('4/4 actual offline playable room cases, paired camera, original light and prop budget verified',flush=True)
finally:
    (out/'browser.json').write_text(json.dumps(results,indent=2))
    server.shutdown()
