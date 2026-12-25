"""Real WebGL animation readbacks and operation smoke for the four new art rigs.
Runs on software or hardware Chromium; touch profile is device emulation.
"""
import json
import os
from playwright.sync_api import sync_playwright

URL = os.getenv('THE_DON_BASE_URL','http://127.0.0.1:8784/the-don/index.html').rsplit('/',1)[0] + '/mobility.html'
IDS = ['dustkart','shieldkart','tideglide','deepwatch']
READBACK = """async ids=>{
 const T=await import('../casino-floor/three.module.js');
 const {FLEET}=await import('./mobility-core.js');
 const {createVehicleLOD,animateVehicleLOD,setVehicleLOD}=await import('./mobility-render.js');
 const renderer=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});
 renderer.setSize(360,240,false);const gl=renderer.getContext();
 const scene=new T.Scene();scene.background=new T.Color(0x263637);
 scene.add(new T.HemisphereLight(0xffffff,0x61717b,3));
 const lamp=new T.DirectionalLight(0xffefd0,3);lamp.position.set(4,8,6);scene.add(lamp);
 const camera=new T.PerspectiveCamera(38,1.5,.1,100);
 camera.position.set(5,3.5,8);camera.lookAt(0,.6,0);camera.updateMatrixWorld();
 const capture=()=>{const data=new Uint8Array(360*240*4);renderer.render(scene,camera);gl.readPixels(0,0,360,240,gl.RGBA,gl.UNSIGNED_BYTE,data);if(gl.getError()!==gl.NO_ERROR)throw Error('GL readback error');return data;};
 const changed=(a,b)=>{let count=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>15)count++;return count;};
 const rows=[];
 try{for(const id of ids){
  const root=createVehicleLOD(FLEET.find(c=>c.id===id));scene.add(root);
  for(const tier of ['detailed','reduced']){
   setVehicleLOD(root,tier,0);animateVehicleLOD(root,0,0);const a=capture();
   animateVehicleLOD(root,.17,.43);const b=capture();
   animateVehicleLOD(root,.17,.43);const same=capture();
   animateVehicleLOD(root,0,0);const reset=capture();
   rows.push({id,tier,changed:changed(a,b),stable:changed(b,same),reset:changed(a,reset),triangles:renderer.info.render.triangles,draws:renderer.info.render.calls});
  }
  const geometry=new Set(),material=new Set();root.traverse(node=>{if(node.geometry)geometry.add(node.geometry);if(node.material)material.add(node.material)});root.removeFromParent();for(const g of geometry)g.dispose();for(const m of material)m.dispose();
 }}finally{renderer.dispose();renderer.forceContextLoss();}
 return rows;
}"""

with sync_playwright() as p:
 browser=p.chromium.launch(**({'executable_path':os.environ['CHROMIUM_EXECUTABLE']} if 'CHROMIUM_EXECUTABLE' in os.environ else {}),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for viewport,role,quality,opts in [
  ('desktop','don','detailed',dict(viewport={'width':1366,'height':768})),
  ('touch','ally','reduced',dict(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=2))]:
  ctx=browser.new_context(**opts);page=ctx.new_page();errors=[];page.on('pageerror',lambda error:errors.append(str(error)))
  page.goto(URL);page.wait_for_function("document.body.dataset.ready==='true'")
  rows=page.evaluate(READBACK,IDS)
  assert len(rows)==8,rows
  for row in rows:
   assert row['changed']>10 and row['stable']==0 and row['reset']==0 and row['draws']>0,row
  for id in IDS:
   page.goto(URL+f'?vehicle={id}&episode=9&role={role}');page.wait_for_function("document.body.dataset.ready==='true'")
   page.locator('#quality').select_option(quality);page.locator('#start').click()
   page.wait_for_function('TheDonMobility.graphics()?.drawCalls>0',timeout=30000)
   page.locator('#camera').click();page.wait_for_function("TheDonMobility.snapshot().view==='chase'")
   page.locator('#pause').click();snap=page.evaluate('TheDonMobility.snapshot()');graphics=page.evaluate('TheDonMobility.graphics()')
   assert (snap['id'],snap['role'],snap['episode'],snap['status'])==(id,role,9,'paused')
   assert graphics['player']['visible'] and graphics['partner']['visible'] and graphics['player']['level']==quality
   expected=next(r for r in rows if r['id']==id and r['tier']==quality)
   assert graphics['player']['triangles']==expected['triangles']
   page.wait_for_timeout(150);assert page.evaluate('TheDonMobility.snapshot().player')==snap['player']
   page.locator('#reset').click();assert page.locator('#scene canvas').count()==0
  assert not errors,errors
  print(json.dumps({'viewport':viewport,'role':role,'readbacks':rows,'live_courses':4,'page_errors':errors}),flush=True)
  ctx.close()
 browser.close()
