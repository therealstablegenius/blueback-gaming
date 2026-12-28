"""Paired offline actual Estates entry/check plus local identical-camera render.
Usage: python pair.py BASELINE_DIR CANDIDATE_DIR OUTPUT_DIR (served using local Python HTTP).
Set CHROMIUM_PATH when using a nondefault Playwright browser.
"""
import base64,json,os,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
before,after,out=sys.argv[1:]
out=Path(out);out.mkdir(parents=True,exist_ok=True)
results=[]
with sync_playwright() as p:
  args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']
  browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or None,headless=True,args=args)
  for mode in ['desktop','touch']:
    for label,root in [('before',before),('after',after)]:
      touch=mode=='touch'; errors=[]; missing=set()
      context=browser.new_context(viewport={'width':430 if touch else 1000,'height':740 if touch else 700}, has_touch=touch,is_mobile=touch,device_scale_factor=1)
      page=context.new_page()
      page.on('pageerror',lambda e:errors.append(str(e)))
      page.on('response',lambda r:missing.add(r.url.split('8765')[-1]) if r.status>=400 else None)
      page.route('**/*',lambda r:r.continue_() if r.request.url.startswith('http://127.0.0.1:8765/') else r.abort())
      page.add_init_script("""let seed=237;Math.random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=(cb)=>raf(t=>{if(!window.__holdEstatesFrames) cb(t);});""")
      page.goto(f'http://127.0.0.1:8765/{root}/estates.html?flat&noimagery'+('&touch&quality=low' if touch else ''),wait_until='domcontentloaded',timeout=45000)
      page.wait_for_function('window.Estates && Estates.estates',timeout=45000)
      btn=page.locator('#es-deeds button').first
      (btn.tap if touch else btn.click)()
      if page.locator('#es-story-go').is_visible():
        (page.locator('#es-story-go').tap if touch else page.locator('#es-story-go').click)()
      page.wait_for_function("Estates.st.mode==='estate'")
      # Existing public entry hook sets repeatable starting spot, then the existing simulation updates prompt.
      page.evaluate("""()=>{window.__holdEstatesFrames=true;const a=Estates,b=a.estates[a.st.estate];a.enterEstate(b.e.id,false,{x:b.e.x+62,z:b.e.z+33,yaw:Math.PI});a.simulateGround(.1);}""")
      prompt=page.locator('#es-prompt')
      assert 'Feed & water the horses' in prompt.inner_text(),prompt.inner_text()
      (prompt.tap() if touch else page.keyboard.press('e'))
      state=page.evaluate("""()=>{const a=Estates,b=a.estates[a.st.estate],s=JSON.parse(localStorage.getItem('bb-truth-ave-v1'));return {id:a.st.estate,done:s.farm[a.st.estate].done.horses,interaction:b.interact.find(x=>x.kind==='trough'),content:s.farm[a.st.estate].content,localAFK:s.afk||250,mode:a.st.mode,estateCount:Object.keys(a.estates).length,rootY:b.root.position.y}}""")
      assert state['done'] and state['mode']=='estate'
      # Repeat input: same farm state and play credits.
      (prompt.tap() if touch else page.keyboard.press('e'))
      second=page.evaluate("""()=>{let s=JSON.parse(localStorage.getItem('bb-truth-ave-v1'));return {content:s.farm[Estates.st.estate].content,localAFK:s.afk||250}}""")
      assert second=={k:state[k] for k in second}
      # Actual game renderer, deterministic paired inspection camera and lights.
      # For the close-up, clone the exact meshes created by the actual game at
      # the registered farm location into a neutral metric-ground fixture.
      # It avoids the offline fallback terrain obscuring the trough on desktop.
      capture=page.evaluate("""async()=>{const T=await import('./three.module.js'),a=Estates,b=a.estates[a.st.estate],r=a.renderer;const actual=b.root.children.filter(o=>Math.abs(o.position.x-62)<.001&&Math.abs(o.position.z-30)<.001);if(!actual.length)throw Error('trough meshes missing');const s=new T.Scene();s.background=new T.Color(0xbac9be);for(const o of actual){const clone=o.clone();clone.position.x-=62;clone.position.z-=30;s.add(clone);}const ground=new T.Mesh(new T.PlaneGeometry(30,30),new T.MeshStandardMaterial({color:0x697c49,roughness:1}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;s.add(ground);s.add(new T.HemisphereLight(0xf4f7ff,0x726754,2.2));const sun=new T.DirectionalLight(0xfff3de,3);sun.position.set(4,8,5);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.1,far:25});sun.shadow.bias=-.0005;s.add(sun,sun.target);const c=new T.PerspectiveCamera(40,innerWidth/innerHeight,.1,100);const dist=innerWidth<500?1.4:1;c.position.set(4.8*dist,3.2*dist,5.8*dist);c.lookAt(0,.4,0);r.render(s,c);return {data:r.domElement.toDataURL('image/jpeg',.92),calls:r.info.render.calls,triangles:r.info.render.triangles,aspect:c.aspect,camera:c.position.toArray(),target:[0,.4,0],actualAssetRoots:actual.length};}""")
      (out/f'{label}-{mode}.jpg').write_bytes(base64.b64decode(capture.pop('data').split(',')[1]))
      assert not errors,errors
      result={'variant':label,'mode':mode,'state':state,'repeat':second,'render':capture,'pageErrors':errors,'missingOfflineResources':sorted(missing)}
      print(json.dumps(result),flush=True);results.append(result)
      context.close()
  browser.close()
(out/'browser-results.json').write_text(json.dumps(results,indent=2))
