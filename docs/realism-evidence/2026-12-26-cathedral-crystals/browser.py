"""Paired exact-source local browser smoke (never navigates to production).
Run with baseline/candidate sources and Three r170 fixture available.
"""
import argparse, json, os, threading, functools, shutil, tempfile, subprocess
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
base='ecb8bfef7f3c5a297b4aba57a58c1f541297a39a'
path='axiom0-casino/floor/cave-world.js'
p=argparse.ArgumentParser()
p.add_argument('out',type=Path)
p.add_argument('--baseline',type=Path)
p.add_argument('--candidate',type=Path,default=Path(path))
p.add_argument('--page-dir',type=Path,default=Path('axiom0-casino/floor'))
p.add_argument('--three',type=Path,default=Path('in-the-margin/game/js/three.module.js'))
args=p.parse_args();args.out.mkdir(parents=True,exist_ok=True)
with tempfile.TemporaryDirectory() as scratch:
    root=Path(scratch)
    for phase in ['before','after']:
        d=root/phase;d.mkdir()
        for n in ['cave-world.html','cave-world.css','cave-world-page.js']:shutil.copyfile(args.page_dir/n,d/n)
        shutil.copyfile(args.three,d/'three.module.js')
        source=(args.baseline.read_bytes() if args.baseline else subprocess.check_output(['git','show',base+':'+path])) if phase=='before' else args.candidate.read_bytes()
        (d/'cave-world.js').write_bytes(source)
    srv=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(SimpleHTTPRequestHandler,directory=scratch))
    threading.Thread(target=srv.serve_forever,daemon=True).start()
    results=[]
    with sync_playwright() as pw:
        for phase in ['before','after']:
            for mobile in [False,True]:
                name=phase+('-touch' if mobile else '-desktop')
                record={'name':name,'launched':False,'passed':False,'stage':'launch','errors':[]}
                browser=None
                try:
                    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
                    record['launched']=True;record['stage']='page'
                    ctx=browser.new_context(viewport={'width':390 if mobile else 1000,'height':844 if mobile else 650},is_mobile=mobile,has_touch=mobile,device_scale_factor=1,reduced_motion='reduce')
                    page=ctx.new_page();page.on('pageerror',lambda e:record['errors'].append(str(e)))
                    page.goto(f'http://127.0.0.1:{srv.server_port}/{phase}/cave-world.html'+('?quality=low' if mobile else ''),wait_until='domcontentloaded',timeout=40000)
                    page.wait_for_function('window.CAVE && document.querySelector("canvas")',timeout=35000)
                    page.locator('#click').click();assert page.locator('#click').is_hidden()
                    page.evaluate('CAVE.go(4)');page.wait_for_timeout(300)
                    page.screenshot(path=str(args.out/(name+'.png')),timeout=30000)
                    record['stage']='play'
                    page.evaluate('CAVE.go(2)');page.wait_for_timeout(150)
                    start=page.evaluate('CAVE.camera.position.toArray()')
                    if mobile:
                        b=page.locator('[data-key="KeyW"]').bounding_box();assert b
                        cdp=ctx.new_cdp_session(page)
                        cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':b['x']+b['width']/2,'y':b['y']+b['height']/2,'id':1}]})
                        page.wait_for_timeout(550);cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
                    else:
                        page.keyboard.down('KeyW');page.wait_for_timeout(550);page.keyboard.up('KeyW')
                    end=page.evaluate('CAVE.camera.position.toArray()')
                    assert sum((x-y)**2 for x,y in zip(start,end))>.01,(start,end)
                    page.locator('#walk-toggle').click();assert page.locator('#mode').inner_text()=='WALKING'
                    page.locator('#walk-toggle').click();assert page.locator('#mode').inner_text()=='FLYING'
                    assert not record['errors'],record['errors']
                    record.update(passed=True,stage='complete',start=start,end=end)
                except Exception as exc:record['error']=str(exc)[:1500]
                finally:
                    if browser:browser.close()
                    results.append(record)
    srv.shutdown()
    (args.out/'browser-attempts.json').write_text(json.dumps(results,indent=2)+'\n')
    print(json.dumps(results,indent=2))
