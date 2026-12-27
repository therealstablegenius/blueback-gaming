"""Actual local play and identical-camera rig render; no external requests."""
import json, os
from pathlib import Path
from playwright.sync_api import sync_playwright
base=os.environ.get('THE_DON_BASE_URL','http://127.0.0.1:8784')
output=Path(os.environ.get('THE_DON_SCREENSHOT_DIR','/tmp/don-ear-evidence'))
tag=os.environ.get('THE_DON_VARIANT','candidate')
rig_only=os.environ.get('THE_DON_RIG_ONLY')=='1'
output.mkdir(parents=True,exist_ok=True)
args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE') or None,headless=True,args=args)
 for label,opts in [('desktop',dict(viewport={'width':1366,'height':768})),('touch',dict(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True))]:
  if rig_only and label!='touch': continue
  ctx=browser.new_context(**opts)
  ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(base+'/') else r.abort())
  errors=[]; page=ctx.new_page(); page.on('pageerror',lambda e:errors.append(str(e)))
  if not rig_only:
   page.goto(base+'/the-don/index.html?quality=low',wait_until='domcontentloaded',timeout=30000)
   page.wait_for_function("document.body.dataset.ready==='true'",timeout=45000)
   mode='ally' if label=='desktop' else 'don'
   page.locator('#play-'+mode).click();page.locator('#continue').click();page.locator('#launch').click()
   page.wait_for_function("window.TheDon.snapshot().screen==='playing'")
   initial=page.evaluate("window.TheDon.snapshot()")
   assert initial['rig']['player']['don']==(mode=='don')
   assert initial['rig']['ally']['don']==(mode=='ally')
   if label=='desktop': page.keyboard.press('e');page.keyboard.down('d')
   else:
    page.locator('#touch-interact').tap()
    rect=page.locator('[data-key="ArrowRight"]').bounding_box()
    client=ctx.new_cdp_session(page)
    client.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':rect['x']+rect['width']/2,'y':rect['y']+rect['height']/2}]})
   try:
    moved=page.wait_for_function("x=>{const s=window.TheDon.snapshot();return s.player.x>x+.75&&s}",arg=initial['player']['x'],timeout=30000).json_value()
   finally:
    if label=='desktop': page.keyboard.up('d')
    else: client.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
   page.locator('#pause').click();before=page.evaluate("window.TheDon.snapshot()")
   page.locator('#inspect-character').click();inspected=page.evaluate("window.TheDon.snapshot()")
   assert inspected['inspecting'] and inspected['camera']['inspectionFace']['onScreen']
   for key in ('player','ally','score','progress'): assert before[key]==inspected[key]
   page.screenshot(path=str(output/f'{tag}-{label}-play.jpg'),quality=85)
   page.locator('#pause').click();page.wait_for_function("window.TheDon.snapshot().screen==='playing'")
  # Frozen original rig, exact camera, materials and lighting under same Three
  # version, extracted from the actual game's modules, not a replacement model.
  page.goto(base+'/the-don/README.md',wait_until='domcontentloaded')
  result=page.evaluate("""async wide=>{
   const T=await import('/casino-floor/three.module.js'), R=await import('/the-don/character-rig.js');
   document.body.innerHTML='';document.body.style.cssText='margin:0;padding:0;background:#10191c;overflow:hidden';
   const scene=new T.Scene();scene.background=new T.Color(0x263338);
   scene.add(new T.HemisphereLight(0xdce6ed,0x92785b,2.05));
   const sun=new T.DirectionalLight(0xffe4c4,3);sun.position.set(-26,54,24);scene.add(sun);
   const actor=R.buildCharacterRig(true);R.updateCharacterRig(actor,{x:0,z:0,heading:0,hp:100},0,true);scene.add(actor);
   actor.updateMatrixWorld(true);
   const head=actor.userData.head, center=head.getWorldPosition(new T.Vector3());
   const w=innerWidth,h=innerHeight, renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
   renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.22;
   renderer.setSize(w,h);document.body.append(renderer.domElement);
   const camera=new T.PerspectiveCamera(30,w/h,.01,100);
   camera.position.copy(center).add(new T.Vector3(.74,.02,.92).normalize().multiplyScalar(w<h?(wide?2.2:1.3):1.0));
   camera.lookAt(center);renderer.render(scene,camera);
   const parts=head.children.filter(o=>o.isMesh&&(o.name.startsWith('don-ear-')||Math.abs(o.position.x)>.25&&Math.abs(o.position.y+.004)<.001));
   return {meshCount:parts.length,vertices:parts.reduce((n,o)=>n+o.geometry.attributes.position.count,0),triangles:parts.reduce((n,o)=>n+(o.geometry.index?.count??o.geometry.attributes.position.count)/3,0),camera:camera.position.toArray(),target:center.toArray(),calls:renderer.info.render.calls,renderedTriangles:renderer.info.render.triangles,three:T.REVISION};
  }""",rig_only)
  # Capture a frozen scene from the actual rig module.
  suffix='detail' if rig_only else 'rig'
  page.screenshot(path=str(output/f'{tag}-{label}-{suffix}.jpg'),quality=91)
  assert not errors,errors
  report={'variant':tag,'profile':label,'geometry':result,'errors':errors,'browser':browser.version}
  if not rig_only: report.update(role=mode,movementX=moved['player']['x']-initial['player']['x'],inspection=inspected['camera']['inspectionFace'])
  print(json.dumps(report),flush=True)
  ctx.close()
 browser.close()
