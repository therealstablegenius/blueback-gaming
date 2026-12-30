from playwright.sync_api import sync_playwright
from pathlib import Path
import json,time,sys,os
root=Path(os.environ.get('WARD_BROWSER_ROOT',Path(__file__).parent))
results=[]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('WARD_CHROMIUM','/tmp/chromium'),headless=True,args=['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio'])
    for mode in ('desktop','touch'):
      for version in ('before','after'):
        context=browser.new_context(viewport={'width':960,'height':600} if mode=='desktop' else {'width':412,'height':800},device_scale_factor=1,has_touch=mode=='touch',is_mobile=mode=='touch',reduced_motion='reduce')
        page=context.new_page()
        external=[]; failed=[]; err=[]
        page.route('**/*',lambda r:r.continue_() if r.request.url.startswith('http://127.0.0.1:8765/') else (external.append(r.request.url),r.abort()))
        page.on('pageerror',lambda e:err.append(str(e)))
        page.on('response',lambda r:failed.append([r.status,r.url.split('8765/')[-1]]) if r.status>=400 else None)
        page.set_default_timeout(40000)
        try:
          page.goto(f'http://127.0.0.1:8765/{version}/axiom0-casino/floor/wicked.html?preview=cricket#episode-3-1',wait_until='domcontentloaded')
          page.wait_for_function("window.Heavell && window.Heavell.zone && document.querySelector('#warn-go')",timeout=50000)
          page.evaluate("Heavell.auto=false")
          print(mode,version,'loaded',page.evaluate("({world:Heavell.zone.world,form:Heavell.zone.stage.form,n:Heavell.zone.stage.solids.filter(b=>b.kind==='pew').length})"),flush=True)
          if page.locator('#warn-go').is_visible():
            page.locator('#warn-soft').check()
            page.locator('#warn-go').click()
          page.locator('#go').click()
          page.wait_for_function("Heavell.game && Heavell.zone && !document.querySelector('#play').hidden")
          page.evaluate("""() => {const h=Heavell; h.auto=false; h.snd.on=false; h.vo?.clear?.(); h.frame(1/60);}""")
          stats=page.evaluate("""async () => {
            const { WickedZone }=await import('./wicked-kit.js');
            const T=await import('./three.module.js');
            const h=Heavell, pew=h.zone.stage.solids.filter(b=>b.kind==='pew'), before=h.game.play.p.z;
            let batch,at;
            WickedZone.prototype.props.call({world:'ward',of:(kind)=>kind==='pew'?[{x:0,z:0}]:[],many:(parts,rows)=>{if(!batch){batch=parts;at=rows}}},{solids:[]});
            const boxes=batch.map(([geom,col,m])=>new T.Box3().setFromBufferAttribute(geom.attributes.position).applyMatrix4(m));
            const range=b=>[...b.min,...b.max].map(x=>+x.toFixed(5));
            const legs=boxes.slice(9);
            const gaps=[boxes[0].min.y-boxes[1].max.y,boxes[5].min.y-boxes[6].max.y,boxes[0].min.x-boxes[3].max.x,boxes[7].min.x-boxes[5].max.x].map(x=>+x.toFixed(5));
            const minSupport=(b,deck)=>Math.min(b.max.y-deck.min.y,b.max.x-deck.min.x,deck.max.x-b.min.x,b.max.z-deck.min.z,deck.max.z-b.min.z);
            const supported=legs.filter((b,i)=>Math.abs(b.min.y)<1e-6&&minSupport(b,boxes[i<4?1:6])>=-1e-6).length;
            let installed;h.zone.g.traverse(o=>{if(o.isInstancedMesh&&o.count===pew.length&&o.geometry.attributes.position.count===batch.length*36)installed=o});
            const matrix=new T.Matrix4(); if(installed)installed.getMatrixAt(0,matrix);
            return {episode:h.game.level.id,world:h.zone.world,form:h.zone.stage.form,pews:pew.length,triangles:batch.length*12,installed:!!installed,instances:installed?.count,firstMatrix:matrix.elements, gaps,supported,legs:legs.length, boxes:boxes.map(range),colliders:JSON.stringify(pew),p:{x:h.game.play.p.x,y:h.game.play.p.y,z:before},renderer:{rev:T.REVISION,webgl2:h.renderer.capabilities.isWebGL2,fx:h.fx}}; }""")
          print(mode,version,'geometry', {k:v for k,v in stats.items() if k not in ('boxes','colliders','firstMatrix')},flush=True)
          # Fixed camera on the original fixture in the actual scene; identical for each mode/version.
          page.evaluate("""() => { const h=Heavell,p=h.zone.stage.solids.find(b=>b.kind==='pew'), x=(p.x0+p.x1)/2,z=(p.z0+p.z1)/2;
             h.hands.g.visible=false; h.camera.position.set(x+2.5,1.42,z+3.15);h.camera.lookAt(x,0.52,z);h.camera.fov=52;h.camera.updateProjectionMatrix();h.renderer.render(h.scene,h.camera); }""")
          page.locator('#view').screenshot(path=str(root/f'{mode}-{version}.png'))
          # Resume built-in controls using actual events with manually stepped game frames.
          page.evaluate("""() => {Heavell.hands.g.visible=true;Heavell.cam.yaw=0;Heavell.cam.pitch=0;}""")
          if mode=='desktop':
            page.keyboard.down('w')
            page.evaluate("() => {for(let i=0;i<12;i++)Heavell.frame(1/60)}")
            page.keyboard.up('w')
          else:
            # Real touch control uses pointer events on the fixed virtual joystick.
            stick=page.locator('#stick').bounding_box()
            cdp=context.new_cdp_session(page);x=stick['x']+stick['width']/2;y=stick['y']+stick['height']/2
            cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
            cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x,'y':y-45}]})
            page.evaluate("() => {for(let i=0;i<12;i++)Heavell.frame(1/60)}")
            cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
          stats['moved']=page.evaluate("() => ({x:Heavell.game.play.p.x,y:Heavell.game.play.p.y,z:Heavell.game.play.p.z})")
          stats['paused_before_test']=page.evaluate("Heavell.paused")
          stats['stats']=page.evaluate("() => ({calls:Heavell.renderer.info.render.calls,triangles:Heavell.renderer.info.render.triangles})")
          # Pause is a real input; test return to game if available.
          page.locator('#pause').click(force=True)
          stats['paused']=page.evaluate("Heavell.paused")
          print(mode,version,'movement',stats['p'],stats['moved'],'pause',stats['paused'],flush=True)
          stats.update(mode=mode,version=version,errors=err,missing=failed,external_blocked=external)
          results.append(stats)
        except Exception as e:
          print(mode,version,'FAILED',e,'errors',err,'missing',failed[:15],flush=True)
          results.append(dict(mode=mode,version=version,error=str(e),errors=err,missing=failed,external_blocked=external))
        finally:
          (root/'browser-results.json').write_text(json.dumps(results,indent=2))
          context.close()
    browser.close()
