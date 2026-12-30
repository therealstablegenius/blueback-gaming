"""Local school preview only. Run from repository root; baseline dir is exact #414 gauge preview, candidate is stacked reserve."""
import json,os,threading
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path('docs/engineering/evidence/metacognition-dwell-20261230');out.mkdir(exist_ok=True,parents=True)
class Handler(SimpleHTTPRequestHandler):
 def do_GET(self):
  self.path=self.path.replace('/simulation-lab/','/casino-floor/',1);super().do_GET()
 def log_message(self,*args):pass
def server(d):
 s=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=d));threading.Thread(target=s.serve_forever,daemon=True).start();return f'http://127.0.0.1:{s.server_port}'
base=server(os.environ['BASELINE_PREVIEW']);cand=server('dist-school-preview')
def timing(p):
 return p.evaluate("""() => new Promise(resolve=>{const a=[];let prev,skip=12;function f(t){if(skip-->0){requestAnimationFrame(f);return}if(prev!==undefined)a.push(t-prev);prev=t;if(a.length<60)requestAnimationFrame(f);else{a.sort((x,y)=>x-y);resolve([.5,.95,.99].map(q=>+a[Math.ceil(q*a.length)-1].toFixed(1)))}}requestAnimationFrame(f)})""")
def shot(p,n):p.evaluate('scrollTo(0,0)');p.screenshot(path=out/(n+'.jpg'),quality=65,full_page=True)
res=[]
with sync_playwright() as w:
 browser=w.chromium.launch(executable_path=os.environ['CHROMIUM_EXECUTABLE'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for mobile in (False,True):
  name='mobile-reduced-motion' if mobile else 'desktop';size={'width':390,'height':844} if mobile else {'width':1280,'height':800}
  ctx=browser.new_context(viewport=size,device_scale_factor=1,has_touch=mobile,is_mobile=mobile,reduced_motion='reduce' if mobile else 'no-preference',accept_downloads=True)
  p=ctx.new_page();p.set_default_timeout(30000);errs=[];ext=[]
  p.on('pageerror',lambda e:errs.append(str(e)));p.route('**/*',lambda r:r.continue_() if r.request.url.startswith((base,cand)) else (ext.append(r.request.url),r.abort()))
  p.goto(base+'/simulation-lab/');p.get_by_text('Evidence and calibration',exact=True).click();p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace ready'");assert 'evidence.html' in p.url
  a=timing(p);shot(p,name+'-baseline')
  p.locator('#insert').click();p.locator('#close').click()
  p.wait_for_function("!document.querySelector('#read').disabled")
  baselineBurst=p.evaluate("() => { const tick=document.querySelector('#ticks').textContent, b=document.querySelector('#read'); for(let j=0;j<3;j++)b.click();return {before:tick,after:document.querySelector('#ticks').textContent,raw:document.querySelector('#raw').textContent} }")
  assert baselineBurst=={'before':'50','after':'50','raw':'1.120 / 0.020 (3/3)'},baselineBurst
  p.goto(cand+'/simulation-lab/');p.get_by_text('Evidence and calibration',exact=True).click();p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace ready'");assert 'evidence.html' in p.url
  b=timing(p);shot(p,name+'-candidate')
  def press(id):
   if mobile:p.locator(id).tap()
   else:p.locator(id).focus();p.keyboard.press('Space')
  def mesh(i):
   xy=p.locator('#view').evaluate("""async (c,pos)=>{const T=await import('./three.module.js');const w=c.clientWidth,h=c.clientHeight,k=Math.max(1,1.38/(w/h)),cam=new T.PerspectiveCamera(40,w/h,.1,80);cam.position.set(0,4.55*k,6.6*k);cam.lookAt(0,1.50,-.15);cam.updateMatrixWorld(true);const point=new T.Vector3(...pos).project(cam);return {x:(point.x+1)*w/2,y:(1-point.y)*h/2}}""",[(i-2.5)*.65,1.60,.85])
   if mobile:p.locator('#view').tap(position=xy)
   else:p.locator('#view').click(position=xy)
  def enabled(id):p.wait_for_function("(id)=>!document.querySelector(id).disabled",arg=id)
  assert p.locator('#read').is_disabled() and p.locator('#export').is_disabled()
  for stage in range(5):
   mesh(0);enabled('#close');mesh(1)
   if stage==0:
    enabled('#pause');press('#pause');enabled('#resume');ticks=p.locator('#ticks').inner_text();p.wait_for_timeout(250);assert p.locator('#ticks').inner_text()==ticks;press('#resume');active=timing(p)
   enabled('#read')
   for j in range(3):
    enabled('#read')
    if stage==0 and j==0:
     beforeBurst=p.locator('#ticks').inner_text()
     # Native button clicks in one event-loop turn: second/third must be rejected.
     burst=p.evaluate("() => {const b=document.querySelector('#read');for(let j=0;j<3;j++)b.click();return {tick:document.querySelector('#ticks').textContent,raw:document.querySelector('#raw').textContent,blocked:b.disabled}}")
     assert burst['tick']==beforeBurst and burst['raw'].endswith('(1/3)') and burst['blocked'],burst
    else:mesh(2)
   assert p.locator('#read').is_disabled()
   if stage==0:assert p.locator('#raw').inner_text().startswith('1.120 / 0.020');shot(p,name+'-bias')
   mesh(3);enabled('#remove');mesh(4);enabled('#accept');press('#accept')
   if stage==0:assert p.locator('#offset').inner_text()=='0.120';assert p.locator('#export').is_disabled()
   if stage==1:assert p.locator('#check').inner_text().startswith('Pre-check passed')
   if stage==3:assert p.locator('#export').is_disabled()
  enabled('#export')
  with p.expect_download() as e:press('#export')
  log=json.loads(Path(e.value.path()).read_text());assert log['schema']=='blueback-fictional-gauge-v2' and log['ticks']==680 and log['finalVerification']['corrected']==1000 and log['offset']==120 and log['samples']['A']['corrected']==800 and log['samples']['B']['corrected']==1200
  times=[v for k in ['reference','check','A','B','final'] for v in log['sampleTiming']['ticksByStage'][k]]
  assert len(times)==15 and all(v-u>=12 for u,v in zip(times,times[1:]));assert log['sampleTiming']['minimumDwellTicks']==12
  shot(p,name+'-verified');assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  p.locator('#scenario').select_option('drift');press('#reset')
  for stage in range(10):
   mesh(0);enabled('#close');mesh(1);enabled('#read')
   for j in range(3):enabled('#read');mesh(2)
   mesh(3);enabled('#remove');mesh(4);enabled('#accept');press('#accept')
   if stage==3:assert p.locator('#export').is_disabled()
   if stage==4:
    assert p.locator('#export').is_disabled() and p.locator('#offset').inner_text()=='—'
    assert '0.060' in p.locator('#failure').inner_text() and '6 sample readings discarded' in p.locator('#failure').inner_text()
    shot(p,name+'-rejected-drift')
  enabled('#export')
  with p.expect_download() as e:press('#export')
  recovered=json.loads(Path(e.value.path()).read_text())
  assert recovered['ticks']==1360 and recovered['offset']==180 and recovered['rejectedBatches']==1
  assert recovered['lastFailure']=={'stage':'final','residual':60,'tick':680,'discardedSamples':6}
  assert recovered['samples']['A']['corrected']==800 and recovered['samples']['B']['corrected']==1200
  shot(p,name+'-recovered')
  renderer=p.locator('#view').evaluate("c=>{const gl=c.getContext('webgl2');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}")
  p.locator('#view').evaluate("c=>c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()")
  p.wait_for_function("document.querySelector('#graphics').textContent.startsWith('3D unavailable')");assert p.locator('#export').is_disabled() and p.locator('#reset').is_disabled()
  assert not errs and not ext,(errs,ext)
  row={'profile':name,'browser':browser.version,'viewport':size,'renderer':renderer,'dpr':1,'baselineIdleRafMs':a,'candidateIdleRafMs':b,'sampleCount':60,'activePeriodRafMs':active,'actualWebGL':True,'raycastControls':True,'pauseVerified':True,'contextLossBlockedExport':True,'baselineBurst':baselineBurst,'candidateBurst':burst,'record':log,'driftRecovery':recovered,'errors':errs,'external':ext}
  res.append(row);(out/'browser-results.json').write_text(json.dumps(res,indent=2));print(name, a,b,active, 'PASS',flush=True);ctx.close()
 ctx=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,reduced_motion='reduce')
 p=ctx.new_page();p.add_init_script("const old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...args){return String(t).includes('webgl')?null:old.call(this,t,...args)}")
 p.goto(cand+'/simulation-lab/evidence.html');p.wait_for_function("document.querySelector('#graphics').textContent.startsWith('3D unavailable')");assert p.locator('#insert').is_disabled() and p.locator('#export').is_disabled();shot(p,'mobile-no-webgl');print('No WebGL: controls/export disabled',flush=True);ctx.close();browser.close()
