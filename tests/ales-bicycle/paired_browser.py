"""Local exact Ales Circle source page + paired camera on actual bicycle export.
Run with two staged source trees served under localhost, Three r170 in each floor.
No production web requests; current game audio is muted at browser level.
"""
import argparse, json, os, pathlib, time
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser()
p.add_argument('--base',default='http://127.0.0.1:8773')
p.add_argument('--out',default='browser-evidence')
p.add_argument('--chromium',default='/usr/bin/chromium')
a=p.parse_args();out=pathlib.Path(a.out);out.mkdir(parents=True,exist_ok=True)
results=[]
def snapshot(page):
    return page.evaluate("""async () => {const {g,W,LOW}=await import('./story-kit.js');const bicycle=W.scene.children.flatMap(x=>x.children).find(x=>x.userData.crank); return {chapter:g.chapter,low:LOW,bikeZ:bicycle?.position.z, crank:bicycle?.userData.crank.rotation.x, wheels:bicycle?.children.filter(o=>o.isGroup&&o.position.y===.34).map(o=>o.rotation.x), pedals:bicycle?.userData.crank.children.filter(o=>o.name.startsWith('pedal-')).length, calls:W.renderer.info.render.calls, triangles:W.renderer.info.render.triangles, saved:localStorage.getItem('ales.chapter'), goal:document.querySelector('#goal').textContent, held:W.held,forward:W.keys.has('KeyW')}}""")
with sync_playwright() as q:
  browser=q.chromium.launch(executable_path=a.chromium,headless=True,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--mute-audio'])
  for side in ('baseline','candidate'):
    for mode in ('desktop','touch'):
      touch=mode=='touch';c=browser.new_context(viewport={'width':390 if touch else 1000,'height':844 if touch else 680},is_mobile=touch,has_touch=touch,device_scale_factor=1,reduced_motion='reduce')
      page=c.new_page();errors=[];blocked=[];failed=[]
      page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m: errors.append(m.text) if m.type=='error' else None)
      page.on('response',lambda r:failed.append([r.status,r.url]) if r.status>=400 and not r.url.endswith('favicon.ico') else None)
      def route(r):
        if r.request.url.startswith(a.base+'/'):r.continue_()
        else:blocked.append(r.request.url);r.abort()
      page.route('**/*',route)
      page.add_init_script("localStorage.setItem('ales.chapter','1')")
      url=f'{a.base}/{side}/axiom0-casino/floor/ales-circle.html'+('?quality=low' if touch else '?kit=off')
      page.goto(url,wait_until='load',timeout=60000)
      page.locator('#resume').wait_for(state='visible',timeout=60000);page.locator('#resume').click(timeout=60000)
      page.get_by_role('button',name='Go on',exact=True).wait_for(state='visible',timeout=60000)
      page.get_by_role('button',name='Go on',exact=True).click(timeout=60000)
      page.wait_for_function("document.querySelector('#talk').hidden",timeout=60000)
      page.evaluate("async()=>{const {g}=await import('./story-kit.js'); g.fast=4;}")
      deadline=time.monotonic()+60
      while True:
        before=snapshot(page)
        if before.get('bikeZ') is not None and 185<before['bikeZ']<=191 and before['calls']>0: break
        if time.monotonic()>deadline:raise AssertionError(('readiness',before,errors))
        page.wait_for_timeout(500)
      print('ready',side,mode,before,errors,flush=True)
      if touch:
        client=c.new_cdp_session(page);box=page.locator('[data-k=KeyW]').bounding_box();pt={'x':box['x']+box['width']/2,'y':box['y']+box['height']/2};client.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[pt]})
      else:page.keyboard.down('KeyW')
      deadline=time.monotonic()+60
      while True:
        moved=snapshot(page)
        if moved.get('bikeZ') is not None and moved['bikeZ']<before['bikeZ']-3: break
        if time.monotonic()>deadline:raise AssertionError(('movement',before,moved,errors))
        page.wait_for_timeout(400)
      print('moved',side,mode,moved,errors,flush=True)
      if touch:client.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
      else:page.keyboard.up('KeyW')
      page.wait_for_timeout(300);released=page.evaluate("async()=>{const {keys}=await import('./story-kit.js');return !keys.has('KeyW')}")
      page.screenshot(path=str(out/f'{side}-{mode}-play.png'))
      assert before['chapter']==moved['chapter']==1 and moved['saved']=='1'
      assert moved['bikeZ']<before['bikeZ']-2
      assert moved['crank']<before['crank'] and moved['wheels'][0]<before['wheels'][0] and released
      assert moved['low']==touch and moved['pedals']==(2 if side=='candidate' else 0)
      timings=page.evaluate("""()=>new Promise(resolve=>{const times=[];let last=performance.now();function f(t){times.push(t-last);last=t;if(times.length<15)requestAnimationFrame(f);else resolve(times.slice(1).sort((a,b)=>a-b))}requestAnimationFrame(f)})""")
      # The same actual asset export, matched camera and lighting, stationary
      # crank angle. This is a QA inspection scene, not an authored level.
      page.goto(f'{a.base}/{side}/axiom0-casino/floor/preview.html'+('?quality=low' if touch else '?kit=off'))
      geometry=page.evaluate("""async()=>{const {bicycle}=await import('./ales-models.js');const {THREE,LOW}=await import('./walk-kit.js');const r=new THREE.WebGLRenderer({antialias:!LOW,preserveDrawingBuffer:true});r.setSize(innerWidth,innerHeight);r.setPixelRatio(1);r.toneMapping=THREE.ACESFilmicToneMapping;document.body.append(r.domElement);const scene=new THREE.Scene();scene.background=new THREE.Color(0x34383d);scene.add(new THREE.HemisphereLight(0xefefff,0x7a7467,2.6));const l=new THREE.DirectionalLight(0xfff0d9,3.2);l.position.set(3,6,4);scene.add(l);const plane=new THREE.Mesh(new THREE.PlaneGeometry(8,8),new THREE.MeshStandardMaterial({color:0x55534e,roughness:.92}));plane.rotation.x=-Math.PI/2;scene.add(plane);const b=bicycle();b.userData.roll(.8);scene.add(b);const camera=new THREE.PerspectiveCamera(38,innerWidth/innerHeight,.05,30);camera.position.set(innerWidth<innerHeight?5.5:2.65,1.5,innerWidth<innerHeight?2.8:1.95);camera.lookAt(0,.48,0);r.render(scene,camera);return {low:LOW,drawCalls:r.info.render.calls,triangles:r.info.render.triangles,revision:THREE.REVISION};}""")
      page.screenshot(path=str(out/f'{side}-{mode}-asset.png'))
      # chromium can report a harmless local favicon error.
      errors=[e for e in errors if '404' not in e or failed]
      assert not errors and not failed and not blocked,(errors,failed,blocked)
      rec={'side':side,'mode':mode,'before':before,'moved':moved,'inputReleased':released,'softwareRafMs':[timings[0],timings[len(timings)//2],timings[-1]],'asset':geometry,'errors':errors,'failedResponses':failed,'blockedExternal':blocked};results.append(rec);print(json.dumps(rec),flush=True);c.close()
  browser.close()
(out/'results.json').write_text(json.dumps(results,indent=2)+'\n')
