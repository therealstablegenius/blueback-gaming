"""Paired local actual-page Mall scene and input probe (no production IO).
Run: python mall_guard_probe.py /path/to/{parent,candidate}
Copies must contain exact floor modules/HTML, pinned three.module.js and approved portrait.
"""
import functools, json, pathlib, sys, threading, os, math
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright
root=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else pathlib.Path(__file__).parent)
out=pathlib.Path(os.environ.get('EVIDENCE_DIR',root/'evidence'))
out.mkdir(exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
probe=r"""() => {
 const M=HowardMall, out={slab:[],guard:[],other:0,otherHash:2166136261};
 const hash=(n)=>{out.otherHash=Math.imul(out.otherHash^Math.round(n*1e5),16777619)>>>0;};
 for(const m of M.W.scene.children){
  if(!m.isInstancedMesh||m.geometry.type!=='BoxGeometry')continue;
  const a=m.instanceMatrix.array;
  for(let i=0;i<m.instanceMatrix.count;i++){
    const o=i*16,x=a[o+12],y=a[o+13],z=a[o+14],w=a[o],h=a[o+5],d=a[o+10];
    const r={x,y,z,w,h,d,color:m.material.color.getHex(),roughness:m.material.roughness,metalness:m.material.metalness};
    if(Math.abs(Math.abs(x)-7.05)<.01 && Math.abs(y-4.25)<.01 && Math.abs(w-2.4)<.01) out.slab.push(r);
    else if(Math.abs(x)>5.7&&Math.abs(x)<6&&y>4.5&&y<5.6)out.guard.push(r);
    else {out.other++; for(const n of [x,y,z,w,h,d,m.material.color.getHex()])hash(n);}
  }
 }
 return out;
}"""
results=[]
with sync_playwright() as pw:
 for v in ('parent','candidate'):
  for profile in ('desktop','touch'):
   is_touch=profile=='touch'
   server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root/v)))
   threading.Thread(target=server.serve_forever,daemon=True).start()
   origin='http://127.0.0.1:'+str(server.server_port)
   browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),ignore_default_args=['--disable-dev-shm-usage'],args=['--no-sandbox','--disable-gpu','--enable-unsafe-swiftshader','--mute-audio','--disable-background-networking','--single-process','--no-zygote'])
   try:
    ctx=browser.new_context(viewport={'width':320 if is_touch else 480,'height':480 if is_touch else 360},device_scale_factor=1,has_touch=is_touch,is_mobile=is_touch,reduced_motion='reduce',service_workers='block')
    ctx.add_init_script("""(() => {
      HTMLCanvasElement.prototype.requestPointerLock=()=>Promise.resolve();
      let raf=[],now=null,id=0;
      window.requestAnimationFrame=(fn)=>{raf.push([++id,fn]);return id};
      window.cancelAnimationFrame=(n)=>{raf=raf.filter(x=>x[0]!==n)};
      window.advance=(count=1)=>{if(now===null)now=performance.now();for(let i=0;i<count;i++){now+=50;let calls=raf;raf=[];calls.forEach(x=>x[1](now));}};
    })()""")
    p=ctx.new_page(); p.set_default_timeout(20000)
    errors=[];failed=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m: errors.append(m.text) if m.type=='error' and ('frame failed' in m.text or 'WebGLProgram' in m.text) else None)
    p.on('requestfailed',lambda r:failed.append(r.url))
    def route(r):
     if not r.request.url.startswith(origin+'/'): return r.abort()
     if r.request.url.endswith('/campaign/pack.json'): return r.fulfill(status=200,content_type='application/json',body='{"on":false}')
     return r.continue_()
    p.route('**/*',route)
    p.goto(origin+'/axiom0-casino/floor/howard-mall.html?kit=off&quality=low',wait_until='load')
    p.wait_for_function('!!window.HowardMall',polling=100)
    p.evaluate('HowardMall.W.hold=true; advance(1)')
    def click(sel):
     b=p.locator(sel).bounding_box()
     assert b,sel
     x=b['x']+b['width']/2;y=b['y']+b['height']/2
     if is_touch:p.touchscreen.tap(x,y)
     else:p.mouse.click(x,y)
    click('#enter')
    assert p.evaluate('HowardMall.g.on && document.getElementById("intro").hidden')
    click('#sound') # mute the original game toggle immediately; speaker output not checked
    assert p.locator('#sound').get_attribute('aria-pressed')=='false'
    initial=p.evaluate('HowardMall.eye.z')
    if is_touch:
     b=p.locator('[data-k="KeyW"]').bounding_box()
     cdp=ctx.new_cdp_session(p); coords={'x':b['x']+b['width']/2,'y':b['y']+b['height']/2}
     cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[coords]})
     p.evaluate('advance(6)')
     cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    else:
     p.keyboard.down('w');p.evaluate('advance(6)');p.keyboard.up('w')
    moved=p.evaluate('HowardMall.eye.z');assert moved<initial-.5,(initial,moved)
    p.evaluate('advance(1)');assert abs(p.evaluate('HowardMall.eye.z')-moved)<1e-5
    click('#lift');assert p.locator('#panel').is_visible()
    click('#panel-b button:nth-child(2)');assert p.evaluate('HowardMall.g.level')==1
    assert p.locator('#where').inner_text().startswith('Level 2')
    click('#slips');assert p.locator('#panel').is_visible() and 'Receipts: 0 of 9' in p.locator('#panel-t').inner_text()
    click('#panel-x')
    # Hold the existing render toggle throughout; real game loop and browser inputs
    # still execute, but the full WebGL baseline crashed in this environment.
    row=p.evaluate("() => ({renderHeld:HowardMall.W.hold,frameClock:HowardMall.visit.time})")
    assert not errors,errors
    data={'revision':v,'profile':profile,'movement':[initial,moved],'level':1,'receiptPanel':'0 of 9','render':row,'errors':errors,'failed':failed}
    results.append(data)
    (out/'input-results.json').write_text(json.dumps(results,indent=2))
    print(data,flush=True)
    ctx.close()
   finally:
    browser.close();server.shutdown();server.server_close()
