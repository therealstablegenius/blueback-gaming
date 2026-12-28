"""Paired real-page loopback WebGL checks. Test-only inspection hook, never shipped."""
import argparse, base64, contextlib, functools, http.server, json, math, os, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser()
p.add_argument('--before', default='before');p.add_argument('--after',default='after')
p.add_argument('--output',default='evidence');p.add_argument('--chromium',required=True)
a=p.parse_args()
out=Path(a.output);out.mkdir(parents=True,exist_ok=True)
class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
@contextlib.contextmanager
def server(root):
    h=functools.partial(Handler,directory=str(Path(root).resolve()))
    s=http.server.ThreadingHTTPServer(('127.0.0.1',0),h)
    threading.Thread(target=s.serve_forever,daemon=True).start()
    try:yield f'http://127.0.0.1:{s.server_port}'
    finally:s.shutdown();s.server_close()
hook="""
window.__fixtureAudit={
 state:()=>({position:playerMesh.position.toArray(),crouch:playerState.isCrouching,
 cells:cells.length,actors:actors.length,schedule:schedule.mode,
 dimensions:[renderer.domElement.width,renderer.domElement.height],
 calls:renderer.info.render.calls,triangles:renderer.info.render.triangles}),
 closeup:()=>{
  window.__freezeFixture=true;
  camera.clearViewOffset();camera.position.set(-10.8,2.05,-10.6);camera.fov=39;
  camera.updateProjectionMatrix();camera.lookAt(-13.05,.63,-10.85);
  animateActors(0,false);renderer.render(scene,camera);
  return {image:renderer.domElement.toDataURL('image/jpeg',.94),
  camera:[...camera.position.toArray(),...camera.quaternion.toArray(),camera.fov],
  calls:renderer.info.render.calls,triangles:renderer.info.render.triangles}
 }
};
"""
def run(browser,root,side,profile,mobile):
  with server(root) as origin:
    ctx=browser.new_context(viewport={'width':390 if mobile else 960,'height':844 if mobile else 640},
                            device_scale_factor=1,is_mobile=mobile,has_touch=mobile,reduced_motion='reduce')
    page=ctx.new_page();errors=[];external=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    def route(r):
      if not r.request.url.startswith(origin+'/'):
        external.append(r.request.url);r.abort();return
      if r.request.url.endswith('/prison-sim.js'):
        r.fulfill(status=200,content_type='application/javascript',body=(Path(root)/'prison-sim.js').read_text()+hook)
      else:r.continue_()
    page.route('**/*',route)
    page.add_init_script("""(()=>{let seed=20261228; Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};const orig=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=fn=>orig(t=>{if(!window.__freezeFixture)fn(t);});})();""")
    page.goto(origin+'/prison-sim.html?quality='+('low' if mobile else 'high'),wait_until='load')
    page.wait_for_function('window.__fixtureAudit && window.__fixtureAudit.state().calls>0',timeout=25000)
    start=page.evaluate('window.__fixtureAudit.state()')
    assert start['cells']==6 and start['actors']==9,start
    if mobile:
      box=page.locator('[data-hold=KeyW]').bounding_box()
      cdp=ctx.new_cdp_session(page)
      cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':box['x']+box['width']/2,'y':box['y']+box['height']/2}]})
      page.wait_for_timeout(800)
      cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
      page.locator('#crouch').tap()
    else:
      page.keyboard.down('w');page.wait_for_timeout(800);page.keyboard.up('w')
      page.keyboard.press('c')
    moved=page.evaluate('window.__fixtureAudit.state()')
    dist=math.dist(start['position'],moved['position'])
    assert dist>.15,(side,profile,dist,moved)
    assert moved['crouch'] is True,(side,profile,moved)
    assert page.locator('#crouch').get_attribute('aria-pressed')=='true'
    page.locator('#roster summary').click()
    assert page.locator('#inmate-board').is_visible()
    cap=page.evaluate('window.__fixtureAudit.closeup()')
    (out/f'{side}-{profile}.jpg').write_bytes(base64.b64decode(cap.pop('image').split(',')[1]))
    assert cap['calls']>0 and not errors and not external,(errors,external)
    result={'side':side,'profile':profile,'start':start,'after_movement':moved,'movement':dist,'closeup':cap,'errors':errors,'external_requests':external}
    ctx.close()
    return result
with sync_playwright() as pw:
    chromium=Path(a.chromium).resolve();env=dict(os.environ);env['LD_LIBRARY_PATH']=str(chromium.parent)+':'+env.get('LD_LIBRARY_PATH','')
    browser=pw.chromium.launch(executable_path=str(chromium),env=env,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    results=[]
    for side,root in [('before',a.before),('after',a.after)]:
      for profile,mobile in [('desktop',False),('touch',True)]:
        r=run(browser,root,side,profile,mobile);results.append(r);print(json.dumps(r),flush=True)
    browser.close()
for i in range(2):
  assert results[i]['closeup']['camera']==results[i+2]['closeup']['camera']
  assert results[i]['start']['cells']==results[i+2]['start']['cells']
(out/'browser-results.jsonl').write_text('\n'.join(json.dumps(r) for r in results)+'\n')
