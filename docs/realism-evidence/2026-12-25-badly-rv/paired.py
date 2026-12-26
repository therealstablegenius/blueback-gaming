from playwright.sync_api import sync_playwright
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import threading, os, json, base64, functools, sys
root=Path(os.environ.get("BADLY_STAGE", ".")).resolve()
port=int(os.environ.get("BADLY_PORT", "8792"))
srv=ThreadingHTTPServer(("127.0.0.1",port),functools.partial(SimpleHTTPRequestHandler,directory=str(root)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
out=Path(os.environ.get('BADLY_OUTPUT','evidence'));out.mkdir(parents=True,exist_ok=True)
js=Path(__file__).with_name('rv-metrics.js').read_text()
path=os.environ.get('CHROMIUM_EXECUTABLE') or str(Path('chrome/chromium').resolve())
libs=os.environ.get('CHROMIUM_LIB_DIR') or str(Path(path).resolve().parent)
results=[]
with sync_playwright() as p:
 for version in ('before','after'):
  for device in ('desktop','touch'):
   rec={'version':version,'device':device,'errors':[]};results.append(rec)
   browser=None
   try:
    browser=p.chromium.launch(executable_path=path,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox','--no-zygote','--single-process'],env={**os.environ,'LD_LIBRARY_PATH':libs},timeout=20000)
    ctx=browser.new_context(viewport=({'width':960,'height':540} if device=='desktop' else {'width':390,'height':844}),has_touch=device=='touch',is_mobile=device=='touch',reduced_motion='reduce',device_scale_factor=1)
    pg=ctx.new_page()
    pg.set_default_timeout(20000)
    pg.on('pageerror',lambda e:rec['errors'].append(str(e)))
    pg.on('console',lambda e:rec['errors'].append(e.text[:300]) if e.type=='error' and 'favicon.ico' not in e.text and 'Failed to load resource' not in e.text else None)
    pg.add_init_script("localStorage.setItem('badly.chapter','2'); localStorage.setItem('badly.voices','off');")
    pg.goto(f'http://127.0.0.1:{port}/{version}/floor/badly-broken.html',wait_until='domcontentloaded',timeout=30000)
    pg.wait_for_function('window.Badly && Badly.W.renderer.info.render.calls > 0',timeout=30000)
    print(version,device,'loaded',flush=True)
    rec['warning']= 'For adults' in pg.locator('#intro').inner_text()
    rec['resume']=pg.locator('#resume').inner_text()
    measured=pg.evaluate(js);rec['metric']=measured['metric']
    (out/f'{version}-{device}-preview.jpg').write_bytes(base64.b64decode(measured['image'].split(',')[1]))
    print(version,device,'metric',rec['metric'],flush=True)
    # Stop expensive rendering only between representative frames while continuing the
    # real game simulation and UI. Rendering is restored for the actual levee frame.
    pg.evaluate('Badly.W.hold=true; Badly.g.fast=4')
    if device=='touch':pg.locator('#resume').tap()
    else: pg.locator('#resume').click()
    pg.wait_for_function("Badly.g.chapter===2 && !document.querySelector('#talk').hidden")
    pg.locator('#sound').click()
    # Actual authored scene, unchanged levee camera, with user-facing dialogue.
    data=pg.evaluate("""()=>{Badly.W.renderer.render(Badly.W.scene,Badly.W.camera);return {img:Badly.W.renderer.domElement.toDataURL('image/jpeg',.85),render:{...Badly.W.renderer.info.render},line:document.querySelector('#line').textContent}}""")
    (out/f'{version}-{device}-levee.jpg').write_bytes(base64.b64decode(data.pop('img').split(',')[1]));rec['levee']=data
    print(version,device,'levee loaded',flush=True)
    for i in range(30):
      if pg.locator('#talk').is_visible():
       choices=pg.locator('#picks button'); labels=choices.all_text_contents()
       if 'Hide the RV and take the horses' in labels:
        rec['choice']=labels
        if device=='touch':choices.first.tap()
        else:choices.first.click()
       elif labels==['Go on']:
        if device=='touch':choices.first.tap()
        else:choices.first.click()
      if pg.evaluate("Boolean(Badly.g.mode?.update && Badly.g.w && Badly.g.light)"):break
      pg.wait_for_timeout(100)
    pg.wait_for_function("Badly.g.w && Badly.g.light && !Badly.W.held && !document.querySelector('#veil').classList.contains('on')")
    start=pg.evaluate('Badly.g.w.z')
    if device=='touch':
     box=pg.locator('[data-k=KeyW]').bounding_box(); assert box
     cdp=ctx.new_cdp_session(pg);cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':box['x']+box['width']/2,'y':box['y']+box['height']/2}]})
     pg.wait_for_function("Badly.keys.has('KeyW') && Badly.g.w.z < "+str(start-1.0))
     cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    else:
     pg.keyboard.down('w');pg.wait_for_function("Badly.keys.has('KeyW') && Badly.g.w.z < "+str(start-1.0));pg.keyboard.up('w')
    rec['travelM']=start-pg.evaluate('Badly.g.w.z');rec['released']=pg.evaluate("!Badly.keys.has('KeyW')")
    rec['save']=pg.evaluate("localStorage.getItem('badly.chapter')")
    rec['horseGoal']=pg.locator('#goal').inner_text()
    pg.evaluate('Badly.W.hold=false')
    pg.wait_for_function('Badly.W.renderer.info.render.calls>0')
    rec['pass']=bool(rec['warning'] and rec['travelM']>1 and rec['released'] and rec['save']=='2' and not rec['errors'])
    print(version,device,'result',rec['pass'],rec['travelM'],flush=True)
   except Exception as e:
    rec['pass']=False; rec['exception']=str(e); print(version,device,'FAIL',str(e),flush=True)
   finally:
    (out/'browser-results.json').write_text(json.dumps(results,indent=2))
    if browser:
      try: browser.close()
      except: pass
srv.shutdown()
print('done',flush=True)
sys.exit(0 if len(results)==4 and all(r.get('pass') for r in results) else 1)
