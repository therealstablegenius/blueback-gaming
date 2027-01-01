"""Actual Yard Court paired software-WebGL smoke and masonry metrics.
Arguments: before_floor after_floor evidence_folder; exact parent/candidate local copies.
Only test copies are instrumented; requests outside loopback are blocked.
"""
import argparse, functools, http.server, json, pathlib, threading, os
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
window.__masonryQA = {
  inspect: () => {
    const data=block.image.getContext('2d').getImageData(0,0,256,256).data;
    const px=(x,y)=>Array.from(data.slice((y*256+x)*4,(y*256+x)*4+4));
    let transparent=0;for(let i=3;i<data.length;i+=4)if(data[i]<255)transparent++;
    const walls=scene.children.filter(o=>o.isMesh&&o.material?.map?.image===block.image).map(o=>{
      const g=o.geometry.parameters,t=o.material.map;
      return {length:g.width,height:g.height,depth:g.depth,position:o.position.toArray(),angle:o.rotation.y,repeat:t.repeat.toArray(),
      moduleM:[g.width/t.repeat.x/2,g.height/t.repeat.y/4],
      albedoSRGB:t.colorSpace,wrap:[t.wrapS,t.wrapT],roughness:o.material.roughness,metalness:o.material.metalness,cast:o.castShadow,receive:o.receiveShadow};
    });
    return {walls,transparent,textureSize:[block.image.width,block.image.height],mortar: px(127,32),seams:[96,224].map(y=>[px(0,y),px(255,y)]),textures:renderer.info.memory.textures};
  },
  closeup: () => {
    const c=new THREE.PerspectiveCamera(50,camera.aspect,.05,50);
    c.position.set(0,2.5,-17.8);c.lookAt(0,2.5,-19.85);renderer.render(scene,c);
  },
  metrics: () => ({revision:THREE.REVISION,version:renderer.getContext().getParameter(renderer.getContext().VERSION),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures}),
  reset: () => {ball3.quaternion.identity();man.userData.rig.breath=0;},
  shot: () => ({p:{...ball.p},v:{...ball.v},q:ball3.quaternion.toArray()})
};
"""
def check(browser, root, label, touch):
    root=pathlib.Path(root);game=root/'court-3d.js';original=game.read_bytes();game.write_bytes(original+INSTRUMENT.encode())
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
        page.wait_for_function('!!window.YARD && !!window.__masonryQA',timeout=120000)
        page.evaluate('YARD.freeze=true')
        page.evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
        page.evaluate('''() => {YARD.ball.rand=()=>.5;window.__events=[];YARD.bus.on("yard", e=>__events.push(e.kind));YARD.stand(6,-9,-1);__masonryQA.reset();YARD.step(1/60);YARD.render();}''')
        details=page.evaluate('__masonryQA.inspect()')
        assert len(details['walls'])==4,details
        metrics=page.evaluate('__masonryQA.metrics()')
        page.screenshot(path=str(out/f'{label}-game.png'),timeout=120000)
        page.evaluate('__masonryQA.closeup()')
        page.screenshot(path=str(out/f'{label}-wall.png'),timeout=120000)
        page.evaluate('YARD.render()')
        cdp=context.new_cdp_session(page) if touch else None
        cases=[]
        for i,(x,z,side) in enumerate([(6,-9,-1),(-6,9,1),(0,-8.7,-1)]):
            page.evaluate('''([x,z,s])=>{YARD.stand(x,z,s);__masonryQA.reset();YARD.step(1/60);YARD.render();__events.length=0;}''',[x,z,side])
            if touch:
                pos=page.locator('#shoot').bounding_box();pt={'x':pos['x']+pos['width']/2,'y':pos['y']+pos['height']/2}
                cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[pt]})
            else:page.keyboard.down('Space')
            assert page.locator('#meter').evaluate('(e)=>e.classList.contains("on")')
            page.evaluate('YARD.step(.9*YARD.SWEET)')
            if touch:cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
            else:page.keyboard.up('Space')
            assert page.locator('#shots').inner_text()==str(i+1)
            initial=page.evaluate('__masonryQA.shot()')
            page.evaluate('for(let i=0;i<12;i++)YARD.step(1/60);YARD.render()')
            state=page.evaluate('__masonryQA.shot()')
            result=page.evaluate('''()=>{for(let i=0;i<480&&YARD.ball.live;i++)YARD.step(1/60);return {score:{...YARD.score},events:[...__events]};}''')
            assert result['score']['home']+result['score']['away']==3*(i+1)-(1 if i==2 else 0),result
            cases.append({'position':[x,z,side],'initial':initial,'flight':state,'result':result})
        page.locator('#menu summary').click();page.locator('[data-cam="broadcast"]').click()
        page.evaluate('YARD.step(1/60);YARD.render()')
        broadcast=page.evaluate('__masonryQA.metrics()')
        page.locator('#menu summary').click();page.locator('#switch').click()
        assert page.evaluate('YARD.ball.side')==1
        assert not errors and not http_errors and not external,(errors,http_errors,external)
        return {'case':label,'wallMetrics':details,'playerRender':metrics,'broadcastRender':broadcast,'shots':cases,'errors':errors,'httpErrors':http_errors,'external':external}
    finally:
        context.close();server.shutdown();server.server_close();game.write_bytes(original)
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
        x,y=b['wallMetrics'],c['wallMetrics']
        assert x['transparent']>0 and y['transparent']==0, (x,y)
        assert y['mortar'][:3]==[133,128,120],y
        assert all(pair[0]==pair[1] for pair in y['seams']),y
        assert any(pair[0]!=pair[1] for pair in x['seams']),x
        assert x['textureSize']==y['textureSize']==[256,256]
        for w,z in zip(x['walls'],y['walls']):
            assert all(abs(n-m)<1e-9 for n,m in zip(w['moduleM'],[.8,.4])),w
            assert all(abs(n-m)<1e-9 for n,m in zip(z['moduleM'],[.4,.2])),z
            assert {k:v for k,v in w.items() if k not in ['moduleM','repeat']}=={k:v for k,v in z.items() if k not in ['moduleM','repeat']},(w,z)
        assert b['playerRender']==c['playerRender'] and b['broadcastRender']==c['broadcastRender'],(b['playerRender'],c['playerRender'])
        assert b['shots']==c['shots'],(b['shots'],c['shots'])
    browser.close()
print(json.dumps({'result':'pass','browser':report['browser'],'cases':len(data),'shots':sum(len(c['shots']) for c in data)},indent=2))
