"""Paired #386/candidate browser check, local only. Run from candidate root."""
import json,os,threading
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path('zoo-fixed-leg-evidence');out.mkdir(parents=True,exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
 def do_GET(self):
  self.path=self.path.replace('/simulation-lab/','/casino-floor/',1);super().do_GET()
 def log_message(self,*args):pass
def server(d):
 s=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=d));threading.Thread(target=s.serve_forever,daemon=True).start();return f'http://127.0.0.1:{s.server_port}'
base=server('parent386/dist-school-preview');cand=server('dist-school-preview')
instrument="""(() => {
 const state=window.__glAudit={total:0,frames:[],current:0,clears:0};
 for(const name of ['WebGLRenderingContext','WebGL2RenderingContext']){
  const proto=window[name]?.prototype;if(!proto)continue;
  for(const method of ['drawArrays','drawElements','drawElementsInstanced','drawArraysInstanced']){
   const impl=proto[method];if(!impl||!Object.hasOwn(proto,method))continue;
   proto[method]=function(...args){state.total++;state.current++;return impl.apply(this,args)};
  }
  const clear=proto.clear;if(clear&&Object.hasOwn(proto,'clear'))proto.clear=function(mask){
   if(mask&this.COLOR_BUFFER_BIT){if(state.clears>0&&state.current>0){if(state.frames.length===600)state.frames.shift();state.frames.push(state.current);}state.current=0;state.clears++;}
   return clear.call(this,mask);
  };
 }
})()"""
def timing(p):
 return p.evaluate("""() => new Promise(resolve=>{const a=[];let prev,skip=12;let started;function f(t){if(skip-->0){requestAnimationFrame(f);return}if(prev!==undefined)a.push(t-prev);else started=Number(document.querySelector('#time').textContent);prev=t;if(a.length<60)requestAnimationFrame(f);else{a.sort((x,y)=>x-y);resolve({ms:[.5,.95,.99].map(q=>+a[Math.ceil(q*a.length)-1].toFixed(1)),virtualStart:started,virtualEnd:Number(document.querySelector('#time').textContent)})}}requestAnimationFrame(f)})""")
def shot(p,n):
 p.evaluate('scrollTo(0,0)');p.screenshot(path=out/(n+'.jpg'),quality=75,full_page=True)
