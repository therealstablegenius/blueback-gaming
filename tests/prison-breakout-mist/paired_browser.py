"""Paired offline actual Prison Breakout form-control smoke and fixed-camera captures."""
import argparse, functools, json, threading, base64
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright

p=argparse.ArgumentParser()
p.add_argument('--fixture',required=True)
p.add_argument('--output',required=True)
a=p.parse_args()
out=Path(a.output);out.mkdir(parents=True,exist_ok=True)
class H(SimpleHTTPRequestHandler):
    def log_message(self,*_): pass
    def do_GET(self):
        if self.path=='/favicon.ico':
            self.send_response(204);self.end_headers();return
        super().do_GET()
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=a.fixture))
threading.Thread(target=server.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{server.server_port}'
INIT="""(() => {
  let seed=1357911;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const native=requestAnimationFrame.bind(window);
  // Pause only the original named game animation callback. The native UI keeps scheduling.
  window.requestAnimationFrame=cb=>cb.name==='animate'?0:native(cb);
})()"""
READ="""() => {
 const {drac,pl,playerGroup,cells}=PW,{renderer}=__prisonQA,r=drac.mesh.children;
 const meshes=o=>{let a=[];o.traverse(n=>{if(n.isMesh)a.push(n);});return a;};
 const shown=o=>{for(let n=o;n;n=n.parent)if(!n.visible)return false;return true;};
 const body=r.slice(0,9).flatMap(meshes),live=body.filter(shown);
 const tri=xs=>xs.reduce((s,o)=>s+(o.geometry.index?.count??o.geometry.attributes.position.count)/3,0);
 return {form:pl.form,dashing:drac.state.isMistDashing,energy:drac.state.bloodEnergy,position:playerGroup.position.toArray(),
  visibleSolids:live.length,visibleSolidTriangles:tri(live),solidTriangles:tri(body),mistMeshes:meshes(r[10]).filter(shown).length,
  bats:r.slice(11,16).filter(shown).length,limbs:r[16].visible,cells:cells.length,escaped:PW.escaped,calls:renderer.info.render.calls,
  triangles:renderer.info.render.triangles,canvas:[renderer.domElement.width,renderer.domElement.height],
  hud:document.querySelector('#form-badge').textContent};
}"""
DETAIL="""async () => {
 const T=await import('./three.module.js'),{renderer,scene,camera}=__prisonQA;
 const {playerGroup}=PW,base=playerGroup.position;
 const aspect=renderer.domElement.width/renderer.domElement.height,height=2.8,width=height*aspect;
 const c=new T.OrthographicCamera(-width/2,width/2,height/2,-height/2,.05,25);
 c.position.set(base.x,base.y+1.62,base.z+3.8);c.lookAt(base.x,base.y+1.35,base.z);c.updateMatrixWorld();
 renderer.render(scene,c);
 const png=renderer.domElement.toDataURL('image/png').split(',')[1];
 const detail={png,width,height,eye:c.position.clone().sub(base).toArray(),triangles:renderer.info.render.triangles,calls:renderer.info.render.calls};
 renderer.render(scene,camera);return detail;
}"""
results=[]
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox','--mute-audio'])
    for device,cfg in [('desktop',{'viewport':{'width':1280,'height':800}}),('touch',{'viewport':{'width':390,'height':844},'is_mobile':True,'has_touch':True,'device_scale_factor':1})]:
      for phase in ['before','after']:
        context=b.new_context(**cfg,reduced_motion='reduce')
        page=context.new_page();errors=[];failed=[];external=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
        page.on('response',lambda r:failed.append([r.status,r.url]) if r.status>=400 else None)
        def route(r):
          if r.request.url.startswith(origin+'/'):r.continue_()
          else:external.append(r.request.url);r.abort()
        page.route('**/*',route);page.add_init_script(INIT)
        page.goto(f'{origin}/{phase}/prison-werewolf.html',wait_until='load',timeout=120000)
        page.wait_for_function('!!window.PW && !!window.__prisonQA',polling=100,timeout=120000)
        def action(key):
          if device=='touch': page.locator(f'[data-code="{key}"]').tap()
          else:page.keyboard.press(key)
        def ticks(n):
          page.evaluate('(n)=>{for(let i=0;i<n;i++)PW.step(.05);const q=__prisonQA;q.renderer.render(q.scene,q.camera);}',n)
        ticks(1)
        human=page.evaluate(READ);assert human['form']=='human' and human['calls']>0 and human['cells']==6,human
        action('KeyV');ticks(1)
        idle=page.evaluate(READ);assert idle['form']=='drac' and idle['hud']=='FORM: AFRO DRAC' and idle['visibleSolids']==15 and idle['limbs'],idle
        # Actual visible keyboard / touch ability, deterministic single tick for matched captures.
        action('ShiftLeft');ticks(1)
        mist=page.evaluate(READ)
        assert mist['dashing'] and mist['mistMeshes']==10 and mist['bats']==5 and not mist['limbs'],mist
        assert mist['visibleSolids']==(5 if phase=='before' else 0),mist
        assert mist['visibleSolidTriangles']==(148 if phase=='before' else 0),mist
        assert mist['position'][2]>idle['position'][2] and mist['energy']<idle['energy'],mist
        page.screenshot(path=str(out/f'{phase}-{device}-play.png'),animations='disabled')
        detail=page.evaluate(DETAIL)
        (out/f'{phase}-{device}-detail.png').write_bytes(base64.b64decode(detail.pop('png')))
        ticks(10)
        restored=page.evaluate(READ);assert not restored['dashing'] and restored['visibleSolids']==15 and restored['limbs'] and restored['mistMeshes']==0,restored
        action('KeyV');ticks(1)
        human_again=page.evaluate(READ);assert human_again['form']=='human' and human_again['visibleSolids']==0 and human_again['escaped']==0,human_again
        assert not errors and not failed and not external,{'errors':errors,'http':failed,'external':external}
        r={'device':device,'phase':phase,'browser':b.version,'human':human,'idle':idle,'mist':mist,'restored':restored,'humanAgain':human_again,'detail':detail,'errors':errors,'httpErrors':failed,'externalRequests':external}
        results.append(r);print(json.dumps(r),flush=True);context.close()
    b.close()
  for device in ('desktop','touch'):
    x,y=[r for r in results if r['device']==device]
    for field in ('position','energy','solidTriangles','canvas'):
      assert x['mist'][field]==y['mist'][field], (device,field,x['mist'],y['mist'])
    for field in ('width','height','eye'):
      assert x['detail'][field]==y['detail'][field],(device,field)
    assert x['idle']['solidTriangles']==y['idle']['solidTriangles']
  print('4/4 offline playable paired tests: form, mist, movement, recovery, matched camera.',flush=True)
finally:
  (out/'browser.json').write_text(json.dumps(results,indent=2))
  server.shutdown()
