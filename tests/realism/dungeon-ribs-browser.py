"""Run against two staging folders containing exact dungeon files and Three 0.170.0.
Usage: python tests/realism/dungeon-ribs-browser.py baseline candidate evidence
Requires Python Playwright and Chromium; adds test-only probes, no runtime source changes.
"""
import json, math, os, pathlib, shutil, sys, tempfile, threading
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
before, after, out = map(lambda x:pathlib.Path(x).resolve(),sys.argv[1:4])
out.mkdir(parents=True,exist_ok=True)
probe="""window.DUNGEON.test={body,limbs,pose,render:()=>renderer.render(scene,camera),
rib:()=>{const previous=camera.position.clone(),q=camera.quaternion.clone();camera.position.set(0,2.3,6.6);camera.lookAt(0,5.2,2);renderer.render(scene,camera);camera.position.copy(previous);camera.quaternion.copy(q);},
close:()=>{const previous=camera.position.clone(),q=camera.quaternion.clone();camera.position.copy(player.position).add(new THREE.Vector3(-2.25,1.6,1.8));camera.lookAt(player.position.clone().add(new THREE.Vector3(0,.92,0)));renderer.render(scene,camera);camera.position.copy(previous);camera.quaternion.copy(q);},

metrics:()=>{player.updateMatrixWorld(true);
const hand=limbs.find(l=>l.side===1).hand||limbs.find(l=>l.side===1).elbow.children[1];
const h=hand.getWorldPosition(new THREE.Vector3()),glow=lamp.children[1].getWorldPosition(new THREE.Vector3());
const anchor=typeof bail==='undefined'?lamp.localToWorld(new THREE.Vector3(0,.145,0)):bail.localToWorld(new THREE.Vector3(0,bail.geometry.parameters.radius,0));
const up=lamp.localToWorld(new THREE.Vector3(0,1,0)).sub(lamp.getWorldPosition(new THREE.Vector3()));
return {gripGap:h.distanceTo(anchor),lightGap:glow.distanceTo(lantern.getWorldPosition(new THREE.Vector3())),upright:up.distanceTo(new THREE.Vector3(0,1,0)),
lampBase:lamp.localToWorld(new THREE.Vector3(0,-.145,0)).y,handlePresent:typeof bail!=='undefined',lightCount:scene.getObjectsByProperty('isPointLight',true).length,intensity:lantern.intensity,
root:player.position.toArray(),hipY:body.position.y,
feet:limbs.map(l=>({side:l.side,center:l.foot.getWorldPosition(new THREE.Vector3()).toArray(),
sole:new THREE.Box3().setFromObject(l.foot,true).min.y,hip:l.hip.rotation.x,knee:l.knee.rotation.x,foot:(l.ankle||l.foot).rotation.x})),
draws:renderer.info.render.calls,triangles:renderer.info.render.triangles}}};"""
# Instrument both exact variants identically only to observe matrices and freeze deterministic frames.
result={}
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
with tempfile.TemporaryDirectory() as scratch:
 root=pathlib.Path(scratch)
 for label, src in [('before',before),('after',after)]:
  dest=root/label;shutil.copytree(src,dest)
  js=dest/'dungeon-chamber.js';s=js.read_text()
  assert s.count('window.DUNGEON = { player, maiden, st, step, portcullis };')==1
  js.write_text(s.replace('window.DUNGEON = { player, maiden, st, step, portcullis };','window.DUNGEON = { player, maiden, st, step, portcullis };\n'+probe))
 server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=root))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 base=f'http://127.0.0.1:{server.server_port}'
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None,headless=True,args=['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  for tier, viewport, touch, query in [('high',{'width':1280,'height':720},False,'?quality=high'),('medium',{'width':1280,'height':720},False,''),('mobile',{'width':390,'height':844},True,'?quality=low')]:
   for label in ['before','after']:
    ctx=browser.new_context(viewport=viewport,has_touch=touch,is_mobile=touch,reduced_motion='reduce')
    pg=ctx.new_page();errors=[];external=[]
    pg.on('pageerror',lambda e:errors.append(str(e)))
    pg.on('request',lambda r:external.append(r.url) if not r.url.startswith(base) else None)
    pg.add_init_script("Math.random=()=>.42;window.requestAnimationFrame=()=>1;")
    pg.goto(f'{base}/{label}/dungeon-chamber.html{query}',wait_until='load')
    pg.wait_for_function('Boolean(window.DUNGEON?.test)')
    pg.evaluate('DUNGEON.test.render()')
    start=pg.evaluate('DUNGEON.test.metrics()')
    if touch:
     # True touch pointer via Chromium DevTools Protocol, not synthetic DOM click.
     cdp=ctx.new_cdp_session(pg)
     def down(sel):
      b=pg.locator(sel).bounding_box();assert b
      cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':b['x']+b['width']/2,'y':b['y']+b['height']/2,'id':1}]})
     def up():cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
     def move_down(code): down(f'[data-move="{code}"]')
     def move_up(code): up()
     def activate(code):pg.locator('#wolf' if code=='KeyF' else '#interact').tap()
    else:
     keys={'KeyW':'w','KeyA':'a','KeyD':'d','KeyS':'s'}
     def move_down(code):pg.keyboard.down(keys[code])
     def move_up(code):pg.keyboard.up(keys[code])
     def activate(code):pg.keyboard.press('f' if code=='KeyF' else 'e')
    move_down('KeyW')
    trace=pg.evaluate("""()=>{const t=[];for(let i=0;i<42;i++){DUNGEON.step(.01);t.push(DUNGEON.test.metrics())}return t}""")
    move_up('KeyW')
    pg.evaluate('DUNGEON.test.render()')
    pg.locator('canvas').screenshot(path=str(out/f'{label}-{tier}.jpg'),type='jpeg',quality=82,animations='disabled')
    finish=pg.evaluate('DUNGEON.test.metrics()')
    pg.evaluate('DUNGEON.test.rib()')
    pg.locator('canvas').screenshot(path=str(out/f'{label}-{tier}-rib.jpg'),type='jpeg',quality=90,animations='disabled')
    pg.evaluate('DUNGEON.test.close()')
    pg.locator('canvas').screenshot(path=str(out/f'{label}-{tier}-close.jpg'),type='jpeg',quality=90,animations='disabled')
    pg.evaluate('DUNGEON.test.render()')
    pg.evaluate('DUNGEON.step(.01)')
    stationary=pg.evaluate('DUNGEON.test.metrics()')
    # Complete the original quest via real input events, deterministic simulation steps.
    activate('KeyF');assert pg.locator('#wolf').get_attribute('aria-pressed')=='true'
    activate('KeyF');assert pg.locator('#wolf').get_attribute('aria-pressed')=='false'
    def travel(code,n):
     move_down(code);pg.evaluate('(n)=>{for(let i=0;i<n;i++)DUNGEON.step(.05)}',n);move_up(code)
    travel('KeyD',21);travel('KeyW',60)
    assert pg.locator('#interact').is_enabled(),pg.locator('#prompt').inner_text()
    activate('KeyE');pg.evaluate('DUNGEON.step(.05)')
    assert pg.evaluate('DUNGEON.st.open && !DUNGEON.st.claimed')
    activate('KeyE');pg.evaluate('DUNGEON.step(.05)')
    assert pg.evaluate('DUNGEON.st.claimed && DUNGEON.portcullis.position.y>0')
    assert 'LEDGER CLAIMED' in pg.locator('#quest-badge').inner_text()
    travel('KeyA',21);travel('KeyW',58)
    assert pg.evaluate('DUNGEON.st.leaving===true')
    assert not errors,errors
    assert not external,external
    def summary():
     return {'minSole':min(f['sole'] for row in trace for f in row['feet']),
     'maxSole':max(f['sole'] for row in trace for f in row['feet']),
     'maxLowestFoot':max(min(f['sole'] for f in row['feet']) for row in trace),
     'bothOffFloor':sum(min(f['sole'] for f in row['feet'])>.001 for row in trace),
     'idleSole':stationary['feet'][0]['sole'],'rootTravel':start['root'][2]-finish['root'][2],
      'draws':finish['draws'],'triangles':finish['triangles'],'quest':True,'samples':len(trace),
     'minGripGap':min(x['gripGap'] for x in trace),'maxGripGap':max(x['gripGap'] for x in trace),'idleGripGap':stationary['gripGap'],
     'maxLightGap':max(x['lightGap'] for x in trace),'maxUprightError':max(x['upright'] for x in trace),
     'minLampBase':min(x['lampBase'] for x in trace),'handlePresent':finish['handlePresent'],'lightCount':finish['lightCount'],'intensity':finish['intensity']}
    stats=summary()
    # Both revisions retain the verified gait and lantern.
    assert stats['minSole']>=-1e-6 and stats['maxLowestFoot']<1e-6,stats
    assert abs(stats['idleSole'])<1e-6 and abs(stats['rootTravel']-2.1)<1e-8,stats
    assert stats['maxSole']>.10,stats
    assert stats['handlePresent'] and stats['maxGripGap']<1e-6 and stats['idleGripGap']<1e-6 and stats['maxLightGap']<1e-6 and stats['maxUprightError']<1e-6 and stats['minLampBase']>0,stats
    result[f'{tier}-{label}']=stats
    ctx.close()
  # Additional unpaused real animation-loop checks; no frame-rate claim.
  for touch in [False,True]:
   for label in ['before','after']:
    ctx=browser.new_context(viewport={'width':390,'height':844} if touch else {'width':1280,'height':720},has_touch=touch,is_mobile=touch,reduced_motion='no-preference')
    pg=ctx.new_page();errors=[]
    pg.on('pageerror',lambda e:errors.append(str(e)))
    pg.goto(f'{base}/{label}/dungeon-chamber.html?quality=low',wait_until='load')
    pg.wait_for_function('Boolean(window.DUNGEON?.test)')
    z=pg.evaluate('DUNGEON.player.position.z')
    if touch:
     cdp=ctx.new_cdp_session(pg);b=pg.locator('[data-move="KeyW"]').bounding_box();assert b
     cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':b['x']+b['width']/2,'y':b['y']+b['height']/2,'id':1}]})
    else: pg.keyboard.down('w')
    pg.wait_for_function('z=>DUNGEON.player.position.z<z-.25',arg=z,timeout=15000)
    if touch:cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    else:pg.keyboard.up('w')
    pg.wait_for_timeout(250);stopped=pg.evaluate('DUNGEON.player.position.z')
    pg.wait_for_timeout(200);assert abs(pg.evaluate('DUNGEON.player.position.z')-stopped)<1e-7
    assert not errors,errors
    motion=pg.evaluate('DUNGEON.test.metrics()')
    assert motion['gripGap']<1e-6 and motion['lightGap']<1e-6 and motion['lampBase']>0,motion
    result[f'live-raf-{"touch" if touch else "keyboard"}-{label}']={'movedAndStopped':True,'normalMotion':True,'errors':errors}
    ctx.close()
  browser.close()
 server.shutdown()
for tier in ('high','medium','mobile'):
 a,b=(result[f'{tier}-{label}'] for label in ('before','after'))
 for k in ('rootTravel','minSole','maxSole','maxLowestFoot','bothOffFloor','idleSole','quest','samples','lightCount','intensity','maxGripGap','maxLightGap','maxUprightError','minLampBase','handlePresent'):
  assert a[k]==b[k],(tier,k,a[k],b[k])
 assert b['draws']==a['draws']
 assert b['triangles']==a['triangles']+(976 if tier=='mobile' else 1488)
(out/'results.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps(result,indent=2))
