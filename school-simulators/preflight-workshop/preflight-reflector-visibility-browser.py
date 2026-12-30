"""Loopback-only paired actual WebGL browser check; no external services or student data."""
import argparse,json,math,threading,time,statistics
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path
from playwright.sync_api import sync_playwright

ap=argparse.ArgumentParser()
ap.add_argument('--baseline',required=True);ap.add_argument('--candidate',required=True)
ap.add_argument('--chromium',default='/usr/bin/chromium');ap.add_argument('--output',required=True)
args=ap.parse_args();out=Path(args.output);out.mkdir(parents=True,exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
 def do_GET(self):
  self.path=self.path.replace('/simulation-lab/','/casino-floor/',1)
  super().do_GET()
 def log_message(self,*args): pass
def server(root):
 s=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(Path(root).resolve())))
 threading.Thread(target=s.serve_forever,daemon=True).start()
 return s,f'http://127.0.0.1:{s.server_port}'
sv=[server(args.baseline),server(args.candidate)]
url=[s[1] for s in sv]
def pctl(a):
 a=sorted(a);return [a[max(0,math.ceil(q*len(a))-1)] for q in [.5,.95,.99]]
def metrics(p):
 return p.locator('#view').evaluate("c=>({calls:+c.dataset.drawCalls,triangles:+c.dataset.triangles,width:c.width,height:c.height})")
def shot(p,name):
 p.locator('#view').screenshot(path=str(out/(name+'.jpg')),quality=85,timeout=30000)
def info(p,sel):return p.locator(sel).inner_text()
results=[]
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=args.chromium,headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for mobile in [False,True]:
  profile='mobile-reduced-motion' if mobile else 'desktop'
  size={'width':390,'height':844} if mobile else {'width':1280,'height':800}
  for variant,origin in zip(['baseline','candidate'],url):
   ctx=b.new_context(viewport=size,device_scale_factor=1,has_touch=mobile,is_mobile=mobile,reduced_motion='reduce' if mobile else 'no-preference')
   p=ctx.new_page();p.set_default_timeout(30000)
   errors=[];external=[];bad=[]
   p.on('pageerror',lambda e:errors.append(str(e)))
   p.on('response',lambda r:bad.append(r.status) if r.status>=400 else None)
   def restrict(route):
    if not route.request.url.startswith(origin+'/'):external.append(route.request.url);route.abort()
    else:route.continue_()
   ctx.route('**/*',restrict)
   p.goto(origin+'/simulation-lab/preflight-workshop.html')
   p.wait_for_function("document.querySelector('#graphics').textContent.startsWith('3D ready')")
   samples=[]
   def action(a,key=None):
    if mobile:p.locator('[data-action='+a+']').tap()
    elif key:p.locator('#view').focus();p.keyboard.press(key)
    else:p.locator('[data-action='+a+']').click()
    samples.append(float(p.locator('#view').get_attribute('data-submit-ms')))
   p.locator('#camera').select_option('sensor');action('capture','Enter')
   assert '1.47 m' in info(p,'#result') and p.locator('#view').get_attribute('data-beam')=='true'
   initial={'result':info(p,'#result'),'records':info(p,'#records'),'metrics':metrics(p)}
   shot(p,profile+'-'+variant+'-nominal')
   action('aim-right','e');action('capture','Enter');assert p.locator('#view').get_attribute('data-beam')=='true'
   aim1=info(p,'#result');records1=info(p,'#records')
   action('aim-right','e');action('capture','Enter')
   assert 'not intercepted' in info(p,'#result') and p.locator('#view').get_attribute('data-beam')=='false' and info(p,'#records')==records1
   action('aim-left','q');action('aim-left','q');action('fault');action('capture','Enter')
   assert '1.72 m' in info(p,'#result')
   action('fault')
   for i in range(6):action('cw','d')
   for i in range(6):action('raise','w')
   action('capture','Enter')
   assert info(p,'#angle')=='90°' and info(p,'#height')=='2.25 m' and '1.47 m' in info(p,'#result')
   high={'result':info(p,'#result'),'metrics':metrics(p)}
   shot(p,profile+'-'+variant+'-high')
   for i in range(6):action('cw','d')
   for i in range(3):action('lower','s')
   action('capture','Enter');assert 'Board missing' in info(p,'#result') and p.locator('#view').get_attribute('data-beam')=='false'
   missing=info(p,'#result');records=info(p,'#records')
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
   renderer=p.locator('#view').evaluate("c=>{const gl=c.getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');return gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)}")
   # Change-driven render submit measurements; not real FPS or input latency.
   pre=info(p,'#angle')
   p.locator('#view').evaluate("c=>c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()")
   p.wait_for_function("document.querySelector('#graphics').textContent.startsWith('3D interrupted')")
   assert p.locator('#capture').is_disabled() and p.locator('#reset').is_disabled()
   p.locator('#view').focus();p.keyboard.press('d')
   assert info(p,'#angle')==pre and info(p,'#records')==records
   p.reload();p.wait_for_function("document.querySelector('#graphics').textContent.startsWith('3D ready')")
   assert info(p,'#angle')=='0°' and info(p,'#records')=='None captured.'
   assert not errors and not external and not bad,(errors,external,bad)
   result={'profile':profile,'variant':variant,'viewport':size,'dpr':1,'browser':b.version,'renderer':renderer,
    'nominal':initial,'aim1':aim1,'high':high,'missing':missing,'recordsBeforeLoss':records,
    'submitSampleCount':len(samples),'submitP50P95P99ms':pctl(samples),'contextLoss':'blocked actions; reload restarted session',
    'errors':errors,'externalRequests':external,'httpErrors':bad}
   results.append(result);print(json.dumps(result),flush=True)
   (out/'browser-results.json').write_text(json.dumps(results,indent=2));ctx.close()
 for k in range(0,len(results),2):
  a,c=results[k:k+2]
  for key in ['nominal','aim1','high','missing','recordsBeforeLoss']:assert a[key]==c[key],(key,a[key],c[key])
 ctx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,reduced_motion='reduce')
 p=ctx.new_page()
 p.add_init_script("const old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...args){return String(t).includes('webgl')?null:old.call(this,t,...args)}")
 p.goto(url[1]+'/simulation-lab/preflight-workshop.html')
 p.wait_for_function("document.querySelector('#graphics').textContent.startsWith('3D unavailable')")
 assert p.locator('#capture').is_disabled() and p.locator('#reset').is_disabled()
 p.screenshot(path=str(out/'mobile-no-webgl.jpg'),quality=75,full_page=True)
 ctx.close();b.close()
 (out/'browser-results.json').write_text(json.dumps({'checks':results,'noWebGL':'candidate disables physical controls','pairedParity':'passed'},indent=2))
 for s,_ in sv:s.shutdown()
 print('paired desktop/touch and no-WebGL controls passed',flush=True)
