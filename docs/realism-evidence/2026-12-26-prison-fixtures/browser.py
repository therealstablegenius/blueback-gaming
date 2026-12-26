"""Local-only paired browser smoke. The source copies expose camera for one controlled frame.
No live service, network data, credentials, or monetization paths."""
import os,sys,json,threading,subprocess,tempfile,shutil
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from playwright.sync_api import sync_playwright

base='431c794f44fe5ab4d6d27e8305659617b5eae9fe'
root=Path.cwd()
folder=root/'axiom0-casino/floor'
out=Path(sys.argv[1]).resolve()
out.mkdir(parents=True,exist_ok=True)
source_name='prison-werewolf.js'
records=[]
with tempfile.TemporaryDirectory() as tmp, sync_playwright() as p:
    tmp=Path(tmp)
    for label in ('baseline','candidate'):
        dest=tmp/label;dest.mkdir()
        for name in ('afro-drac.js','prison-werewolf.html','prison-werewolf.css'):
            shutil.copyfile(folder/name,dest/name)
        shutil.copyfile(root/'in-the-margin/game/js/three.module.js',dest/'three.module.js')
        src=(subprocess.check_output(['git','show',base+':axiom0-casino/floor/'+source_name]).decode() if label=='baseline' else (folder/source_name).read_text())
        # Only the scratch copies expose a camera capture helper.
        (dest/source_name).write_text(src+'\nwindow.__fixtureView=()=>{camera.position.set(-10.3,2.06,-8.75);camera.lookAt(-13.15,1.02,-11.37);camera.updateMatrixWorld();renderer.render(scene,camera);return renderer.info.render.triangles;};')
    http=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(tmp)))
    threading.Thread(target=http.serve_forever,daemon=True).start()
    for label in ('baseline','candidate'):
        for mobile in (False,True):
            profile='touch' if mobile else 'desktop'
            result={'version':label,'profile':profile,'checks':[]}
            try:
                exe=os.environ.get('CHROMIUM')
                with p.chromium.launch(executable_path=exe or None,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']) as browser:
                    context=browser.new_context(viewport={'width':390 if mobile else 960,'height':844 if mobile else 600},has_touch=mobile,is_mobile=mobile,reduced_motion='reduce')
                    page=context.new_page()
                    errors=[];page.on('pageerror',lambda err:errors.append(str(err)))
                    page.goto(f'http://127.0.0.1:{http.server_port}/{label}/prison-werewolf.html?quality='+('low' if mobile else 'high'))
                    page.wait_for_function('window.PW?.cells.length===6')
                    result['checks'].append('six-cell source page initialized')
                    start=page.evaluate('PW.playerGroup.position.z')
                    if mobile:
                        b=page.get_by_role('button',name='Move forward').bounding_box()
                        c=context.new_cdp_session(page);c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':b['x']+b['width']/2,'y':b['y']+b['height']/2}]})
                        page.wait_for_function('s=>PW.playerGroup.position.z<s-.3',arg=start)
                        c.send('Input.dispatchTouchEvent',{'type':'touchCancel','touchPoints':[]})
                        page.get_by_role('button',name='Werewolf form').tap()
                    else:
                        page.keyboard.down('w');page.wait_for_function('s=>PW.playerGroup.position.z<s-.3',arg=start);page.keyboard.up('w');page.keyboard.press('q')
                    assert page.evaluate("PW.pl.form==='wolf'")
                    if mobile:page.get_by_role('button',name='Werewolf form').tap()
                    else:page.keyboard.press('q')
                    assert page.evaluate("PW.pl.form==='human'")
                    result['checks']+=['move and release','wolf→human toggle']
                    # Freeze animation after input and capture an identical camera in the real local renderer.
                    page.evaluate('window.requestAnimationFrame=()=>0')
                    page.wait_for_timeout(150)
                    result['drawTriangles']=page.evaluate('__fixtureView()')
                    page.locator('#stage canvas').screenshot(path=str(out/f'{label}-{profile}-browser.png'))
                    assert not errors,errors
                    result['status']='PASS';context.close()
            except Exception as e:
                result['status']='BLOCKED_OR_FAILED';result['error']=str(e).splitlines()[0]
            records.append(result);print(json.dumps(result))
    http.shutdown()
(out/'browser-attempts.json').write_text(json.dumps(records,indent=2)+'\n')
if any(r['status']!='PASS' for r in records):sys.exit(1)
