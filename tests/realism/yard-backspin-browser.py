"""Paired local actual game QA: prepared parent/candidate folders, pinned Three r170.
No production requests; instrumentation appended to test copies only."""
import argparse, functools, http.server, json, pathlib, threading, os, math
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser()
p.add_argument('before');p.add_argument('after');p.add_argument('output')
p.add_argument('--chromium',default=os.environ.get('CHROMIUM_PATH'))
a=p.parse_args()
out=pathlib.Path(a.output);out.mkdir(parents=True,exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*_): pass
    def do_GET(self):
        if self.path=='/favicon.ico': self.send_response(204);self.end_headers();return
        return super().do_GET()
INSTRUMENT="""
window.__spinQA = {
  reset: () => { ball3.quaternion.identity(); man.userData.rig.breath=0; },
  initial: () => ({q:ball3.quaternion.toArray(),v:{...ball.v},p:{...ball.p}}),
  measure: (initial) => {
    const prev = new THREE.Quaternion(...initial.q), delta = ball3.quaternion.clone().multiply(prev.invert()).normalize();
    if(delta.w<0) delta.set(-delta.x,-delta.y,-delta.z,-delta.w);
    const axis = new THREE.Vector3(delta.x,delta.y,delta.z).normalize();
    const expect = new THREE.Vector3(-initial.v.z,0,initial.v.x).normalize();
    return {axis:axis.toArray(),expected:expect.toArray(),errorDegrees:axis.angleTo(expect)*180/Math.PI,angleRadians:2*Math.acos(Math.min(1,delta.w)),p:{...ball.p},v:{...ball.v},q:ball3.quaternion.toArray()};
  },
  closeup: () => {
    const c = new THREE.PerspectiveCamera(34,camera.aspect,.05,50);
    c.position.copy(ball3.position).add(new THREE.Vector3(.7,.24,.7));c.lookAt(ball3.position);
    renderer.render(scene,c);
  },
  gl: () => ({version:renderer.getContext().getParameter(renderer.getContext().VERSION),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,revision:THREE.REVISION})
};
"""
def check(browser, root, label, touch):
    root=pathlib.Path(root);game=root/'court-3d.js';original=game.read_text();game.write_text(original+INSTRUMENT)
    server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root.resolve())))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    base=f'http://127.0.0.1:{server.server_port}'
    context=browser.new_context(viewport={'width':390,'height':844} if touch else {'width':1280,'height':800},device_scale_factor=1,is_mobile=touch,has_touch=touch,reduced_motion='reduce')
    page=context.new_page();errors=[];http_errors=[];external=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('response',lambda r:http_errors.append([r.status,r.url]) if r.status>=400 else None)
    def route(r):
        if r.request.url.startswith(base+'/'):r.continue_()
        else:external.append(r.request.url);r.abort()
    page.route('**/*',route)
    try:
        page.goto(base+'/court-3d.html?kit=off'+('&quality=low' if touch else ''),wait_until='load',timeout=120000)
        page.wait_for_function('!!window.YARD && !!window.__spinQA',timeout=120000)
        page.evaluate('YARD.freeze=true');page.evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
        page.evaluate('''() => {YARD.ball.rand=()=>.5;window.__events=[];YARD.bus.on("yard", e=>__events.push(e.kind));}''')
        cdp=context.new_cdp_session(page) if touch else None
        cases=[]
        for i,(x,z,side) in enumerate([(6,-9,-1),(-6,9,1),(0,-8.7,-1)]):
            page.evaluate('''([x,z,s])=>{YARD.stand(x,z,s);__spinQA.reset();YARD.step(1/60);YARD.render();__events.length=0;}''',[x,z,side])
            if touch:
                pos=page.locator('#shoot').bounding_box();pt={'x':pos['x']+pos['width']/2,'y':pos['y']+pos['height']/2}
                cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[pt]})
            else:page.keyboard.down('Space')
            assert page.locator('#meter').evaluate('(e)=>e.classList.contains("on")')
            page.evaluate('YARD.step(.9*YARD.SWEET)')
            if touch:cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
            else:page.keyboard.up('Space')
            assert page.locator('#shots').inner_text()==str(i+1)
            initial=page.evaluate('__spinQA.initial()')
            page.evaluate('for(let i=0;i<12;i++)YARD.step(1/60);YARD.render()')
            m=page.evaluate('(a)=>__spinQA.measure(a)',initial)
            assert abs(m['angleRadians']-1.8)<1e-5,m
            if i==0:
                game_stats=page.evaluate('__spinQA.gl()')
                page.screenshot(path=str(out/f'{label}-game.png'),timeout=120000)
                page.evaluate('__spinQA.closeup()')
                page.screenshot(path=str(out/f'{label}-ball.png'),timeout=120000)
            result=page.evaluate('''()=>{for(let i=0;i<480&&YARD.ball.live;i++)YARD.step(1/60);return {score:{...YARD.score},events:[...__events]};}''')
            assert result['score']['home']+result['score']['away']==3*(i+1)-(1 if i==2 else 0),result
            cases.append({'position':[x,z,side],'initial':initial,'spin':m,'result':result})
        page.locator('#menu summary').click();page.locator('[data-cam="broadcast"]').click()
        page.evaluate('YARD.step(1/60);YARD.render()')
        page.locator('#menu summary').click();page.locator('#switch').click()
        assert page.evaluate('YARD.ball.side')==1
        assert not errors and not http_errors and not external,(errors,http_errors,external)
        return {'case':label,'shots':cases,'stats':game_stats,'switchedSide':1,'errors':errors,'httpErrors':http_errors,'external':external}
    finally:
        context.close();server.shutdown();server.server_close();game.write_text(original)
with sync_playwright() as pw:
    opts=dict(headless=True,args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--no-sandbox'])
    if a.chromium:opts['executable_path']=a.chromium
    browser=pw.chromium.launch(**opts)
    data=[]
    for name,root in [('before',a.before),('after',a.after)]:
        for touch in (False,True):data.append(check(browser,root,name+('-touch' if touch else '-desktop'),touch))
    report={'browser':browser.version,'cases':data}
    (out/'browser.json').write_text(json.dumps(report,indent=2)+'\n')
    for b,c in zip(data[:2],data[2:]):
        for i,(x,y) in enumerate(zip(b['shots'],c['shots'])):
            assert x['result']==y['result'],(x,y)
            assert x['initial']['p']==y['initial']['p'] and x['initial']['v']==y['initial']['v']
            assert x['spin']['p']==y['spin']['p'] and x['spin']['v']==y['spin']['v']
            assert y['spin']['errorDegrees']<.001,y
            if i<2:assert x['spin']['errorDegrees']>30,x
            else:assert x['spin']['errorDegrees']<.001,x
        assert b['stats']==c['stats'],(b['stats'],c['stats'])
    browser.close()
print(json.dumps(report,indent=2))
