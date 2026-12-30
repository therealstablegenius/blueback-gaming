"""Paired actual courtroom boot, interaction and matched camera on loopback; no external services."""
import base64, io, json, pathlib, sys, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright
from PIL import Image, ImageOps, ImageDraw
root=pathlib.Path(sys.argv[1]).resolve()
out=pathlib.Path(sys.argv[2]).resolve();out.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
    def do_GET(self):
        if self.path=='/favicon.ico':
            self.send_response(204);self.end_headers();return
        super().do_GET()
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{srv.server_port}'
report=[]
def actual(browser,variant,touch):
    label=f'{variant}-{"touch" if touch else "desktop"}'
    ctx=browser.new_context(viewport={'width':390,'height':844} if touch else {'width':1280,'height':800},
        device_scale_factor=1,is_mobile=touch,has_touch=touch,reduced_motion='reduce')
    ctx.add_init_script('''let seed=47;Math.random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;}''')
    errors=[];bad=[];external=[]
    ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin+'/') else (external.append(r.request.url),r.abort()))
    p=ctx.new_page()
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    p.on('response',lambda r:bad.append([r.status,r.url]) if r.status>=400 else None)
    # kit=off is an existing optional procedural-body mode; no model downloads or substitutions.
    p.goto(f'{origin}/{variant}/courtroom.html?quality={"low" if touch else "high"}&kit=off&manual&trial=classic',wait_until='domcontentloaded')
    p.wait_for_function('window.__chairTest && __chairTest.renderer.info.render.frame>2 && (!__chairTest.high || __chairTest.ready())',timeout=90000)
    assert p.evaluate('!__chairTest.renderer.getContext().isContextLost()')
    state=lambda:p.locator('#fsm-state').inner_text()
    states=[state()]
    assert states[-1]=='STATE: OPENING'
    def advance():
        if touch: p.locator('#btn-next').tap()
        else:
            p.locator('canvas[aria-label="Rendered courtroom with selectable camera views"]').focus()
            p.keyboard.press('Space')
        states.append(state())
    for _ in range(3):advance()
    assert states==['STATE: OPENING','STATE: EXAMINATION','STATE: TESTIMONY','STATE: TESTIMONY'],states
    assert p.locator('#btn-object').is_enabled()
    if touch:p.locator('#btn-object').tap()
    else:p.keyboard.press('KeyO')
    states.append(state())
    assert states[-1]=='STATE: OBJECTION_INTERRUPT'
    advance()
    assert states[-1]=='STATE: RULING_SUSTAINED' and p.locator('#cred-n').inner_text()=='1'
    if touch:p.locator('#court-menu').tap()
    p.locator('[data-camera="jury"]').tap() if touch else p.locator('[data-camera="jury"]').click()
    assert p.locator('[data-camera="jury"]').get_attribute('aria-pressed')=='true'
    if touch:p.locator('#court-menu').tap()
    p.wait_for_timeout(300)
    p.screenshot(path=str(out/f'{label}-play.png'))
    # The test-only hook selects a fixed close-up of the existing reporter chair.
    p.evaluate('__chairTest.setView()')
    p.wait_for_function('Math.abs(__chairTest.camera.position.x-4.35)<1e-7')
    p.wait_for_timeout(400)
    metrics=p.evaluate('''()=>{
      const {camera,renderer,scene,high,fixtures}=__chairTest;
      renderer.render(scene,camera);
      return {tier:high?'high':'low',drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,
        camera:[...camera.position.toArray(),...camera.quaternion.toArray(),...camera.projectionMatrix.toArray()],webgl:renderer.getContext().getParameter(renderer.getContext().VERSION),
        staticMeshes:fixtures.length,staticTriangles:fixtures.reduce((n,m)=>n+(m.geometry.index?m.geometry.index.count:m.geometry.attributes.position.count)/3*(m.isInstancedMesh?m.count:1),0)};
    }''')
    p.screenshot(path=str(out/f'{label}-chair.png'))
    assert not (errors or bad or external), {"label":label,"page":errors,"http":bad,"external":external}
    report.append({'variant':variant,'touch':touch,'states':states,'credibility':1,'cameraControl':'jury','metrics':metrics,'pageErrors':errors,'httpErrors':bad,'external':external})
    (out/'browser.json').write_text(json.dumps(report,indent=2))
    ctx.close()
with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio'])
    print('Chromium',browser.version,flush=True)
    for touch in (False,True):
        for variant in ('before','after'):actual(browser,variant,touch)
    browser.close()
print('BROWSER_JSON_START'+json.dumps(report,separators=(',',':'))+'BROWSER_JSON_END',flush=True)
# Small same-camera preview for review from the read-only CI log; full PNGs in artifact.
sheet=Image.new('RGB',(960,860),'white');d=ImageDraw.Draw(sheet)
for i,touch in enumerate((False,True)):
    for j,variant in enumerate(('before','after')):
        label=f'{variant}-{"touch" if touch else "desktop"}'
        im=Image.open(out/f'{label}-chair.png').convert('RGB')
        im=ImageOps.contain(im,(470,400))
        x=j*480+(480-im.width)//2;y=i*430+25
        sheet.paste(im,(x,y));d.text((j*480+12,i*430+8),label,fill='black')
sheet.save(out/'chair-pair.jpg',quality=83)
buf=io.BytesIO();sheet.save(buf,format='JPEG',quality=58)
enc=base64.b64encode(buf.getvalue()).decode()
for i in range(0,len(enc),3000):print('CHAIR_PREVIEW_'+str(i//3000).zfill(3)+':'+enc[i:i+3000],flush=True)
# Geometry count is deterministic; per-frame submissions also include dynamic actors,
# frustum culling and shadow passes, so report their actual delta and enforce a small budget.
for touch in (False,True):
    a,b=[r for r in report if r['touch']==touch]
    x,y=a['metrics'],b['metrics']
    assert x['camera']==y['camera'],(x,y)
    assert a['states']==b['states']
    assert x['staticMeshes']==y['staticMeshes'],(x,y)
    assert y['staticTriangles']-x['staticTriangles']==360,(x,y)
    assert abs(y['drawCalls']-x['drawCalls'])<=max(2,round(x['drawCalls']*.03)),(x,y)
    assert abs(y['triangles']-x['triangles'])<=max(720,round(x['triangles']*.03)),(x,y)
srv.shutdown()
