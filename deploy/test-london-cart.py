"""Offline paired actual London page test; old built page can be used if selected blobs match.
Usage: BB_DIST=... BB_BEFORE=... BB_AFTER=... CHROMIUM=... EVIDENCE=... python test-london-cart.py
All network and account APIs blocked, disposable browser contexts.
"""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
import os,json,base64,math,sys
base=Path(os.environ['BB_DIST']).resolve()
out=Path(os.environ['EVIDENCE']);out.mkdir(parents=True,exist_ok=True)
sources={k:Path(os.environ['BB_'+k.upper()]).resolve() for k in ('before','after')}
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw): super().__init__(*a,directory=str(base),**kw)
 def log_message(self,*a): pass
 def copyfile(self,source,outputfile):
  try: super().copyfile(source,outputfile)
  except (BrokenPipeError,ConnectionResetError): pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler);Thread(target=server.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{server.server_port}'
results={}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ['CHROMIUM'],args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True)
 for profile in ('desktop','touch'):
  mobile=profile=='touch'; width,height=(390,844) if mobile else (960,540)
  for ver,path in sources.items():
   c=b.new_context(viewport={'width':width,'height':height},device_scale_factor=1,is_mobile=mobile,has_touch=mobile,reduced_motion='reduce',service_workers='block')
   def route(r):
    u=r.request.url
    if not u.startswith(origin+'/') or '/api/' in u: return r.abort()
    if u.split('?')[0].endswith('/london-nightmare.js'):return r.fulfill(path=str(path),content_type='text/javascript')
    return r.continue_()
   c.route('**/*',route)
   c.add_init_script("let seed=824911;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};window.__bbTime='2026-12-21T20:00:00Z';")
   page=c.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   page.goto(origin+'/casino-floor/truth-ave.html?city=ldn&osm=0&quality=low'+('&touch=1' if mobile else ''),wait_until='domcontentloaded',timeout=60000)
   page.wait_for_function("window.TruthAve && TruthAve.nightmare && !document.querySelector('#btn-start').disabled",timeout=90000)
   start=page.locator('#btn-start');start.tap(timeout=30000) if mobile else start.click(timeout=30000)
   page.wait_for_function("TruthAve.state.phase==='running'&&TruthAve.core.tick>0",timeout=90000)
   snapshot='()=>{const t=TruthAve;return [t.core.x,t.core.z,t.state.taskIndex,t.state.health]}'
   before=page.evaluate(snapshot)
   if mobile:
    stick=page.locator('#stick').bounding_box();cdp=c.new_cdp_session(page)
    cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':stick['x']+stick['width']*.5,'y':stick['y']+stick['height']*.8}]})
    try: page.wait_for_function('([x,z])=>Math.hypot(TruthAve.core.x-x,TruthAve.core.z-z)>.35',arg=before[:2],timeout=30000)
    finally: cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});cdp.detach()
   else:
    page.keyboard.down('KeyS')
    try:page.wait_for_function('([x,z])=>Math.hypot(TruthAve.core.x-x,TruthAve.core.z-z)>.35',arg=before[:2],timeout=30000)
    finally:page.keyboard.up('KeyS')
   moved=page.evaluate(snapshot)
   if mobile:
    page.locator('#touch [data-t=more]').tap(timeout=30000)
    page.locator('#touch [data-t=pause]').tap(timeout=30000)
   else: page.keyboard.press('KeyP')
   page.wait_for_function('TruthAve.state.paused',timeout=30000)
   paused=page.evaluate(snapshot);page.wait_for_timeout(200);assert page.evaluate(snapshot)==paused
   resume=page.locator('#btn-resume');resume.tap(timeout=30000) if mobile else resume.click(timeout=30000)
   page.wait_for_function('!TruthAve.state.paused',timeout=30000)
   assert page.evaluate(snapshot)[2:]==before[2:]
   # Test-only deterministic scene selection, not a completed mission or actual travel.
   data=page.evaluate("""async(ver)=>{
     const t=TruthAve,n=t.nightmare, s=n.run.scenes.find(s=>s.kind==='cart');
     t.state.paused=true; n.run.start(s); n.build();
     const THREE=await import('/casino-floor/three.module.js'), cart=n.prop, tmp=new THREE.Matrix4(),ray=new THREE.Raycaster();
     t.scene.updateMatrixWorld(true); const batches=cart.children.filter(o=>o.userData.cartChassis);
     const aabb=m=>{m.geometry.computeBoundingBox();return m.geometry.boundingBox.clone().applyMatrix4(m.matrix)};
     const original=cart.children.filter(o=>!o.userData.cartChassis).map(o=>({position:o.position.toArray(),rotation:o.rotation.toArray(),scale:o.scale.toArray(),color:o.material.color.getHex()}));
     const floor=t.atlas.worldGroup.children.filter(o=>o.isMesh&&[t.atlas.mats.asphalt,t.atlas.mats.sidewalk,t.atlas.mats.parkGrass].includes(o.material));
     const ground=[];
     for(const x of [-.97,.97])for(const z of [-.85,.85]){
       ray.set(new THREE.Vector3(s.x+x,3,s.z+z),new THREE.Vector3(0,-1,0));const hits=ray.intersectObjects(floor,false);
       ground.push(hits.length?hits[0].point.y:null);
     }
     const tires=cart.getObjectByName('london-cart-tires'), contact=[];
     if(tires)for(let i=0;i<tires.count;i++){
       tires.getMatrixAt(i,tmp);const pos=tires.geometry.attributes.position, v=new THREE.Vector3();let min=Infinity,max=-Infinity;
       for(let j=0;j<pos.count;j++){v.fromBufferAttribute(pos,j).applyMatrix4(tmp);min=Math.min(min,v.y);max=Math.max(max,v.y);}
       contact.push({bottom:min,top:max,ground:ground[i],gap:min-ground[i]});
     }
     const bound=new THREE.Box3().setFromObject(cart,true),body=aabb(cart.children[0]);
     const batchInfo=batches.map(m=>({name:m.name,count:m.count,triangles:m.count*m.geometry.index.count/3,roughness:m.material.roughness,metalness:m.material.metalness}));
     const cam=t.camera,r=t.renderer,gl=r.getContext();
     // Identical authored camera relative to scene, no camera teleport in production code.
     cam.position.set(s.x+4.9,1.65,s.z+5.4);cam.lookAt(s.x,1.28,s.z);cam.fov=52;cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
     r.setPixelRatio(1);r.setSize(innerWidth,innerHeight);r.info.autoReset=false;
     const frameMs=[];let draws,triangles;
     for(let i=0;i<5;i++){r.info.reset();const a=performance.now();r.render(t.scene,cam);gl.finish();frameMs.push(performance.now()-a);draws=r.info.render.calls;triangles=r.info.render.triangles;}
     const picture=r.domElement.toDataURL('image/jpeg',.85);r.info.autoReset=true;
     const count0=n.run.active.foes.length,stage=n.stage;let disposed=0;batches.forEach(m=>m.addEventListener('dispose',()=>disposed++));
     n.clear();const removed=stage.parent===null;n.run.start(s);n.build();let repeated=n.prop.children.filter(m=>m.userData.cartChassis).length;
     n.clear();
     return {ver,city:t.city,title:s.title,original,ground,bodyBottom:body.min.y,contact,batchInfo,cartTriangles:batchInfo.reduce((a,m)=>a+m.triangles,0),cartExtraDraws:batches.length,draws,triangles,frameMs,picture,disposed,removed,repeated,count0,renderer:gl.getParameter(gl.RENDERER),camera:cam.position.toArray(),bounds:[bound.min.toArray(),bound.max.toArray()]};
   }""",ver)
   picture=data.pop('picture');(out/f'{ver}-{profile}.jpg').write_bytes(base64.b64decode(picture.split(',')[1]))
   data.update(profile=profile,movedM=math.hypot(moved[0]-before[0],moved[1]-before[1]),inputState={'before':before[2:],'after':moved[2:]},errors=errors)
   assert not errors,errors
   assert data['city']=='ldn' and data['removed'] and data['movedM']>.35
   if ver=='after':
    assert len(data['contact'])==4 and all(abs(v['gap'])<.001 for v in data['contact']),data['contact']
    assert data['cartExtraDraws']==data['disposed']==data['repeated']==3
   else: assert data['bodyBottom']>.39 and not data['contact']
   results[f'{ver}-{profile}']=data
   (out/'browser-results.json').write_text(json.dumps(results,indent=2))
   print(profile,ver,'contact',data['contact'],'draws',data['draws'],'triangles',data['triangles'],'movement',data['movedM'], flush=True)
   c.close()
  a=results['before-'+profile];b2=results['after-'+profile]
  assert a['original']==b2['original'] and a['ground']==b2['ground'] and a['count0']==b2['count0'] and a['camera']==b2['camera']
 b.close()
server.shutdown()
