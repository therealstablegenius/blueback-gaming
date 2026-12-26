import os, json, threading, functools, base64, pathlib, traceback
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
root=pathlib.Path.cwd()
out=root/'evidence'
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_): pass
srv=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{srv.server_port}'
# Expose module-scope render and deterministic tick hooks exclusively in the test response.
hook="""
window.__dieselFixture={detail,stepDice(){diceFrame(1.6)},step(n){for(let i=0;i<n;i++)driveFrame(1/30)},snapshot(){
 const t=trucks[0]; return {phase:st.phase,stage:st.drive?.stage,camera:st.cam,drivers:table.drivers.length,roll:table.dice,steps:st.drive?.steps,truck:[t.x,t.z,t.v,t.steer],cash:table.drivers[0].cash,keys:[...keys],touch:{...st.touch},games:loadSave().diesel.games};
},capture(close){
 const p=pointAt(800),nx=Math.cos(p.hdg),nz=-Math.sin(p.hdg),fx=Math.sin(p.hdg),fz=Math.cos(p.hdg);
 const old=renderer.shadowMap.enabled;renderer.shadowMap.enabled=false;
 // identical camera figures; close shows actual source fixtures and road,
 // play frame uses existing chase/cab/dock loop after controlled physics.
 if(close){camera.position.set(p.x+nx*6-fx*18,4,p.z+nz*6-fz*18);camera.lookAt(p.x+nx*19,8,p.z+nz*19);renderer.render(scene,camera);}
 else{last=performance.now();loop(last);}
 const result={image:renderer.domElement.toDataURL('image/png'),width:renderer.domElement.width,height:renderer.domElement.height,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles};
 renderer.shadowMap.enabled=old;return result;
}};
"""
def save_image(result,name):
    data=result.pop('image');(out/name).write_bytes(base64.b64decode(data.split(',',1)[1]));return result
results=[]
with sync_playwright() as pw:
 for version in ['baseline','candidate']:
  for profile in ['desktop','touch']:
   r={'version':version,'profile':profile,'errors':[],'failedRequests':[]}
   browser=None
   try:
    browser=pw.chromium.launch(executable_path=os.environ['CHROMIUM_EXECUTABLE_PATH'],headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--no-zygote','--single-process','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio'])
    ctx=browser.new_context(viewport={'width':960,'height':600} if profile=='desktop' else {'width':844,'height':390},device_scale_factor=1,has_touch=profile=='touch',is_mobile=profile=='touch',reduced_motion='reduce',service_workers='block')
    page=ctx.new_page();page.set_default_timeout(20000)
    page.on('pageerror',lambda e:r['errors'].append(str(e)))
    page.on('requestfailed',lambda req:r['failedRequests'].append(req.url))
    page.on('response',lambda resp:r['failedRequests'].append(str(resp.status)+' '+resp.url) if resp.status>=400 else None)
    def intercept(route):
      url=route.request.url
      if not url.startswith(origin+'/'): route.abort();return
      if url.endswith(('/diesel.js','/diesel-core.js')):
          fn=root/version/'axiom0-casino/floor'/url.rsplit('/',1)[1]
          # The Three UUID generator also consumes Math.random; adding objects
          # must not advance the seeded game-only stream in a matched fixture.
          body=fn.read_text().replace('Math.random','window.__appRandom')
          route.fulfill(status=200,content_type='text/javascript',body=body+(hook if url.endswith('/diesel.js') else ''));return
      route.continue_()
    page.route('**/*',intercept)
    page.add_init_script("""let seed=12345;window.__appRandom=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);window.requestAnimationFrame=()=>1;window.cancelAnimationFrame=()=>{};""")
    url=f'{origin}/{version}/axiom0-casino/floor/diesel.html?quality=low&sky=day&wx=clear&ground=dry'
    page.goto(url,wait_until='domcontentloaded',timeout=60000)
    page.wait_for_function("window.__dieselFixture && document.querySelectorAll('.sd-seat').length===6",timeout=60000)
    def click(sel):
        loc=page.locator(sel);loc.scroll_into_view_if_needed();box=loc.bounding_box()
        if profile=='touch':page.touchscreen.tap(box['x']+box['width']/2,box['y']+box['height']/2)
        else:page.mouse.click(box['x']+box['width']/2,box['y']+box['height']/2)
    click('#sd-start');page.wait_for_function("StartYoDiesel.st.phase==='table'")
    click('#sd-roll');page.evaluate('__dieselFixture.stepDice()');page.wait_for_selector('#sd-options .sd-opt')
    opts=page.locator('#sd-options .sd-opt.pay')
    if opts.count():click('#sd-options .sd-opt.pay >> nth=0')
    else:click('#sd-options .sd-opt >> nth=0')
    page.wait_for_function("StartYoDiesel.st.phase==='drive'")
    pre=page.evaluate('__dieselFixture.snapshot()')
    if profile=='touch':
      btn=page.locator('[data-t=gas]');box=btn.bounding_box();client=ctx.new_cdp_session(page)
      pt={'x':box['x']+box['width']/2,'y':box['y']+box['height']/2}
      client.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[pt]})
      page.evaluate('__dieselFixture.step(30)')
      client.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
      click('[data-k=KeyV]')
    else:
      page.keyboard.down('w');page.evaluate('__dieselFixture.step(30)');page.keyboard.up('w');page.keyboard.press('v')
    post=page.evaluate('__dieselFixture.snapshot()')
    assert pre['phase']==post['phase']=='drive' and post['camera']=='cab' and post['truck'][2]>pre['truck'][2],(pre,post)
    assert not post['touch'].get('gas',False) and 'KeyW' not in post['keys']
    # Actual single game frame, then controlled identical-camera source scene.
    r['game']=save_image(page.evaluate('__dieselFixture.capture(false)'),f'{version}-{profile}-game.png')
    r['close']=save_image(page.evaluate('__dieselFixture.capture(true)'),f'{version}-{profile}.png')
    r['pre']=pre;r['post']=post
    assert not r['errors'],r['errors']
    r['status']='pass'
   except Exception as e:
    r['status']='failed';r['exception']=str(e);r['trace']=traceback.format_exc()
   finally:
    if browser:
      try: browser.close()
      except: pass
    results.append(r);(out/'browser.json').write_text(json.dumps(results,indent=2))
    print(version,profile,r['status'],r.get('exception',''),flush=True)
srv.shutdown()
