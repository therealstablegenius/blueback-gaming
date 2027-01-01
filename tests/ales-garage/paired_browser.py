"""Run the exact staged chapter 4 via localhost and render the actual garage
export from identical inspection cameras. Browser audio is muted; no remote URLs.
"""
import argparse,json,pathlib,time
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser()
p.add_argument('--base',default='http://127.0.0.1:8774')
p.add_argument('--chromium',default='/usr/bin/chromium')
p.add_argument('--out',default='browser-evidence')
p.add_argument('--phases',default='baseline,candidate')
a=p.parse_args();out=pathlib.Path(a.out);out.mkdir(parents=True,exist_ok=True)
snap="""async()=>{const {g,W,eye,LOW}=await import('./story-kit.js');const rack=W.scene.getObjectByName('garage-rack-decks');return {chapter:g.chapter,saved:localStorage.getItem('ales.chapter'),x:eye.x,z:eye.z,yaw:eye.yaw,low:LOW,near:g.near?.label??null,held:W.held,walk:g.mode?.walk,spots:g.spots?.map(s=>s.label),keys:[...W.keys],rack:rack?.count??0,calls:W.renderer.info.render.calls,triangles:W.renderer.info.render.triangles,dialogue:!document.querySelector('#talk').hidden}}"""
render="""async()=>{const {garage}=await import('./ales-models.js');const {THREE,LOW}=await import('./walk-kit.js');const r=new THREE.WebGLRenderer({antialias:!LOW,preserveDrawingBuffer:true});r.setPixelRatio(1);r.setSize(innerWidth,innerHeight);r.toneMapping=THREE.ACESFilmicToneMapping;document.body.append(r.domElement);const scene=new THREE.Scene();scene.background=new THREE.Color(0x20252d);const room=garage();scene.add(room,new THREE.HemisphereLight(0xb7c6d9,0x8b7c6f,2.1));const d=new THREE.DirectionalLight(0xffe2c0,2.4);d.position.set(-6,5,-6);scene.add(d);const tall=innerWidth<innerHeight;const camera=new THREE.PerspectiveCamera(tall?74:57,innerWidth/innerHeight,.05,60);camera.position.set(tall?-3.5:-8.9,1.75,tall?-8.7:-8.1);camera.lookAt(-14.45,1.25,-9.4);r.render(scene,camera);return {revision:THREE.REVISION,low:LOW,calls:r.info.render.calls,triangles:r.info.render.triangles,camera:camera.position.toArray(),rack:room.getObjectByName('garage-rack-decks')?.count??0};}"""
results=[]
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=a.chromium,headless=True,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--mute-audio'])
 for phase in a.phases.split(','):
  for mode in ('desktop','touch'):
   touch=mode=='touch'
   context=browser.new_context(viewport={'width':390 if touch else 1000,'height':844 if touch else 680},is_mobile=touch,has_touch=touch,device_scale_factor=1,reduced_motion='reduce')
   page=context.new_page(); errors=[]; blocked=[]; failed=[]
   page.on('pageerror',lambda err:errors.append(str(err)))
   page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
   page.on('response',lambda r:failed.append([r.status,r.url]) if r.status>=400 and not r.url.endswith('favicon.ico') else None)
   def route(r):
    if r.request.url.startswith(a.base+'/'):r.continue_()
    else:blocked.append(r.request.url);r.abort()
   page.route('**/*',route);page.add_init_script("localStorage.setItem('ales.chapter','4')")
   floor=f'{a.base}/{phase}/axiom0-casino/floor'
   query='?quality=low' if touch else '?kit=off'
   page.goto(f'{floor}/ales-circle.html{query}',wait_until='load',timeout=90000)
   page.locator('#resume').wait_for(state='visible',timeout=90000)
   if touch:page.locator('#resume').tap()
   else:page.locator('#resume').click()
   page.wait_for_function("async()=>{const {g,W}=await import('./story-kit.js');return g.chapter===4 && g.mode?.walk && !W.held && g.spots?.some(s=>s.label==='talk to Toby') && W.renderer.info.render.calls>0}",timeout=90000)
   # Use existing test time acceleration only; no teleport or synthetic state changes.
   page.evaluate("async()=>{const {g}=await import('./story-kit.js');g.fast=2;}")
   start=page.evaluate(snap); print('start',phase,mode,start,flush=True)
   assert start['low']==touch and start['saved']=='4' and start['rack']==(3 if phase=='candidate' else 0)
   client=context.new_cdp_session(page) if touch else None
   def hold(key,finished):
    if touch:
     b=page.locator(f'[data-k={key}]').bounding_box()
     pt={'x':b['x']+b['width']/2,'y':b['y']+b['height']/2}
     client.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[pt]})
    else:page.keyboard.down(key)
    try:
     deadline=time.monotonic()+75
     while True:
      now=page.evaluate(snap)
      if finished(now):break
      if time.monotonic()>deadline:raise AssertionError(('movement timeout',phase,mode,key,now,errors))
      page.wait_for_timeout(100)
    finally:
     if touch:client.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
     else:page.keyboard.up(key)
    page.wait_for_timeout(200)
    released=page.evaluate(snap)
    assert key not in released['keys']
    return released
   forward=hold('KeyW',lambda s:s['z']<2.2)
   side=hold('KeyA',lambda s:s['near']=='talk to Toby')
   print('moved',phase,mode,side,flush=True)
   assert forward['z']<start['z']-2.5 and side['x']<start['x']-2.5
   assert side['saved']=='4' and side['chapter']==4
   page.screenshot(path=str(out/f'{phase}-{mode}-play.png'),timeout=90000)
   if touch:page.locator('#use').tap()
   else:page.keyboard.press('KeyE')
   page.locator('#talk').wait_for(state='visible',timeout=90000)
   who=page.locator('#who').text_content();line=page.locator('#line').text_content()
   assert line.strip() and 'Toby' in line, (who,line)
   if touch:page.get_by_role('button',name='Go on',exact=True).tap()
   else:page.get_by_role('button',name='Go on',exact=True).click()
   page.wait_for_function("document.querySelector('#who').textContent.includes('Toby')",timeout=90000)
   who=page.locator('#who').text_content();line=page.locator('#line').text_content()
   assert line.strip() and 'Toby' in who,(who,line)
   action=page.evaluate(snap);assert action['saved']=='4' and action['dialogue']
   page.goto(f'{floor}/preview.html{query}',wait_until='load',timeout=90000)
   asset=page.evaluate(render);page.screenshot(path=str(out/f'{phase}-{mode}-asset.png'),timeout=90000)
   errors=[e for e in errors if '404' not in e or failed]
   assert not errors and not failed and not blocked,(errors,failed,blocked)
   rec={'phase':phase,'mode':mode,'chromium':browser.version,'start':start,'forward':forward,'side':side,'interaction':{'speaker':who,'line':line,'state':action},'asset':asset,'errors':errors,'failedResponses':failed,'blockedExternal':blocked}
   results.append(rec);print(json.dumps(rec),flush=True)
   (out/'results.json').write_text(json.dumps(results,indent=2)+'\n');context.close()
 browser.close()
