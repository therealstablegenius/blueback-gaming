import base64,json,sys,time,os
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(os.environ.get('EVIDENCE_OUT', '.')).resolve()
root.mkdir(parents=True,exist_ok=True)
side=sys.argv[1]
port=int(sys.argv[2])
profiles=[('desktop',1280,720,False),('touch',390,844,True)]; profiles=[p for p in profiles if len(sys.argv)<4 or p[0]==sys.argv[3]]
out=[]
with sync_playwright() as p:
  for name,width,height,touch in profiles:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),headless=True,ignore_default_args=['--disable-dev-shm-usage'],args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox','--single-process','--no-zygote'])
    context=browser.new_context(viewport={'width':width,'height':height},device_scale_factor=1,has_touch=touch,is_mobile=touch,reduced_motion='reduce')
    context.add_init_script("""let seed=987654321; Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};""")
    page=context.new_page(); errors=[]; page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(f'http://127.0.0.1:{port}/axiom0-casino/floor/heavell.html',wait_until='domcontentloaded',timeout=60000)
    page.wait_for_function("window.Heavell && document.querySelector('#go')",timeout=60000)
    page.evaluate("Heavell.auto=false")
    if touch: page.locator('#sound').tap();page.locator('#go').tap()
    else: page.locator('#sound').click();page.locator('#go').click()
    page.wait_for_function("Heavell.game && Heavell.zone?.set==='home' && !Heavell.paused",timeout=30000)
    page.evaluate("Heavell.frame(1/120)")
    page.wait_for_timeout(400)
    metrics=page.evaluate("""(touch)=>{
      const H=Heavell, z=H.zone, r=H.renderer,c=H.camera;
      const T=z.g.children.find(o=>o.isMesh&&o.geometry?.parameters?.width===4.6&&o.geometry?.parameters?.height===3.4);
      const floor=T.position.y, seats=z.g.children.filter(o=>o.isMesh&&o.geometry?.parameters?.width===.44&&o.geometry?.parameters?.height===.06);
      const named=z.g.getObjectByName('home-chair-supports');
      const boxes=[]; if(named){let a=named.matrixWorld.clone(); for(let i=0;i<named.count;i++){let b=a.clone();named.getMatrixAt(i,b);let v=b.elements;boxes.push({x:v[12],y:v[13],z:v[14],width:v[0],height:v[5],depth:v[10],bottom:v[13]-v[5]/2,top:v[13]+v[5]/2});}}
      const gaps=seats.map(s=>s.position.y-s.geometry.parameters.height/2-floor);
      H.hands.g.visible=false; c.position.set(...(touch?[2.15,1.32,2.15]:[0,1.62,2.6])); c.lookAt(...(touch?[1.25,.49,.35]:[0,.65,-.6])); c.fov=60;c.updateProjectionMatrix();
      r.render(H.scene,c);const data=r.domElement.toDataURL('image/png'), info={...r.info.render};
      H.hands.g.visible=true;
      return {floor,gaps,seatPositions:seats.map(s=>s.position.toArray()),supports:boxes,info,data,fx:H.fx,webgl:r.capabilities.isWebGL2,goal:H.game.play.goal().text};
    }""",touch)
    Path(root/f'{side}-{name}.png').write_bytes(base64.b64decode(metrics.pop('data').split(',')[1]))
    initial=page.evaluate("Heavell.game.play.p.z")
    if touch:
      rect=page.locator('#stick').bounding_box(); x=rect['x']+rect['width']/2;y=rect['y']+rect['height']/2-32
      ses=context.new_cdp_session(page);ses.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
      page.evaluate("for(let i=0;i<24;i++)Heavell.frame(1/60)")
      ses.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    else:
      page.keyboard.down('KeyW'.replace('Key',''));page.evaluate("for(let i=0;i<24;i++)Heavell.frame(1/60)");page.keyboard.up('W')
    end=page.evaluate("Heavell.game.play.p.z")
    assert end<initial-0.1,(name,initial,end)
    if touch: page.locator('#pause').tap(); assert page.evaluate("Heavell.paused");page.locator('#resume').tap()
    else: page.keyboard.press('Escape'); assert page.evaluate("Heavell.paused");page.locator('#resume').click()
    assert not page.evaluate("Heavell.paused")
    assert page.evaluate("Heavell.game.level.id===1 && Heavell.game.play.stage.set==='home'")
    # Exit and re-enter through the chapter UI: disposal/rebuild, same inventory and no state mutation.
    if touch: page.locator('#pause').tap();page.locator('#quit').tap();page.locator('#go').tap()
    else: page.keyboard.press('Escape');page.locator('#quit').click();page.locator('#go').click()
    assert page.evaluate("Heavell.game.play.stage.set==='home' && !Heavell.paused")
    page.evaluate("Heavell.frame(1/120)")
    metrics.update({'profile':name,'movement':[initial,end],'pauseResume':True,'reenter':True,'errors':errors,'supportCountAfterReentry':page.evaluate("Heavell.zone.g.getObjectByName('home-chair-supports')?.count||0")})
    out.append(metrics);(root/f'{side}-browser.json').write_text(json.dumps(out,indent=2));print(name,json.dumps({k:v for k,v in metrics.items() if k not in ('supports','seatPositions')}),flush=True)
    context.close()
    browser.close()
(root/f'{side}-browser.json').write_text(json.dumps(out,indent=2))
