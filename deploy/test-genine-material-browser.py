"""Local, read-only paired GENINE browser evidence. Needs Python Playwright,
Chromium, and a built static root containing /genine and /casino-floor.
Example: python deploy/test-genine-material-browser.py public baseline/render.js evidence
The renderer probe injects an observation-only hook into both local responses.
Playable smoke uses unchanged deployed source bytes, not the hook.
"""
import functools, http.server, json, os, pathlib, sys, threading
from playwright.sync_api import sync_playwright

root, baseline, output = map(pathlib.Path, sys.argv[1:4])
output.mkdir(parents=True, exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root.resolve())))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/genine/index.html'
profiles={'desktop':dict(viewport={'width':960,'height':640},device_scale_factor=1,has_touch=False),
          'touch':dict(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True)}
results={}
def watch(page):
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('console',lambda m: errors.append(m.text) if m.type=='error' else None)
    return errors
def render_probe(browser,name,profile,variant):
    page=browser.new_page(**profile, reduced_motion='reduce')
    errors=watch(page)
    src=(baseline if variant=='before' else root/'genine/render.js').read_text()
    needle='return {draw,reset,inspectable:true};'
    assert src.count(needle)==1
    hook='window.__probe={renderer,scene,camera,asphalt,brick,sidewalk,get props(){return props.length}};'
    page.route('**/genine/render.js',lambda route:route.fulfill(status=200,content_type='application/javascript',body=src.replace(needle,hook+needle)))
    page.goto(url)
    page.evaluate("""async ()=> {
       document.body.innerHTML='<canvas id="fixedView" style="position:fixed;inset:0;width:100vw;height:100vh"></canvas>';
       document.body.style.margin='0';
       const {makeRun}=await import('/genine/core.js');
       const {createView}=await import('/genine/render.js');
       const run=makeRun(1);run.phase='drive';run.z=24;run.x=0;run.time=1;run.reduced=true;run.speed=12;
       const view=await createView(document.querySelector('#fixedView'),s=>window.__status=s);
       if(!view.inspectable)throw Error('Expected WebGL2');
       window.__run=run;window.__view=view;view.draw(run);
    }""")
    page.wait_for_function("""(variant)=> {
      const p=window.__probe;
      return p&&[p.asphalt,p.brick,p.sidewalk].every(m=>m.map&&m.normalMap&&(variant==='before'||m.roughnessMap))&&p.props>0
    }""",arg=variant,timeout=45000)
    metric=page.evaluate("""()=> {
      const p=window.__probe,r=window.__run;
      window.__view.draw(r);p.renderer.getContext().finish();
      const byName=(m)=>({roughness:m.roughness,metalness:m.metalness,ao:!!m.aoMap,rough:!!m.roughnessMap,metal:!!m.metalnessMap,
        shared:m.aoMap!=null&&m.aoMap===m.roughnessMap&&m.aoMap===m.metalnessMap,
        colorSpace:m.roughnessMap?.colorSpace,channel:m.roughnessMap?.channel,repeat:m.roughnessMap?.repeat.toArray(),
        image:m.roughnessMap&&[m.roughnessMap.image.width,m.roughnessMap.image.height]});
      const geometry=p.scene.children[0].children.filter(o=>o.userData.ownedRoad).map(o=>({count:o.geometry.attributes.position.count,
       index:o.geometry.index.count,first:Array.from(o.geometry.attributes.position.array.slice(0,6)),last:Array.from(o.geometry.attributes.position.array.slice(-6)),
       uv:o.geometry.attributes.uv.count,normalY:o.geometry.attributes.normal.array[1]}));
      const gl=p.renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
      const drawFinishMs=[];
      for(let i=0;i<4;i++){
        const t=performance.now();window.__view.draw(r);gl.finish();
        gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
        if(i)drawFinishMs.push(performance.now()-t);
      }
      return {status:window.__status,viewport:[p.renderer.domElement.width,p.renderer.domElement.height],
        camera:{position:p.camera.position.toArray(),quaternion:p.camera.quaternion.toArray()},route:r.route.street,
        distance:r.z,props:p.props,drawFinishMs,materials:[p.asphalt,p.brick,p.sidewalk].map(byName),geometry,
        render:{calls:p.renderer.info.render.calls,triangles:p.renderer.info.render.triangles,textures:p.renderer.info.memory.textures},
        renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)}
    }""")
    assert metric['status'].endswith('3/3'),metric
    assert all(m['shared'] and m['channel']==0 and m['colorSpace']=='' and m['image']==[512,512] for m in metric['materials']) if variant=='after' and not profile['has_touch'] else all(m['rough'] and not m['ao'] and not m['metal'] and m['metalness']==0 and m['image']==[512,512] for m in metric['materials']) if variant=='after' else all(not m['rough'] for m in metric['materials'])
    page.screenshot(path=str(output/f'{variant}-{name}.jpg'),type='jpeg',quality=84)
    assert not errors,errors
    metric['errors']=errors;page.close();return metric

