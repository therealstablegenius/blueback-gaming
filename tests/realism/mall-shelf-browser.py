"""Actual isolated non-geographic mall: paired playable Chromium, identical asset camera."""
import json, math, pathlib, sys, threading, time
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright

root = pathlib.Path(sys.argv[1]).resolve()
out = pathlib.Path(sys.argv[2]).resolve()
out.mkdir(parents=True, exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
    def do_GET(self):
        if self.path == '/favicon.ico':
            self.send_response(204);self.end_headers();return
        return super().do_GET()
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{srv.server_port}'
report=[]
def actual_case(browser,variant,touch):
    label=f'{variant}-{"touch" if touch else "desktop"}'
    options={'viewport':{'width':390,'height':844} if touch else {'width':1280,'height':800},
             'device_scale_factor':1,'is_mobile':touch,'has_touch':touch,
             'reduced_motion':'reduce'}
    ctx=browser.new_context(**options)
    errors=[]; bad=[]; external=[]
    ctx.route('**/*',lambda route:route.continue_() if route.request.url.startswith(origin+'/') else (external.append(route.request.url),route.abort()))
    p=ctx.new_page()
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m: errors.append(m.text) if m.type=='error' else None)
    p.on('response',lambda r:bad.append((r.status,r.url)) if r.status>=400 else None)
    p.goto(f'{origin}/{variant}/howard-mall.html?kit=off'+('&quality=low' if touch else ''),wait_until='domcontentloaded')
    p.wait_for_function('window.HowardMall && HowardMall.W.renderer.info.render.frame>1',timeout=90000)
    assert p.evaluate('!HowardMall.W.renderer.getContext().isContextLost()')
    p.locator('#enter').click()
    p.locator('#hud').wait_for(state='visible')
    assert 'Receipts 0 of 9' in p.locator('#count').inner_text()
    p.evaluate('document.exitPointerLock?.()')
    p.locator('#sound').click() # preserve existing sound path; no listening test.
    assert p.locator('#sound').get_attribute('aria-pressed')=='false'
    p.wait_for_timeout(150)
    z0=p.evaluate('HowardMall.eye.z')
    if touch:
        c=ctx.new_cdp_session(p); b=p.locator('[data-k="KeyW"]').bounding_box()
        pt={'x':b['x']+b['width']/2,'y':b['y']+b['height']/2}
        c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[pt]})
        p.wait_for_function('(z)=>HowardMall.eye.z<z-.25',arg=z0,timeout=20000)
        c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    else:
        p.keyboard.down('w')
        p.wait_for_function('(z)=>HowardMall.eye.z<z-.25',arg=z0,timeout=20000)
        p.keyboard.up('w')
    movement=z0-p.evaluate('HowardMall.eye.z')
    assert movement>.25
    # Existing game debug state only, identical deterministic fixture camera. Not part of runtime.
    p.evaluate('''()=>{const {W,eye}=HowardMall; W.keys.clear(); W.held=true;
      document.exitPointerLock?.(); Object.assign(eye,{x:11,y:1.45,z:-2.5,yaw:0,pitch:-.08,bob:0});}''')
    p.wait_for_function('Math.abs(HowardMall.W.camera.position.x-11)<1e-5 && Math.abs(HowardMall.W.camera.position.z+2.5)<1e-5')
    p.wait_for_timeout(300)
    p.screenshot(path=str(out/f'{label}-rack.png'))
    metrics=p.evaluate('''()=>{const {W}=HowardMall;const counts=W.renderer.info.render;let supportTotal=0,supportActive=0,products=0;
      const m=new (W.camera.matrix.constructor)();
      for(const o of W.scene.children){if(!o.isInstancedMesh)continue; const dark=o.material.color?.getHex()===0x403934;
        if(o.instanceColor)products+=o.instanceMatrix.count;
        if(!dark)continue;
        for(let i=0;i<o.instanceMatrix.count;i++){o.getMatrixAt(i,m);const a=m.elements;
          if(Math.abs(a[0]-3.68)<1e-4&&Math.abs(a[10]-.09)<1e-4){
            supportTotal++;if(i<o.count&&o.visible)supportActive++;
          }
        }
      }
      return {supportTotal,supportActive,products,drawCalls:counts.calls,triangles:counts.triangles,
        camera:[...W.camera.position.toArray(),W.camera.rotation.x,W.camera.rotation.y],webgl:W.renderer.getContext().getParameter(W.renderer.getContext().VERSION)};
    }''')
    assert metrics['products']==3600
    assert metrics['supportTotal']==(0 if variant=='before' and touch else 200)
    if variant=='after': assert metrics['supportActive']>0
    # Actual game state after fixture relocation: wait for Howard to stand at a real existing store.
    p.evaluate('''()=>{const {W,eye}=HowardMall;Object.assign(eye,{x:11.8,y:1.7,z:-4,yaw:-Math.PI/2,pitch:0});W.held=false;}''')
    p.wait_for_function("HowardMall.g.near?.kind==='clerk'",timeout=45000)
    if touch:p.locator('#use').tap()
    else:p.keyboard.press('e')
    p.locator('#talk').wait_for(state='visible')
    p.get_by_role('button',name='Take the receipt').click()
    assert '$0.41' in p.locator('#slip').inner_text()
    p.screenshot(path=str(out/f'{label}-receipt.png'))
    p.get_by_role('button',name='Keep walking').click()
    p.evaluate('document.exitPointerLock?.()')
    assert 'Receipts 1 of 9' in p.locator('#count').inner_text()
    p.locator('#lift').click()
    p.get_by_role('button',name='Level 2 · units 100–199').click()
    assert 'Level 2' in p.locator('#where').inner_text()
    assert 'Receipts 1 of 9' in p.locator('#count').inner_text()
    p.screenshot(path=str(out/f'{label}-elevator.png'))
    assert not errors,errors
    assert not bad,bad
    assert not external,external
    entry={'variant':variant,'touch':touch,'movement':movement,'assetCamera':metrics,'receipt':1,'level':2,
           'pageErrors':errors,'httpErrors':bad,'external':external}
    report.append(entry)
    (out/'browser.json').write_text(json.dumps(report,indent=2))
    ctx.close()
with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio'])
    print('Chromium',browser.version,flush=True)
    for touch in (False,True):
        for variant in ('before','after'):actual_case(browser,variant,touch)
    browser.close()
for touch in (False,True):
    a,b=[r for r in report if r['touch']==touch]
    assert a['assetCamera']['camera']==b['assetCamera']['camera']
    assert a['receipt']==b['receipt']==1 and a['level']==b['level']==2
    assert a['assetCamera']['supportTotal']<b['assetCamera']['supportTotal'] if touch else a['assetCamera']['supportTotal']==b['assetCamera']['supportTotal']
print(json.dumps(report,indent=2))
srv.shutdown()
