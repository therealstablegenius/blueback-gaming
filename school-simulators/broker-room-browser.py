"""Local school previews only. Requires Python Playwright and installed Chromium."""
import json,os,threading
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path('broker-reserve/docs/engineering/evidence/broker-20261227');out.mkdir(exist_ok=True,parents=True)
class Handler(SimpleHTTPRequestHandler):
 def do_GET(self):
  self.path=self.path.replace('/simulation-lab/','/casino-floor/',1);super().do_GET()
 def log_message(self,*args):pass
def server(d):
 s=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=d));threading.Thread(target=s.serve_forever,daemon=True).start();return f'http://127.0.0.1:{s.server_port}'
base=server('harbor-base/dist-school-preview');cand=server('broker-reserve/dist-school-preview')
def timing(p):
 return p.evaluate("""() => new Promise(resolve=>{const a=[];let prev,skip=10;function f(t){if(skip-->0){requestAnimationFrame(f);return}if(prev!==undefined)a.push(t-prev);prev=t;if(a.length<60)requestAnimationFrame(f);else{a.sort((x,y)=>x-y);resolve([.5,.95,.99].map(q=>+a[Math.ceil(q*a.length)-1].toFixed(1)))}}requestAnimationFrame(f)})""")
def shot(p,n):p.evaluate('scrollTo(0,0)');p.screenshot(path=out/(n+'.jpg'),quality=70,full_page=True)
res=[]
with sync_playwright() as w:
 browser=w.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE') or '/usr/bin/chromium',headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for mobile in (False,True):
  name='mobile-reduced-motion' if mobile else 'desktop';size={'width':390,'height':844} if mobile else {'width':1280,'height':800}
  ctx=browser.new_context(viewport=size,device_scale_factor=1,has_touch=mobile,is_mobile=mobile,reduced_motion='reduce' if mobile else 'no-preference',accept_downloads=True)
  p=ctx.new_page();p.set_default_timeout(45000);errs=[];ext=[]
  p.on('pageerror',lambda e:errs.append(str(e)));p.on('request',lambda r:ext.append(r.url) if not r.url.startswith((base,cand)) else None)
  p.goto(base+'/simulation-lab/');p.get_by_text('Paper trading',exact=True).click();p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace ready'");assert 'practice3d.html?lab=broker' in p.url
  a=timing(p);shot(p,name+'-baseline')
  p.goto(cand+'/simulation-lab/');p.get_by_text('Paper trading',exact=True).click();p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace ready'");assert 'broker-room.html' in p.url
  b=timing(p);shot(p,name+'-candidate')
  def press(id):
   if mobile:p.locator(id).tap()
   else:p.locator(id).focus();p.keyboard.press('Space')
  assert p.locator('#submit').is_disabled() and p.locator('#export').is_disabled() and p.locator('#advance').is_disabled()
  # Project the known first-row Q+ key center, click/tap real canvas (not a DOM mirror).
  xy=p.locator('#view').evaluate("""async c=>{const T=await import('./three.module.js');const w=c.clientWidth,h=c.clientHeight,k=w/h<1?1.22:1,cam=new T.PerspectiveCamera(42,w/h,.1,50);cam.position.set(-.45,3.05*k,-3.65*k);cam.lookAt(-.2,1.38,-.15);cam.updateMatrixWorld(true);const point=new T.Vector3(.25,1.36,-.55).project(cam);return {x:(point.x+1)*w/2,y:(1-point.y)*h/2}} """)
  # Guard regression: synthetic event dispatch exercises real canvas ray hit at Q+,
  # distinct from the real mouse/touch gesture below. No state mutation on canceled gestures.
  p.locator('#view').evaluate("""(c,xy)=>{const b=c.getBoundingClientRect();
   const emit=(type,extra={})=>c.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:91,
   pointerType:'touch',isPrimary:true,button:0,buttons:type==='pointerup'?0:1,
   clientX:b.left+xy.x,clientY:b.top+xy.y,...extra}));
   emit('pointerup',{button:2,pointerType:'mouse'});
   emit('pointerup',{isPrimary:false,pointerId:92});
   emit('pointerdown');emit('pointercancel');emit('pointerup');
   emit('pointerdown');emit('pointermove',{clientX:b.left+xy.x+30});emit('pointerup');
  }""",xy)
  assert p.locator('#qty').inner_text()=='2'
  if not mobile:
   bounds=p.locator('#view').bounding_box()
   p.mouse.move(bounds['x']+3,bounds['y']+3);p.mouse.down()
   p.mouse.move(bounds['x']+xy['x'],bounds['y']+xy['y'],steps=5);p.mouse.up()
   assert p.locator('#qty').inner_text()=='2'
  if mobile:p.locator('#view').tap(position=xy)
  else:p.locator('#view').click(position=xy)
  assert p.locator('#qty').inner_text()=='3';press('#qtyMinus');press('#quote');press('#offsetMinus');assert p.locator('#submit').is_disabled();press('#offsetPlus');press('#quote');press('#submit')
  assert p.locator('#position').inner_text()=='2';assert p.locator('#submit').is_disabled()
  for i in range(3):press('#advance')
  assert p.locator('#advance').is_disabled();press('#close');press('#inject');press('#compare');assert 'rejected' in p.locator('#feedback').inner_text() and p.locator('#export').is_disabled()
  shot(p,name+'-fault');press('#clear');assert p.locator('#compare').is_disabled();press('#print');press('#compare');assert 'recorded' in p.locator('#feedback').inner_text()
  with p.expect_download() as e:press('#export')
  log=json.loads(Path(e.value.path()).read_text());assert log['trainingOnly'] and log['replayTicks']==3 and log['receipt']['qty']==0 and log['receipt']['cash']==2500000+log['receipt']['pnl']
  shot(p,name+'-verified');assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  renderer=p.locator('#view').evaluate("c=>{const gl=c.getContext('webgl2');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}")
  p.locator('#view').evaluate("c=>c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()");p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace unavailable'");assert p.locator('#export').is_disabled() and p.locator('#reset').is_disabled()
  assert not errs and not ext,(errs,ext)
  row={'profile':name,'browser':browser.version,'viewport':size,'renderer':renderer,'dpr':1,'baselineIdleRafMs':a,'candidateIdleRafMs':b,'sampleCount':60,'actualWebGL':True,'controls':12,'pointerCancellationChecked':True,'receiptFaultRejected':True,'contextLossBlockedExport':True,'log':log,'errors':errs,'external':ext}
  res.append(row);(out/'browser-results.json').write_text(json.dumps(res,indent=2));print(row,flush=True);ctx.close()
 ctx=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,reduced_motion='reduce')
 p=ctx.new_page();p.add_init_script("const old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...args){return String(t).includes('webgl')?null:old.call(this,t,...args)}")
 p.goto(cand+'/simulation-lab/broker-room.html');p.wait_for_function("document.querySelector('#graphics').textContent==='3D workspace unavailable'");assert p.locator('#quote').is_disabled() and p.locator('#export').is_disabled();shot(p,'mobile-no-webgl');print('No WebGL: controls/export disabled',flush=True);ctx.close();browser.close()
