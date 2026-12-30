"""Paired isolated school-room Chromium test; no production, external requests or real navigation."""
import argparse,json,math,threading,time,platform
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('--baseline',required=True);p.add_argument('--candidate',required=True);p.add_argument('--chromium',required=True);p.add_argument('--output',required=True);a=p.parse_args()
out=Path(a.output);out.mkdir(parents=True,exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
def snapshot(page):
 with page.expect_download() as event:page.locator('#export').click()
 return json.loads(Path(event.value.path()).read_text())
def quant(xs):
 return {str(k):round(sorted(xs)[max(0,math.ceil(len(xs)*k/100)-1)],2) if xs else None for k in (50,95,99)}
def run(browser,base,variant,mobile):
 profile='mobile' if mobile else 'desktop'
 ctx=browser.new_context(viewport={'width':390,'height':844} if mobile else {'width':1280,'height':900},device_scale_factor=1,is_mobile=mobile,has_touch=mobile,reduced_motion='reduce' if mobile else 'no-preference',accept_downloads=True)
 page=ctx.new_page();page.set_default_timeout(30000)
 errors=[];failed=[];http=[];external=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('requestfailed',lambda r:failed.append(r.url))
 page.on('response',lambda r:http.append([r.status,r.url]) if r.status>=400 else None)
 def route(r):
  if r.request.url.startswith(base+'/'):r.continue_()
  else:external.append(r.request.url);r.abort()
 ctx.route('**/*',route)
 page.add_init_script("""(() => {window.__draw=0;window.__firstDraw=0;for(const name of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){const fn=WebGL2RenderingContext.prototype[name];if(fn)WebGL2RenderingContext.prototype[name]=function(...args){window.__draw++;if(!window.__firstDraw)window.__firstDraw=performance.now();return fn.apply(this,args);};}})()""")
 page.goto(base+'/maritime-duo.html')
 page.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace ready' && window.__draw>0")
 initial=page.evaluate("""()=>{let c=document.querySelector('#view'),g=c.getContext('webgl2'), ext=g.getExtension('WEBGL_debug_renderer_info');return {canvas:[c.width,c.height],devicePixelRatio,firstDrawMs:window.__firstDraw,initialDrawCalls:window.__draw,renderer:ext?g.getParameter(ext.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER)}}""")
 page.locator('#view').screenshot(path=str(out/f'{variant}-{profile}-overview.jpg'),type='jpeg',quality=83)
 # Select cruise first, followed by cargo after reset. Exercise existing camera controls.
 page.locator('[data-ship=cruise]').click();page.wait_for_function("document.querySelector('#active').textContent==='Cruise'")
 before_follow=page.evaluate('window.__draw');page.locator('#follow').click();page.wait_for_function('window.__draw> '+str(before_follow))
 page.locator('#view').screenshot(path=str(out/f'{variant}-{profile}-cruise-follow.jpg'),type='jpeg',quality=90)
 cdp=ctx.new_cdp_session(page) if mobile else None
 def press(action,on):
  if mobile:
   if on:
    btn=page.locator('[data-input='+action+']');btn.scroll_into_view_if_needed();bb=btn.bounding_box();assert bb
    cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':bb['x']+bb['width']/2,'y':bb['y']+bb['height']/2}]})
   else:cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
  else:
   key={'forward':'w','brake':'Space','left':'a'}[action]
   if on:page.locator('#view').focus();page.keyboard.down(key)
   else:page.keyboard.up(key)
 page.evaluate("""()=>{window.__rafSamples=[];window.__rafStop=false;let prev=0;function sample(t){if(window.__rafStop)return;if(prev)window.__rafSamples.push(t-prev);prev=t;requestAnimationFrame(sample)}requestAnimationFrame(sample)}""")
 press('forward',True);page.wait_for_function("Number(document.querySelector('#speed').textContent)>.18")
 press('forward',False)
 page.evaluate('window.__rafStop=true');samples=page.evaluate('window.__rafSamples')
 # Fail-safe: actual graphics context loss while cruise is moving.
 page.evaluate("""()=>{let c=document.querySelector('#view');window.__testLose=c.getContext('webgl2').getExtension('WEBGL_lose_context');window.__testLose.loseContext()}""")
 page.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace unavailable'")
 assert page.locator('#dock').is_disabled() and page.locator('[data-input=forward]').is_disabled()
 held=snapshot(page);assert held['ships']['cruise']['z']<12 and held['tick']>0 and not held['completed']
 page.evaluate('window.__testLose.restoreContext()')
 page.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace restored — paused'")
 assert page.locator('#dock').is_disabled() and page.locator('#resume').is_enabled()
 assert snapshot(page)==held
 page.locator('#resume').click();page.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace ready'")
 press('forward',True);page.wait_for_function("Number(document.querySelector('#speed').textContent)>.38");press('forward',False)
 moved=snapshot(page);assert moved['tick']>held['tick'] and moved['ships']['cruise']['z']<held['ships']['cruise']['z']
 page.locator('#reset').click();page.wait_for_function("document.querySelector('#active').textContent==='Cargo'")
 initial_reset=snapshot(page);assert initial_reset['tick']==0 and initial_reset['ships']['cargo']['z']==12
 press('forward',True);page.wait_for_function("Number(document.querySelector('#speed').textContent)>.18");press('forward',False)
 cargo=snapshot(page);assert cargo['ships']['cargo']['z']<12 and cargo['ships']['cruise']['z']==12 and not cargo['completed']
 page.locator('#overview').click()
 assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
 assert not errors and not failed and not http and not external,(errors,failed,http,external)
 result={'variant':variant,'profile':profile,'browser':browser.version,'viewport':page.viewport_size,'reducedMotion':mobile,'initial':initial,'activeRafSamples':len(samples),'activeRafMs':quant(samples),'heldTick':held['tick'],'resumedTick':moved['tick'],'cargoTick':cargo['tick'],'contextRestored':True,'errors':errors,'failed':failed,'httpErrors':http,'externalRequests':external}
 ctx.close();return result
results=[]
with sync_playwright() as w:
 browser=w.chromium.launch(executable_path=a.chromium,headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 try:
  for variant,path in [('baseline',a.baseline),('candidate',a.candidate)]:
   server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=path));threading.Thread(target=server.serve_forever,daemon=True).start()
   try:
    for mobile in (False,True):
     result=run(browser,f'http://127.0.0.1:{server.server_port}',variant,mobile);results.append(result);print(json.dumps(result),flush=True)
   finally:server.shutdown();server.server_close()
 finally:
  browser.close();(out/'browser-results.json').write_text(json.dumps({'host':platform.platform(),'results':results},indent=2))