def smoke(browser,name,profile,blocked=False,flat=False):
    page=browser.new_page(**profile,reduced_motion='reduce')
    errors=watch(page)
    if flat:
        page.add_init_script("""const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return t==='webgl2'?null:get.call(this,t,...a)}""")
    if blocked:page.route('**/*_orm.webp',lambda route:route.fulfill(status=404,body='missing fixture'))
    page.goto(url+'?chapter=1')
    assert page.locator('#warning').is_visible() and page.locator('#experience').is_hidden()
    assert not page.locator('#withVoice').is_checked() and page.locator('#reduced').is_checked()
    click=lambda sel:page.locator(sel).tap() if profile['has_touch'] else page.locator(sel).click()
    click('#enterGame')
    page.wait_for_function("document.body.dataset.phase==='scene' && !document.querySelector('#experience').hidden",timeout=45000)
    click('#stepRight');click('#skipScene')
    page.wait_for_function("document.body.dataset.phase==='drive' && Number(document.querySelector('#distance').textContent.split(' ')[0])>=4",timeout=45000)
    before=page.locator('#streetReadout').inner_text()
    old_lon=float(before.rsplit(',',1)[1])
    if profile['has_touch']:click('#right')
    else:page.keyboard.press('ArrowRight')
    page.wait_for_function("(lon)=>Math.abs(Number(document.querySelector('#streetReadout').textContent.split(',').at(-1))-lon)>=0.00002",arg=old_lon,timeout=45000)
    if not profile['has_touch']:
        page.keyboard.down('ArrowDown');page.wait_for_timeout(350);page.keyboard.up('ArrowDown')
    else:
        # Real CDP touch press/release on the brake control.
        rect=page.locator('#brake').bounding_box();x=rect['x']+rect['width']/2;y=rect['y']+rect['height']/2
        client=page.context.new_cdp_session(page)
        client.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
        page.wait_for_timeout(350)
        client.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    click('#pause');page.wait_for_function("document.body.dataset.phase==='paused'")
    status=page.locator('#renderStatus').inner_text()
    if flat:assert status=='Accessible road view',status
    elif blocked:assert not status.endswith('3/3'),status
    else:assert status.endswith('3/3'),status
    if not flat:
        click('#inspect');page.wait_for_function("document.body.dataset.phase==='inspect'")
        page.locator('#angle').evaluate("(el)=>{el.value=75;el.dispatchEvent(new Event('input'))}")
        click('#backToStory');assert page.locator('#inspect').is_visible()
    click('#select');assert page.locator('#library').is_visible()
    assert page.locator('#chapterList button').count()>0
    click('#close');click('#start');page.wait_for_function("document.body.dataset.phase==='drive'")
    assert page.locator('#sound').get_attribute('aria-pressed')=='false'
    if blocked:errors=[e for e in errors if '404' not in e]
    assert not errors,errors
    result={'status':status,'warning':True,'sceneToDrive':True,'steeringGpsChanged':True,
            'brakePressedReleased':True,'pauseResume':True,'showroom':not flat,'archive':True,'soundRemainedOff':True,'errors':errors}
    page.close();return result
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH","/usr/bin/chromium"),headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
    for name,profile in profiles.items():
        print('paired',name,flush=True)
        before=render_probe(browser,name,profile,'before');after=render_probe(browser,name,profile,'after')
        assert before['camera']==after['camera'] and before['geometry']==after['geometry'] and before['viewport']==after['viewport']
        assert before['render']['triangles']==after['render']['triangles'] and before['render']['calls']==after['render']['calls'],(before['render'],after['render'])
        results[name]={'before':before,'after':after,'smoke':smoke(browser,name,profile)}
    print('failure and fallback',flush=True)
    results['missingORM']=smoke(browser,'missing',profiles['desktop'],blocked=True)
    results['canvasFallback']=smoke(browser,'flat',profiles['touch'],flat=True)
    browser.close()
(output/'browser-results.json').write_text(json.dumps(results,indent=2)+'\n')
print('PASS',flush=True)
