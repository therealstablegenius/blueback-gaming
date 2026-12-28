import json, pathlib, subprocess, sys, time, os
from playwright.sync_api import sync_playwright
# Run from a staging directory with before/the-holler/ and after/the-holler/
# copied from pinned parent and candidate public/ folders. No live site.
root=pathlib.Path.cwd()
(root/'evidence').mkdir(exist_ok=True)
report=[]
server=subprocess.Popen([sys.executable,'-m','http.server','8765','--bind','127.0.0.1'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 with sync_playwright() as p:
  for variant in ['before','after']:
   for tier in ['desktop','touch']:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM') or p.chromium.executable_path,headless=True,args=['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--single-process','--no-zygote'])
    opts=dict(viewport={'width':960,'height':540},device_scale_factor=1) if tier=='desktop' else dict(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True)
    ctx=browser.new_context(**opts)
    page=ctx.new_page(); errors=[]; failed=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda msg: errors.append(msg.text) if msg.type=='error' else None)
    page.on('requestfailed',lambda req:failed.append(req.url))
    page.route('**/soundscape.mp3',lambda r:r.fulfill(status=204,body=''))
    page.goto(f'http://127.0.0.1:8765/{variant}/the-holler/index.html?qa=1',wait_until='load',timeout=90000)
    page.wait_for_function('window.__HOLLER_QA__ !== undefined',timeout=90000)
    page.locator('#voices').uncheck();page.locator('#sound').uncheck()
    start=page.evaluate('()=>{const q=window.__HOLLER_QA__; q.load(0); return q.snapshot()}')
    page.wait_for_timeout(800)
    snapshot=page.evaluate('()=>window.__HOLLER_QA__.render()')
    camera=page.evaluate('()=>window.__HOLLER_QA__.camera()')
    page.screenshot(path=str(root/'evidence'/f'{variant}-{tier}.jpg'),type='jpeg',quality=80)
    # Trigger actual controls, then use deterministic debug simulation for full opening-route objective.
    if tier=='desktop':
      page.keyboard.down('w'); page.wait_for_timeout(600); page.keyboard.up('w')
    else:
      box=page.locator('[data-hold="w"]').bounding_box()
      assert box, 'touch forward control hidden'
      cdp=ctx.new_cdp_session(page); cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':box['x']+box['width']/2,'y':box['y']+box['height']/2}]})
      page.wait_for_timeout(600)
      cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    moved=page.evaluate('()=>window.__HOLLER_QA__.snapshot()')
    result=page.evaluate('''()=>{let q=window.__HOLLER_QA__; for(let i=0;i<4;i++)q.activateRoute();return q.snapshot()}''')
    scene2=page.evaluate('()=>{let q=window.__HOLLER_QA__;q.load(1);return q.render()}')
    assert not errors, errors
    assert snapshot['id']==1 and snapshot['phase']=='play' and snapshot['draws']>0
    assert moved['route']['distance']>start['route']['distance'], (tier,moved['route'],start['route'])
    assert result['completed'] and result['progress']==4, result
    assert scene2['id']==2 and scene2['phase']=='play' and scene2['draws']>0
    row=dict(variant=variant,tier=tier,start=start,snapshot=snapshot,camera=camera,moved=moved['route']['distance'],result=result,scene2=scene2,errors=errors,failed=failed)
    report.append(row); print(json.dumps({k:row[k] for k in ['variant','tier','camera','moved','errors','failed']}),flush=True)
    browser.close()
finally:
 server.terminate();server.wait()
 (root/'evidence'/'browser-results.json').write_text(json.dumps(report,indent=2))
