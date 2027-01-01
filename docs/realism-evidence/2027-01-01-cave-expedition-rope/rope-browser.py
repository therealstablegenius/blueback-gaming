"""Offline native Chromium evidence: rendered geometry and real keyboard/CDP touch.
The paired gate advances the actual game step at a fixed time step to match cameras.
Crawl, swim and exit are explicitly positioned fixtures, not a continuous traversal.
"""
import argparse, pathlib, threading, json, math, base64
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser()
for k in ('before','after','out'):p.add_argument('--'+k,type=pathlib.Path,required=True)
p.add_argument('--chromium',required=True)
a=p.parse_args();a.out.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
probe="""
window.__cave={
  tick(n){const render=renderer.render;try{renderer.render=()=>{};for(let i=0;i<n-1;i++)step(1/60);}finally{renderer.render=render;}step(1/60);return this.inspect()},
  inspect(){
    ropeMesh.updateWorldMatrix(true,false);
    const top=ropeMesh.localToWorld(new THREE.Vector3(0,0,0));
    const tip=ropeMesh.localToWorld(new THREE.Vector3(0,-1,0));
    const waist=torso.localToWorld(new THREE.Vector3(0,.08,-.21));
    return {gap:tip.distanceTo(waist),anchorGap:top.distanceTo(anchorPos),rootGap:tip.distanceTo(playerGroup.position),
      top:top.toArray(),tip:tip.toArray(),waist:waist.toArray(),ropeLength:ropeMesh.scale.y,
      player:playerGroup.position.toArray(),model:model.quaternion.toArray(),hip:hip.position.toArray(),
      camera:camera.position.toArray(),cameraQ:camera.quaternion.toArray(),
      time:state.time,oxygen:state.oxygen,stun:state.stunTimer,grounded:state.grounded,rappel:{...rappel},
      mode:modeBadge.textContent,done:document.getElementById('done').style.display,
      counts:{...renderer.info.render},eelVertices:eelGeo.attributes.position.count,eelTriangles:eelGeo.index.count/3,
      aspect:camera.aspect, keys:{...keys}};
  },
  place(x,y,z){playerGroup.position.set(x,y,z);state.velY=0;rappel.active=false;clearKeys()},
  view(){ renderer.render(scene,camera);return this.inspect() }
};
"""
profiles=[('desktop',{'viewport':{'width':1100,'height':750}},'high'),
          ('touch',{'viewport':{'width':390,'height':844},'device_scale_factor':1,'is_mobile':True,'has_touch':True},'low')]
