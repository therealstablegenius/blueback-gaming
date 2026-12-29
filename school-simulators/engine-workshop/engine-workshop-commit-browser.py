"""Exact parent/candidate offline Chromium software-rendered exercise; no production access."""
import json, os, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path('engine-commit-evidence');out.mkdir(exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
 def do_GET(self):
  self.path=self.path.replace('/simulation-lab/','/casino-floor/',1);super().do_GET()
 def log_message(self,*args):pass
def serve(folder):
 s=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=folder))
 threading.Thread(target=s.serve_forever,daemon=True).start()
 return f'http://127.0.0.1:{s.server_port}'
roots={'parent':serve('engine-parent/dist-school-preview'),'candidate':serve('dist-school-preview')}
# Install before renderer construction. A real GL draw entry point throws once
# during an actual render, while all ordinary calls still reach native WebGL.
init="""() => {
 window.__injectDrawError=false;window.__injectedDrawErrors=0;
 for(const typ of [window.WebGLRenderingContext,window.WebGL2RenderingContext]){
  if(!typ)continue;
  for(const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
   const orig=typ.prototype[name];if(typeof orig!=='function')continue;
   typ.prototype[name]=function(...a){
    if(window.__injectDrawError){window.__injectDrawError=false;window.__injectedDrawErrors++;throw Error('synthetic-scoped-draw-failure');}
    return orig.apply(this,a);
   };
  }
 }
}"""
def snap(p):
 return p.evaluate("""() => {const d=document.querySelector('#view').dataset;return {
  fan:document.querySelector('#fan').value,core:document.querySelector('#core').value,
  indicator:document.querySelector('#indicator').value,comparison:document.querySelector('#comparison').textContent,
  dial:[d.fanAngle,d.coreAngle,d.coreDialAngle,d.indicatorDialAngle],
  calls:+d.drawCalls,triangles:+d.triangles,submitMs:+d.submitMs};}""")
def capture(p,n):
 p.screenshot(path=out/(n+'.jpg'),quality=70,full_page=True)
res=[]
with sync_playwright() as pw:
 kwargs={'headless':True,'args':['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']}
 if os.getenv('CHROMIUM_EXECUTABLE'):kwargs['executable_path']=os.environ['CHROMIUM_EXECUTABLE']
 browser=pw.chromium.launch(**kwargs)
 for mobile in [False,True]:
  name='mobile-reduced-motion' if mobile else 'desktop';size={'width':390,'height':844} if mobile else {'width':1280,'height':800}
  for variant,url in roots.items():
   ctx=browser.new_context(viewport=size,device_scale_factor=1,has_touch=mobile,is_mobile=mobile,reduced_motion='reduce' if mobile else 'no-preference')
   ctx.add_init_script('('+init+')()');p=ctx.new_page();p.set_default_timeout(30000);err=[];external=[]
   p.on('pageerror',lambda e:err.append(str(e)));p.on('request',lambda rq:external.append(rq.url) if not rq.url.startswith(url+'/') else None)
   p.goto(url+'/simulation-lab/engine-workshop.html')
   p.wait_for_function("document.querySelector('#graphics').textContent.startsWith('3D ready') && document.querySelector('#view').dataset.triangles")
   def press(q):p.locator(q).tap() if mobile else p.locator(q).click()
   if mobile:press('[data-spool="core"][data-dir="-1"]')
   else:p.locator('#view').focus();p.keyboard.press('KeyJ')
   press('[data-spool="fan"][data-dir="1"]');press('#fault');p.locator('#camera').select_option('dial')
   before=snap(p);assert before['fan']=='15°' and before['core']=='345°' and before['indicator']=='15°'
   renderer=p.locator('#view').evaluate("c=>{const gl=c.getContext('webgl2'),e=gl.getExtension('WEBGL_debug_renderer_info');return e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)}")
   capture(p,name+'-'+variant+'-healthy')
   p.evaluate('window.__injectDrawError=true')
   press('[data-spool="core"][data-dir="1"]')
   assert p.evaluate('window.__injectedDrawErrors')==1
   after=snap(p)
   if variant=='parent':
    assert after['core']=='0°' and after['indicator']=='30°' and after['dial']==before['dial']
    p.wait_for_function("document.querySelector('#graphics').textContent.startsWith('3D ready')")
    assert err and all('synthetic-scoped-draw-failure' in e for e in err),err
   else:
    assert after['core']==before['core'] and after['indicator']==before['indicator'] and after['dial']==before['dial']
    assert p.locator('#fault').is_disabled() and p.locator('#reset').is_disabled() and p.locator('#view').is_hidden()
    assert p.locator('#fallback').is_visible() and not err,err
    assert 'paused' in p.locator('#graphics').inner_text()
   capture(p,name+'-'+variant+'-failed-submit')
   recovery=None
   if variant=='candidate':
    # Full actual synthetic GL loss/restore, not a fabricated event. The
    # failed command remains uncredited after rebuilding the renderer.
    p.evaluate("""() => {const c=document.querySelector('#view'),g=c.getContext('webgl2');window.__loss=g.getExtension('WEBGL_lose_context');window.__loss.loseContext()}""")
    p.wait_for_function("document.querySelector('#view').getContext('webgl2').isContextLost()")
    p.wait_for_timeout(200)
    p.evaluate('window.__loss.restoreContext()')
    p.wait_for_function("document.querySelector('#graphics').textContent.startsWith('3D ready')")
    recovery=snap(p);assert recovery['core']=='345°' and recovery['indicator']=='15°' and recovery['dial']==before['dial']
    press('[data-spool="core"][data-dir="1"]');assert snap(p)['core']=='0°'
    assert not err,err;capture(p,name+'-'+variant+'-recovered')
   assert not external,external
   res.append({'profile':name,'variant':variant,'viewport':size,'dpr':1,'browser':browser.version,'renderer':renderer,'before':before,'after':after,'recovery':recovery,'errorEvents':err,'externalRequests':external,'input':'touch tap' if mobile else 'keyboard/click'})
   (out/'results.json').write_text(json.dumps(res,indent=2));ctx.close()
 browser.close()
