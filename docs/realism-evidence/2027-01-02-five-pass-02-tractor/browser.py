"""Paired exact game HTML/JS, local-only with synthetic flat terrain. No live services."""
import base64, functools, http.server, json, math, os, pathlib, sys, threading, time
from playwright.sync_api import sync_playwright
root=pathlib.Path(sys.argv[1]).resolve()
out=pathlib.Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=root))
threading.Thread(target=server.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{server.server_port}'
results=[]
def close(a,b,tol=1e-7): assert abs(a-b)<tol,(a,b)
def write_picture(name, capture):
    (out/name).write_bytes(base64.b64decode(capture.pop('image').split(',')[1]))
try:
  with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],executable_path=os.getenv('CHROMIUM_PATH') or None)
    for mode in ['desktop','touch']:
      for variant in ['before','after']:
        touch=mode=='touch'; errors=[]; missing=set()
        c=browser.new_context(viewport={'width':430 if touch else 1000,'height':740 if touch else 700},has_touch=touch,is_mobile=touch,device_scale_factor=1,reduced_motion='reduce',service_workers='block')
        try:
          page=c.new_page()
          page.on('pageerror',lambda e:errors.append(str(e)))
          page.on('response',lambda r:missing.add(r.url.split(origin)[-1]) if r.status>=400 else None)
          page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin+'/') and not r.request.url.startswith(origin+'/api/') else r.abort())
          page.route_web_socket('**/*',lambda ws:ws.close())
          page.add_init_script("""let seed=237;Math.random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>raf(t=>{if(!window.__holdEstatesFrames)cb(t);});""")
          start=time.monotonic()
          page.goto(f'{origin}/{variant}/axiom0-casino/floor/estates.html?flat&noimagery&quality={"low" if touch else "medium"}'+('&touch=1' if touch else ''),wait_until='domcontentloaded',timeout=90000)
          page.wait_for_function('window.Estates && Estates.estates',timeout=90000)
          boot_ms=round((time.monotonic()-start)*1000)
          button=page.locator('#es-deeds button').first
          (button.tap if touch else button.click)()
          page.wait_for_function("Estates.st.mode==='estate'")
          if page.locator('#es-story-go').is_visible():
            (page.locator('#es-story-go').tap if touch else page.locator('#es-story-go').click)()
          # Position with the game's existing test hook at its existing tractor interaction, no added scene or state.
          page.evaluate("""()=>{window.__holdEstatesFrames=true;const e=Estates,b=e.estates[e.st.estate],i=b.interact.find(x=>x.kind==='tractor');e.enterEstate(b.e.id,false,{x:b.e.x+i.x,z:b.e.z+i.z,yaw:-Math.PI/2});e.simulateGround(.1);}""")
          prompt=page.locator('#es-prompt')
          assert 'Drive the tractor' in prompt.inner_text(),prompt.inner_text()
          (prompt.tap() if touch else page.keyboard.press('e'))
          page.wait_for_function('!!Estates.st.tractor')
          snap="""()=>{const e=Estates,t=e.st.tractor,g=t.g,ws=g.userData.wheels;return {x:t.x,z:t.z,v:t.v,yaw:t.yaw,job:t.job,visible:e.me.mesh.visible,angles:ws.map(w=>w.rotation.x),radii:ws.map(w=>w.geometry.parameters.radiusTop),tool:Object.entries(g.userData.tools).filter(([n,o])=>o.visible).map(([n])=>n),farm:JSON.parse(localStorage.getItem('bb-truth-ave-v1')).farm[e.st.estate].field};}"""
          initial=page.evaluate(snap);assert initial['visible'] is False
          assert initial['radii']==[1,1,.55,.55]
          if touch:
            cdp=c.new_cdp_session(page)
            pt=page.evaluate("""()=>{const canvas=Estates.renderer.domElement;for(const fy of [.4,.5,.6,.7,.8])for(const fx of [.12,.25,.38]){const x=innerWidth*fx,y=innerHeight*fy;if(document.elementFromPoint(x,y)===canvas&&document.elementFromPoint(x,y-65)===canvas&&document.elementFromPoint(x,y+65)===canvas)return {x,y};}return null;}""")
            assert pt,'Unobstructed left movement canvas'
            def motion(sign):
              cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[dict(pt,id=1)]})
              page.wait_for_timeout(100)
              cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[dict(x=pt['x'],y=pt['y']-65*sign,id=1)]})
              page.wait_for_timeout(100)
            def stop(): cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
          else:
            def motion(sign): page.keyboard.down('KeyW' if sign>0 else 'KeyS')
            def stop(): page.keyboard.up('KeyW');page.keyboard.up('KeyS')
          motion(1)
          page.evaluate('Estates.simulateGround(1.5)')
          stop()
          forward=page.evaluate(snap)
          assert forward['x']<initial['x']-.5, (mode,initial,forward)
          # Reverse using normal input. After braking and reversing, take another signed measurement.
          motion(-1);page.evaluate('Estates.simulateGround(2.5)')
          reverse_start=page.evaluate(snap)
          page.evaluate('Estates.simulateGround(1.0)');stop()
          reverse_end=page.evaluate(snap)
          assert reverse_end['x']>reverse_start['x']+.5
          for a,b in [(initial,forward),(reverse_start,reverse_end)]:
            d=a['x']-b['x']
            for i,r in enumerate(b['radii']):
              close(b['angles'][i]-a['angles'][i],d/(r if variant=='after' else .8))
          # Verify actual hub assembly's world orientation, plus matched neutral inspection render using the existing game renderer.
          capture=page.evaluate("""async()=>{const T=await import('./three.module.js'),e=Estates,t=e.st.tractor,g=t.g,r=e.renderer,ws=g.userData.wheels;
          g.updateMatrixWorld(true);
          const hubAngles=ws.map(w=>{const h=w.children[0]||g.children.find(o=>o!==w&&o.isMesh&&o.geometry.type==='CylinderGeometry'&&o.position.equals(w.position));return w.getWorldQuaternion(new T.Quaternion()).angleTo(h.getWorldQuaternion(new T.Quaternion()));});
          const parent=g.parent,position=g.position.clone(),rotation=g.rotation.clone();
          const s=new T.Scene();s.background=new T.Color(0xbac9be);s.add(g);g.position.set(0,0,0);g.rotation.set(0,0,0);
          const ground=new T.Mesh(new T.PlaneGeometry(24,24),new T.MeshStandardMaterial({color:0x697c49,roughness:1}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;s.add(ground);
          s.add(new T.HemisphereLight(0xf4f7ff,0x726754,2.2));const sun=new T.DirectionalLight(0xfff3de,3);sun.position.set(4,8,5);s.add(sun);
          const c=new T.PerspectiveCamera(40,innerWidth/innerHeight,.1,100);const d=innerWidth<500?1.5:1;c.position.set(7*d,4*d,8*d);c.lookAt(0,1.4,0);
          r.render(s,c);const gl=r.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');const result={image:r.domElement.toDataURL('image/jpeg',.94),calls:r.info.render.calls,triangles:r.info.render.triangles,canvas:[r.domElement.width,r.domElement.height],gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),camera:c.position.toArray(),hubAngles};
          parent.add(g);g.position.copy(position);g.rotation.copy(rotation);g.updateMatrixWorld(true);return result;}""")
          write_picture(f'{variant}-{mode}.jpg',capture)
          if variant=='after':
            assert all(a<1e-6 for a in capture['hubAngles']),capture
          else: assert any(a>.01 for a in capture['hubAngles']),capture
          # Park via the original DOM prompt, check return to normal player mode and save locally.
          assert 'Climb down' in prompt.inner_text()
          (prompt.tap() if touch else page.keyboard.press('e'))
          parked=page.evaluate("""()=>{const e=Estates,b=e.estates[e.st.estate];e.autosave();let s=JSON.parse(localStorage.getItem('bb-truth-ave-v1'));return {parked:!e.st.tractor,visible:e.me.mesh.visible,root:b.tractor.parent===b.root,tool:Object.values(b.tractor.userData.tools).some(o=>o.visible),save:{id:s.estateLast.id,mode:s.estateLast.mode,x:s.estateLast.x,z:s.estateLast.z},field:s.farm[e.st.estate].field};}""")
          assert parked['parked'] and parked['visible'] and parked['root'] and not parked['tool'] and parked['save']['mode']=='estate',parked
          assert not errors,errors
          row=dict(mode=mode,variant=variant,boot_ms=boot_ms,initial=initial,forward=forward,reverse_start=reverse_start,reverse_end=reverse_end,render=capture,parked=parked,missing=sorted(missing),pageErrors=errors)
          results.append(row);print(json.dumps(row),flush=True)
        finally: c.close()
    browser.close()
  for mode in ['desktop','touch']:
    a,b=[r for r in results if r['mode']==mode]
    for key in ['initial','forward','reverse_start','reverse_end']:
      for prop in ['x','z','v','yaw']: close(a[key][prop],b[key][prop])
      for prop in ['job','tool','farm','radii','visible']: assert a[key][prop]==b[key][prop],(key,prop)
    assert a['parked']==b['parked'],(a['parked'],b['parked'])
    for prop in ['calls','triangles','canvas','camera']: assert a['render'][prop]==b['render'][prop],prop
finally:
  (out/'browser-results.json').write_text(json.dumps(results,indent=2))
  server.shutdown()