records=[]
with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=a.chromium,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  for revision,root in [('before',a.before),('after',a.after)]:
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root.resolve())))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{server.server_port}/'
    try:
      for profile,opts,tier in profiles:
        c=browser.new_context(**opts);page=c.new_page();errors=[];failures=[];external=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('response',lambda r:failures.append([r.status,r.url]) if r.status>=400 and not r.url.endswith('/favicon.ico') else None)
        page.on('requestfailed',lambda r:failures.append([r.failure,r.url]) if r.failure!='net::ERR_ABORTED' else None)
        src=(root/'cave-kit.js').read_text().replace('requestAnimationFrame(animate);','if (!window.__fixtureManual) requestAnimationFrame(animate);')+probe
        def route(r):
          if not r.request.url.startswith(url):external.append(r.request.url);r.abort()
          elif r.request.url.split('?')[0].endswith('/cave-kit.js'):r.fulfill(status=200,content_type='application/javascript',body=src)
          else:r.continue_()
        c.route('**/*',route)
        # Seed random visual bubbles and freeze automatic RAF for matched deterministic steps.
        page.add_init_script("""(()=>{let seed=314159;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/2**32;
          window.__fixtureManual=true;})();""")
        page.goto(url+'cave-kit.html?quality='+tier,wait_until='domcontentloaded',timeout=60000)
        page.wait_for_function("!!window.__cave",timeout=60000);print(revision,profile,'loaded',flush=True)
        cdp=c.new_cdp_session(page) if profile=='touch' else None
        keys={'KeyW':'w','KeyS':'s','KeyD':'d','KeyA':'a','Space':'Space','ShiftLeft':'Shift','KeyE':'e'}
        def hold(code):
          if profile=='desktop':page.keyboard.down(keys[code])
          else:
            r=page.locator(f'[data-code={code}]').bounding_box()
            cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':r['x']+r['width']/2,'y':r['y']+r['height']/2}]})
        def release(code):
          if profile=='desktop':page.keyboard.up(keys[code])
          else:cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        def toggle():
          if profile=='desktop':page.keyboard.press('e')
          else:page.locator('[data-code=KeyE]').tap()
        def tick(n):return page.evaluate('n=>window.__cave.tick(n)',n)
        def run(code,n):
          hold(code)
          try:return tick(n)
          finally:release(code)
        initial=tick(1)
        moved=run('KeyW',16);assert moved['player'][2]<2.5 and moved['player'][2]>0
        toggle();m=tick(8);assert m['rappel']['active'] and 'RAPPELLING' in m['mode'],m
        points=[m]
        for code,n in [('KeyS',22),('KeyD',16),('Space',14),('KeyA',18),('KeyW',12)]:
          points.append(run(code,n));print(revision,profile,code,flush=True)
        assert points[1]['rappel']['length']>points[0]['rappel']['length']
        assert points[2]['rappel']['swingAngle']>0
        assert points[3]['rappel']['wallOffset']>points[2]['rappel']['wallOffset']
        assert points[-1]['rappel']['length']<points[-2]['rappel']['length']
        # Same actual camera and simulation history for the two arms.
        metrics=page.evaluate('window.__cave.view()')
        page.locator('canvas').screenshot(path=str(a.out/f'{revision}-{profile}-rappel.jpg'),type='jpeg',quality=92,timeout=90000)
        for rec in points+[metrics]:
          assert rec['anchorGap']<1e-7
          if revision=='after':assert rec['gap']<1e-6,rec
          else:assert rec['gap']>.7,rec
        toggle();rest=tick(1);assert not rest['rappel']['active'] and rest['ropeLength']==3
        # Separately verify existing modes with actual input from explicitly placed fixtures.
        page.evaluate('window.__cave.place(0,0,-18)')
        crawl=run('KeyW',12);assert 'CRAWLING' in crawl['mode'] and crawl['player'][2]<-18
        page.evaluate('window.__cave.place(0,-1.8,-48)')
        swim=run('ShiftLeft',12);assert 'SWIMMING' in swim['mode'] and swim['oxygen']<100
        page.evaluate('window.__cave.place(0,0,-80)')
        exit_=tick(1);assert exit_['done']=='flex'
        assert not errors and not failures and not external,(errors,failures,external)
        row=dict(revision=revision,profile=profile,browser=browser.version,initial=initial,moved=moved,points=points,metrics=metrics,rest=rest,crawl=crawl,swim=swim,exit=exit_,errors=errors,failures=failures,external=external)
        records.append(row)
        print(json.dumps({'revision':revision,'profile':profile,'gaps':[x['gap'] for x in points],'camera':metrics['camera'],'renderCounts':metrics['counts'],'modes':[rest['mode'],crawl['mode'],swim['mode'],exit_['done']]}),flush=True)
        c.close()
    finally:server.shutdown()
  browser.close()
# All game state and camera must match exactly across the paired deterministic sequences.
skip={'gap','anchorGap','rootGap','top','tip','ropeLength','counts'}
def core(x):return {k:v for k,v in x.items() if k not in skip}
for i in range(2):
  b,c=records[i],records[i+2]
  for k in ['initial','moved','metrics','rest','crawl','swim','exit']:
    # Initial real clock step is variable, reset to exact state below if necessary.
    x,y=core(b[k]),core(c[k])
    assert x==y,(k,x,y)
  for x,y in zip(b['points'],c['points']):assert core(x)==core(y)
(a.out/'browser-results.json').write_text(json.dumps(records,indent=2))