rows=[]
with sync_playwright() as w:
 browser=w.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE') or None,headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for mobile in (False,True):
  profile='mobile-reduced-motion' if mobile else 'desktop';size={'width':390,'height':844} if mobile else {'width':1280,'height':800}
  results={}
  for variant,origin in [('baseline',base),('candidate',cand)]:
   ctx=browser.new_context(viewport=size,device_scale_factor=1,has_touch=mobile,is_mobile=mobile,reduced_motion='reduce' if mobile else 'no-preference',accept_downloads=True)
   ctx.add_init_script(instrument);p=ctx.new_page();p.set_default_timeout(90000);errors=[];external=[]
   p.on('pageerror',lambda e:errors.append(str(e)));p.on('request',lambda r:external.append(r.url) if not r.url.startswith(origin) else None)
   p.goto(origin+'/simulation-lab/');p.get_by_text('Zoo and biosecurity',exact=True).click();p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace ready'")
   assert 'zoo-room.html' in p.url
   def press(id):
    if mobile:p.locator(id).tap()
    else:p.locator(id).focus();p.keyboard.press('Space')
   assert p.locator('#start').is_disabled() and p.locator('#record').is_disabled()
   press('#left');assert p.locator('#start').is_disabled();press('#right');assert p.locator('#start').is_enabled()
   press('#obstacle');assert p.locator('#start').is_disabled()
   if variant=='candidate':shot(p,profile+'-candidate-obstructed')
   press('#obstacle');assert p.locator('#start').is_enabled()
   p.locator('#detail').click();p.wait_for_timeout(250);p.locator('#overview').click();p.wait_for_timeout(250)
   gl=p.locator('#view').evaluate("""c=>{const gl=c.getContext('webgl2');return {name:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),width:c.width,height:c.height}}""")
   draw=p.evaluate('window.__glAudit.current');assert draw>0
   idle=timing(p);shot(p,profile+'-'+variant+'-layout')
   if mobile:press('#profile-right')
   press('#start')
   p.wait_for_function("Math.abs(Number(document.querySelector('#position').textContent))>.06")
   assert p.locator('#left').is_disabled() and p.locator('#record').is_disabled()
   assert float(p.locator('#speed').inner_text())>0
   p.locator('#detail').click();p.wait_for_function("Number(document.querySelector('#time').textContent)>=1.05")
   p.evaluate("window.dispatchEvent(new Event('blur'))")
   pose_time=float(p.locator('#time').inner_text());shot(p,profile+'-'+variant+'-detail')
   p.evaluate("window.dispatchEvent(new Event('focus'))");active=timing(p)
   # At target but before six-second observation ends, unchanged scene should
   # no longer submit frames. Don't count screenshot/scroll or camera changes.
   p.wait_for_function("Math.abs(Number(document.querySelector('#position').textContent))>=2.3")
   p.wait_for_timeout(180)
   phase=p.locator('#phase').inner_text()
   if phase=='observe':
    begin=p.evaluate('window.__glAudit.total');p.wait_for_timeout(250);end=p.evaluate('window.__glAudit.total');stationary_draws=end-begin
    assert stationary_draws==0,(variant,stationary_draws)
   else:stationary_draws=None
   p.wait_for_function("document.querySelector('#phase').textContent==='review'");assert p.locator('#record').is_enabled()
   expected=2.3 if mobile else -2.3
   assert float(p.locator('#position').inner_text())==expected
   assert float(p.locator('#speed').inner_text())==0
   press('#record');assert 'exercise complete' in p.locator('#objective').inner_text()
   with p.expect_download() as event:p.locator('#export').click()
   log=json.loads(Path(event.value.path()).read_text());assert log['trainingOnly'] and log['observed'] and log['positionM']==expected and log['minimumGeometricClearanceM']>0 and log['fault'] is None
   if variant=='candidate':
    assert log['velocityMps']==0 and abs(log['minimumGeometricClearanceM']-.17)<1e-9
    shot(p,profile+'-candidate-recorded')
   press('#reset');press('#left');press('#right');press('#profile-rest');press('#start')
   p.wait_for_function("document.querySelector('#phase').textContent==='review'");assert p.locator('#position').inner_text()=='0.000' and p.locator('#choice').inner_text()=='refuge'
   press('#record');assert p.locator('#phase').inner_text()=='complete'
   if variant=='candidate':shot(p,profile+'-candidate-refuge')
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
   p.locator('#view').evaluate("c=>c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()")
   p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace unavailable'");assert p.locator('#export').is_disabled() and p.locator('#start').is_disabled()
   assert not errors and not external,(errors,external)
   results[variant]={'renderer':gl,'setupDrawCalls':draw,'idleRaf':idle,'activeRaf':active,'detailPoseModelSeconds':pose_time,'stationaryObserveDrawCallsDuring250ms':stationary_draws,'record':log,'errors':errors,'external':external}
   ctx.close()
  assert results['candidate']['setupDrawCalls']==results['baseline']['setupDrawCalls']
  assert results['candidate']['record']==results['baseline']['record']
  row={'profile':profile,'browser':browser.version,'viewport':size,'dpr':1,'samples':60,'percentiles':['p50','p95','p99'],'results':results}
  rows.append(row);(out/'browser-results.json').write_text(json.dumps(rows,indent=2)+'\n');print(json.dumps(row),flush=True)
 ctx=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,reduced_motion='reduce')
 p=ctx.new_page();p.add_init_script("const old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...args){return String(t).includes('webgl')?null:old.call(this,t,...args)}")
 p.goto(cand+'/simulation-lab/zoo-room.html');p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace unavailable'");assert p.locator('#start').is_disabled() and p.locator('#record').is_disabled() and p.locator('#export').is_disabled();shot(p,'mobile-no-webgl');print('No WebGL: controls/record/export disabled',flush=True)
 ctx.close();browser.close()
